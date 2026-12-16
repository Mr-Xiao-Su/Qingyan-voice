const path = require('node:path');
const sherpa = require('sherpa-onnx-node');

const PUNCTUATION = /[。！？!?，,；;：:、]/;
const LANGUAGE_NAMES = Object.freeze({ '<|ja|>': 'Japanese', 'ja': 'Japanese', 'jpn': 'Japanese' });

function filterUnsupportedLanguage(result) {
  const language = typeof result?.lang === 'string' ? result.lang.trim().toLowerCase() : '';
  const unsupportedLanguage = LANGUAGE_NAMES[language] || null;
  return { text: unsupportedLanguage ? '' : (typeof result?.text === 'string' ? result.text : ''), unsupportedLanguage };
}

function normalizeEnglishPunctuation(text) {
  return String(text || '')
    .replace(/，/g, ',').replace(/。/g, '.').replace(/！/g, '!').replace(/？/g, '?')
    .replace(/[,;:!?\.]{2,}/g, marks => marks.at(-1))
    .replace(/\s+([,;:!?\.])/g, '$1')
    .replace(/([,;:!?\.])(?=[A-Za-z])/g, '$1 ')
    .trim();
}

function normalizeDictationPunctuation(text) {
  const value = String(text || '');
  if (!/\p{Script=Han}/u.test(value)) return /[A-Za-z]/.test(value) ? normalizeEnglishPunctuation(value) : value;
  const protectedParts = [];
  const shielded = value.replace(/https?:\/\/[^\s，。！？；：,!?;]+|[A-Za-z0-9_]+(?:[.@:/\\-][A-Za-z0-9_]+)+/g, part => {
    protectedParts.push(part);
    return `\uE000${protectedParts.length - 1}\uE001`;
  });
  const marks = { ',':'，', '.':'。', '?':'？', '!':'！', ';':'；', ':':'：' };
  return shielded.replace(/[,\.?!;:]/g, mark => marks[mark])
    .replace(/\s*([，。！？；：、])\s*/g, '$1')
    .replace(/[。！？，；：、]{2,}/g, run => run.at(-1))
    .replace(/\uE000(\d+)\uE001/g, (_, index) => protectedParts[Number(index)])
    .trim();
}

function deduplicateConsecutiveSentences(text) {
  const value = String(text || '');
  const match = value.match(/^(.+?[。！？!?])\s*\1$/u);
  return match ? match[1] : value;
}

function cleanDictationDisfluencies(text) {
  // Work only outside quoted speech. Keep sentence-initial acknowledgements.
  return String(text || '').split(/(“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*")/g)
    .map((part, index) => {
      if (index % 2) return part;
      return part
        .replace(/(?<=\p{Script=Han})[ \t]*[，,][ \t]*[嗯呃]+[ \t]*[，,][ \t]*(?=\p{Script=Han})/gu, '')
        .replace(/(?<=\p{Script=Han})[ \t]*[嗯呃]+[ \t]*(?=(?![字声了])\p{Script=Han})/gu, '')
        .replace(/((?:这个|那个)?(?:客厅|餐厅|录音))(?:[，,]?\1)+/gu, '$1')
        .replace(/(这个|那个)\1+/gu, '$1');
    }).join('');
}

function normalizeDomainTerms(text) {
  const value = String(text || '');
  return value;
}

function insertPausePunctuation(tokens, timestamps, commaGap = 0.7, sentenceGap = 1.35) {
  if (!Array.isArray(tokens) || !Array.isArray(timestamps) || tokens.length !== timestamps.length || tokens.length < 2) {
    return Array.isArray(tokens) ? tokens.join('') : '';
  }
  let output = '';
  for (let i = 0; i < tokens.length; i++) {
    const token = String(tokens[i]);
    if (i > 0 && !PUNCTUATION.test(String(tokens[i - 1])) && !PUNCTUATION.test(token)) {
      const gap = Number(timestamps[i]) - Number(timestamps[i - 1]);
      if (Number.isFinite(gap) && gap >= sentenceGap) output += '。';
      else if (Number.isFinite(gap) && gap >= commaGap) output += '，';
    }
    output += token;
  }
  return output;
}

class OfflineChineseRecognizer {
  constructor(modelDir = path.join(__dirname, 'model'), threads = 4) {
    const senseVoiceModel = path.join(modelDir, 'sensevoice.int8.onnx');
    const senseVoiceTokens = path.join(modelDir, 'sensevoice.tokens.txt');
    const useSenseVoice = require('node:fs').existsSync(senseVoiceModel) && require('node:fs').existsSync(senseVoiceTokens);
    this.modelName = useSenseVoice ? 'SenseVoice' : 'Paraformer';
    const modelConfig = useSenseVoice ? {
      senseVoice: { model: senseVoiceModel, language: 'auto', useInverseTextNormalization: 1 },
      tokens: senseVoiceTokens,
      numThreads: threads,
      provider: 'cpu',
      debug: false,
    } : {
      paraformer: { model: path.join(modelDir, 'model.int8.onnx') },
      tokens: path.join(modelDir, 'tokens.txt'),
      numThreads: threads,
      provider: 'cpu',
      debug: false,
    };
    this.recognizer = new sherpa.OfflineRecognizer({
      featConfig: { sampleRate: 16000, featureDim: 80 },
      modelConfig,
    });
    const punctuationModel = path.join(modelDir, 'punct-ct-transformer-zh-en-int8.onnx');
    this.punctuation = require('node:fs').existsSync(punctuationModel)
      ? new sherpa.OfflinePunctuation({ model: { ctTransformer: punctuationModel, numThreads: 2, provider: 'cpu', debug: false } })
      : null;
  }

  punctuate(text) {
    if (!text) return text;
    let output = text;
    if (this.punctuation) {
      try { output = this.punctuation.addPunct(text); } catch { /* Keep the ASR result if punctuation fails. */ }
    }
    return normalizeDictationPunctuation(output);
  }

  punctuateResult(result) {
    const filtered = filterUnsupportedLanguage(result);
    if (filtered.unsupportedLanguage) return '';
    const cleaned = cleanDictationDisfluencies(filtered.text.trim());
    return deduplicateConsecutiveSentences(this.punctuate(normalizeDomainTerms(cleaned)));
  }

  recognizePcm(pcm) {
    if (!Buffer.isBuffer(pcm) || pcm.length < 3200 || pcm.length % 2) {
      throw new Error('Audio too short or invalid PCM');
    }
    const samples = new Float32Array(pcm.length / 2);
    for (let i = 0; i < samples.length; i++) samples[i] = pcm.readInt16LE(i * 2) / 32768;
    const stream = this.recognizer.createStream();
    stream.acceptWaveform({ samples, sampleRate: 16000 });
    this.recognizer.decode(stream);
    return this.punctuateResult(this.recognizer.getResult(stream));
  }

  recognizeWav(file) {
    const wave = sherpa.readWave(file);
    const stream = this.recognizer.createStream();
    stream.acceptWaveform({ samples: wave.samples, sampleRate: wave.sampleRate });
    this.recognizer.decode(stream);
    return this.punctuateResult(this.recognizer.getResult(stream));
  }
}

module.exports = { OfflineChineseRecognizer, filterUnsupportedLanguage, insertPausePunctuation, normalizeEnglishPunctuation, normalizeDomainTerms, deduplicateConsecutiveSentences };