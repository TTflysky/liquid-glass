/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// On-demand, IPv4 loopback only. The online studio can publish to its own
// write-only slot after pairing. There is no public read or file API.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomBytes,createHmac,timingSafeEqual}=require('node:crypto');
const {spawn}=require('node:child_process');
const store=require('./store.cjs');
const HOST='127.0.0.1',PORT=47219,LOCAL='http://'+HOST+':'+PORT,WEB='https://ttflysky.github.io';
const files=['liquid-glass.css','demo.css','demo.js','recipe.js','library.js','window-link.js','sync.js','plans.js',
  'environment-light.js','press-light.js','glass-96.png','liquid-glass.ico'];
const assets=path.resolve(__dirname,'../assets');
const types={js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',png:'image/png',ico:'image/x-icon'};
const token=()=>randomBytes(32).toString('hex');
const sign=(key,purpose)=>createHmac('sha256',key).update(purpose).digest('hex');
function matches(value,expected) {
  return typeof value==='string'&&/^[\da-f]{64}$/.test(value)&&timingSafeEqual(Buffer.from(value),Buffer.from(expected));
}
function launch(url) {
  const [file,args]=process.platform==='win32'?
    [path.join(process.env.SystemRoot,'System32','rundll32.exe'),['url.dll,FileProtocolHandler',url]]:
    process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];
  const child=spawn(file,args,{windowsHide:true,stdio:'ignore',detached:true});
  child.on('error',()=>console.error('请在浏览器打开 '+url));
  child.unref();
}
function createStudio(port=PORT) {
  const machine=store.machineKey(),session=sign(machine,'desktop');
  const claims=new Map();
  let used=Date.now(),webRevision=token();
  const server=http.createServer(async (req,res)=>{
    const host=HOST+':'+server.address().port,local='http://'+host;
    const {method,url,headers:h}=req,origin=h.origin;
    const send=(status,data={},type='application/json; charset=utf-8')=>{
      res.writeHead(status,{'Content-Type':type});
      res.end(Buffer.isBuffer(data)||typeof data==='string'?data:JSON.stringify(data));
    };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    if(h.host!==host||req.socket.remoteAddress!==HOST)return send(403);
    const web=url==='/sync/web'||url==='/sync/claim'||url==='/sync/online';
    if(web&&origin===WEB) {
      res.setHeader('Access-Control-Allow-Origin',WEB);
      res.setHeader('Vary','Origin');
      if(method==='OPTIONS'){
        res.setHeader('Access-Control-Allow-Methods','POST');
        res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Glass-Key');
        if(h['access-control-request-private-network']==='true')res.setHeader('Access-Control-Allow-Private-Network','true');
        return send(204);
      }
    }
    try {
      if(method==='GET') {
        if(origin&&origin!==local)return send(403);
        if(url==='/'){
          if(h['sec-fetch-dest']&&h['sec-fetch-dest']!=='document')return send(403);
          const html=fs.readFileSync(path.join(assets,'demo.html'),'utf8');
          return send(200,html.replace('<head>','<head>\n  <meta name="glass-connection" content="'+session+'">'),'text/html; charset=utf-8');
        }
        if(files.includes(url.slice(1))) {
          return send(200,fs.readFileSync(path.join(assets,url.slice(1))),types[path.extname(url).slice(1)]);
        }
        return send(404);
      }
      if(method!=='POST')return send(405);
      const auth=h['x-glass-key'];
      // Authenticated local CLI probe. No browser can claim an unrelated port.
      if(url==='/launch'&&!origin&&matches(auth,sign(machine,'launch'))) {
        used=Date.now();
        return send(200,{ok:sign(machine,'ready')});
      }
      const relay=web&&origin===local&&matches(h['x-glass-relay'],session);
      if((!relay&&origin!==(web?WEB:local))||!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(h['content-type']||'')||
         !(web?/^[0-9a-f]{64}$/.test(auth):matches(auth,session)))return send(403);
      if(Number(h['content-length'])>1048576)return send(413);
      let total=0;const chunks=[];
      for await(const part of req){
        if((total+=part.length)>1048576)return send(413);
        chunks.push(part);
      }
      const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if(!body||Array.isArray(body)||typeof body!=='object')return send(400);
      if(web) {
        const id=body.source;
        if(!store.validSource(id)||id==='desktop')return send(400);
        if(url==='/sync/claim') {
          const expires=claims.get(auth);claims.delete(auth);
          if(!expires||expires<Date.now())return send(403);
          const prior=store.read(id);
          if(prior&&!matches(body.previous,sign(machine,'web:'+id)))return send(403);
          if(!prior&&store.sources().length>=17)return send(429);
          used=Date.now();
          return send(200,{key:sign(machine,'web:'+id),revision:prior?.revision??null});
        }
        if(!matches(auth,sign(machine,'web:'+id)))return send(403);
      }
      used=Date.now();
      if(url==='/sync/ticket') {
        const ticket=token();claims.clear();claims.set(ticket,Date.now()+120000);
        return send(200,{ticket});
      }
      if(url==='/sync/online')return send(200,{ok:true});
      if(url==='/sync/ping')return send(200,{webRevision});
      if(url==='/sync/linked') {
        const libraries=store.sources().filter(record=>record.source!=='desktop').map(record=>record.library);
        return send(200,{webRevision,libraries});
      }
      if(url==='/sync/load') {
        const record=store.read('desktop');
        return send(200,{revision:record?.revision??null,library:record?.library??null,webRevision});
      }
      if(url==='/sync/desktop'||url==='/sync/web') {
        const record=store.save(web?body.source:'desktop',body.revision,body.library);
        if(record&&web)webRevision=token();
        return record?send(200,{revision:record.revision,count:record.library.plans.length}):send(409);
      }
      return send(404);
    } catch {
      return send(400,{error:'library'});
    }
  });
  server.requestTimeout=10000;
  server.headersTimeout=8000;
  server.keepAliveTimeout=2000;
  // Do not install a service or leave a background process after the studio closes.
  const timer=setInterval(()=>{if(Date.now()-used>=12*60000)server.close();},30000);
  timer.unref();server.on('close',()=>clearInterval(timer));
  return server;
}
async function main() {
  const quiet=process.argv.includes('--no-open');
  const server=createStudio();
  server.once('error',async error=>{
    if(error.code==='EADDRINUSE') {
      const machine=store.machineKey();
      try {
        const r=await fetch(LOCAL+'/launch',{method:'POST',headers:{'X-Glass-Key':sign(machine,'launch')},
          redirect:'error',signal:AbortSignal.timeout(2000)});
        if(r.ok&&matches((await r.json()).ok,sign(machine,'ready'))){
          if(!quiet)launch(LOCAL+'/');
          return;
        }
      } catch {}
    }
    console.error('无法启动液态玻璃调试台，请检查本机端口 '+PORT+' 是否可用。');
    process.exitCode=1;
  });
  server.listen(PORT,HOST,()=>{
    console.log('液态玻璃调试台  '+LOCAL+'/');
    if(!quiet)launch(LOCAL+'/');
  });
}
if(require.main===module)main().catch(()=>{console.error('请检查本机方案目录和 Node.js 环境。');process.exitCode=1;});
module.exports={createStudio,LOCAL,PORT,WEB};
