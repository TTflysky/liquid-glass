/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// Personal data lives outside the skill and its release archives.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {checkRecipe}=require('../assets/recipe.js')();
const {decode}=require('../assets/library.js')(checkRecipe);
const settings=path.join(process.env.CODEX_HOME||path.join(os.homedir(),'.codex'),'liquid-glass-home.json');
function home() {
  let dir=process.env.LIQUID_GLASS_HOME;
  if(!dir&&fs.existsSync(settings))dir=JSON.parse(fs.readFileSync(settings,'utf8').replace(/^\uFEFF/,'')).directory;
  if(!dir)dir=path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'LiquidGlass','UserData');
  if(!path.isAbsolute(dir)||/^(\\\\|\/\/)/.test(dir))throw Error('Local directory required');
  return path.resolve(dir);
}
const validSource=key=>typeof key==='string'&&/^(desktop|web-[a-f0-9]{24})$/.test(key);
const random=()=>crypto.randomBytes(16).toString('hex');
function target(key) {
  if(!validSource(key))throw Error('Invalid source');
  return path.join(home(),'plans',key+'.json');
}
function atomic(filename,bytes) {
  const temp=filename+'.'+random()+'.tmp';
  fs.mkdirSync(path.dirname(filename),{recursive:true,mode:0o700});
  const fd=fs.openSync(temp,'wx',0o600);
  try {
    fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);
  } finally {fs.closeSync(fd);}
  fs.renameSync(temp,filename);
}
function read(source) {
  const filename=target(source);
  if(!fs.existsSync(filename))return null;
  const stat=fs.lstatSync(filename);
  if(!stat.isFile()||stat.size>1024*1024)throw Error('Check the library file');
  const record=JSON.parse(fs.readFileSync(filename,'utf8'));
  if(record.version!==1||!Number.isSafeInteger(record.at)||typeof record.revision!=='string'||
     !/^[a-f0-9]{32}$/.test(record.revision)||!record.library)throw Error('Invalid stored plan');
  return {source,revision:record.revision,at:record.at,library:decode(JSON.stringify(record.library))};
}
function save(source,base,library) {
  if(!library)throw Error('Missing plans');
  const data=decode(JSON.stringify(library));
  const previous=read(source);
  if(previous&&JSON.stringify(previous.library)===JSON.stringify(data))return previous;
  if((previous?.revision??null)!==base)return null;
  const record={version:1,at:Date.now(),revision:random(),library:data};
  const bytes=JSON.stringify(record)+'\n';
  if(Buffer.byteLength(bytes)>1024*1024)throw Error('Library too large');
  atomic(target(source),bytes);
  return record;
}
function sources() {
  const root=path.join(home(),'plans');
  if(!fs.existsSync(root))return [];
  return fs.readdirSync(root).filter(f=>f.endsWith('.json')&&validSource(f.slice(0,-5))).map(f=>read(f.slice(0,-5)))
    .filter(Boolean).sort((a,b)=>b.at-a.at);
}
function machineKey() {
  const dir=home(),file=path.join(dir,'private.key');
  fs.mkdirSync(dir,{mode:0o700,recursive:true});
  try {fs.writeFileSync(file,crypto.randomBytes(32),{flag:'wx',mode:0o600});}
  catch(e) {if(e.code!=='EEXIST')throw e;}
  if(!fs.lstatSync(file).isFile())throw Error('Invalid connection configuration');
  const key=fs.readFileSync(file);
  if(key.length!==32)throw Error('Invalid connection configuration');
  return key;
}
module.exports={home,read,save,sources,validSource,machineKey};
