/**
 * 2024-03-24
 * sbc解码前调用，注意我们项目里是每次打开hid设备获取音频前调用一次
 * @returns { number } 返回初始化结果
 */
export function init(): number

/**
 * 2024-03-24
 * sbc解码
 * @param { Buffer } srcBuffer 一般为23个字节sbc解码前数据，
 * @param { number }srcDataLen 23
 * @param { Buffer } srcDataLen 解码后音频存放位置，长度不能少于160
 * @returns { number } 解码后的pcm采样点数
 */
export function decode(srcBuffer: Buffer, srcDataLen: number, dtsBuffer: Buffer): number