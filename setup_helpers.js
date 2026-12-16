const path=require('node:path');
function checkDigest(actual,expected){return /^[0-9a-f]{64}$/i.test(expected)&&actual.toLowerCase()===expected.toLowerCase();}
function isInside(root,target){const relative=path.relative(path.resolve(root),path.resolve(target));return relative!==''&&!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative);}
module.exports={checkDigest,isInside};
