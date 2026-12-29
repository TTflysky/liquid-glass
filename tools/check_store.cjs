/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// Run with Node 20+. Uses disposable data and its own ephemeral loopback port.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
const path=require('node:path'),http=require('node:http'),{once}=require('node:events');
const {test}=require('node:test'),{spawnSync}=require('node:child_process');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'glass-check-'));
process.env.LIQUID_GLASS_HOME=temp;
const store=require('../scripts/store.cjs');
const {createStudio,WEB}=require('../scripts/studio.cjs');
const {fields}=require('../assets/recipe.js')();
const origin='https://example.invalid';
function library(name='彩光 · 03',id='1'.repeat(24),cut=1) {
  const values=Object.fromEntries(fields.map(f=>[f.id,f.isColor?'#baddff':f.min]));
  values.cut=cut;
  const recipe={version:2,material:'soft',tone:'skin',values};
  const scene={bg:'skin',plain:'#aabbcc',drift:0,brightness:89};
  return {version:1,plans:[{name,id,recipe,scene}],active:id};
}
function css(...args){
  return spawnSync(process.execPath,[path.resolve(__dirname,'../scripts/read-plan.cjs'),...args],{encoding:'utf8'});
}
test('private skill store and loopback protocol',async t=>{
  const server=createStudio(0);
  t.after(async()=>{
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
    if(path.dirname(temp)===os.tmpdir()&&path.basename(temp).startsWith('glass-check-'))
      fs.rmSync(temp,{recursive:true,force:true});
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const address=server.address(),local='http://127.0.0.1:'+address.port;
  async function request(uri,key=null,body={},from=local,extra={},method='POST') {
    const headers={'Content-Type':'application/json','Origin':from,...extra};
    if(key!==null)headers['X-Glass-Key']=key;
    return await new Promise((resolve,reject)=>{
      const req=http.request(local+uri,{method,headers},res=>{
        let text='';res.setEncoding('utf8');
        res.on('data',part=>text+=part);
        res.on('end',()=>{
          const data=res.headers['content-type']?.startsWith('application/json')&&text?JSON.parse(text):{};
          resolve({status:res.statusCode,headers:res.headers,text,data});
        });
      });
      req.on('error',reject);
      req.end(method==='POST'?typeof body==='string'?body:JSON.stringify(body):undefined);
    });
  }
  const get=url=>request(url,null,{},local,{},'GET');
  const home=await get('/');
  const key=home.text.match(/name="glass-connection" content="([0-9a-f]{64})"/)?.[1];
  await t.test('only loopback and the studio allowlist',async()=>{
    assert.equal(address.address,'127.0.0.1');
    assert.ok(key);
    assert.equal(home.headers['x-frame-options'],'DENY');
    assert.equal(home.headers['cache-control'],'no-store');
    for(const p of ['/scripts/store.cjs','/private.key','/plans/desktop.json','/../private.key','/%2e%2e%2fscripts/studio.cjs']){
      assert.equal((await get(p)).status,404);
    }
    assert.equal((await get('/glass-96.png')).status,200);
  });
  await t.test('deny unexpected hosts, origins, methods and payloads',async()=>{
    const load='/sync/load';
    for(const from of ['null',WEB,origin,'http://localhost:'+address.port,WEB+'.example.invalid']) {
      const r=await request(load,key,{},from);
      assert.equal(r.status,403);assert.equal(r.headers['access-control-allow-origin'],undefined);
    }
    assert.equal((await request(load,key,{},local,{Host:'other.local:'+address.port})).status,403);
    assert.equal((await request(load,null)).status,403);
    assert.equal((await request(load,'0'.repeat(64))).status,403);
    assert.equal((await request(load,key,{},local,{'Content-Type':'text/plain'})).status,403);
    assert.equal((await request(load,key,{},local,{},'PUT')).status,405);
    assert.equal((await request(load,key,'[')).status,400);
    assert.equal((await request(load,key,'x'.repeat(1048577))).status,413);
  });
  const sample=library(),save=(data,revision=null)=>request('/sync/desktop',key,{revision,library:data});
  let rev;
  await t.test('save is atomic, idempotent and scoped to the allowed fields',async()=>{
    const data=structuredClone(sample);
    data.plans[0].scene.picture='data:image/png;base64,PRIVATE_PHOTO';
    data.plans[0].recipe.values.stylesheet='url(untrusted)';
    const response=await save(data);
    assert.equal(response.status,200);
    rev=response.data.revision;
    assert.equal((await save(sample)).data.revision,rev);
    const record=store.read('desktop');
    assert.deepEqual(record.library,sample);
    assert.equal((await save(library('新方案'))).status,409);
    assert.equal(store.read('desktop').revision,rev);
    assert.equal(fs.readdirSync(path.join(temp,'plans')).length,1);
  });
  await t.test('reject malformed names, scenes, IDs and CSS payloads before replacement',async()=>{
    const invalid=[
      p=>p.id='../x',p=>p.name='a'.repeat(29),p=>p.name='   ',p=>p.name='\u202eabc',
      p=>p.recipe.values.dye='#fff; background:url(x)',p=>p.recipe.values.cut=0.01,
      p=>p.recipe.values.cut=77,p=>p.recipe.material='x',p=>p.scene.plain='url(x)',
      p=>p.scene.brightness=-1,p=>p.scene.bg='__proto__',
    ];
    for(const bad of invalid){
      const data=library();bad(data.plans[0]);
      assert.equal((await save(data,rev)).status,400);
    }
    const twice=library();twice.plans.push(library(' 彩光 · 03 ','2'.repeat(24)).plans[0]);
    assert.equal((await save(twice,rev)).status,400);
    assert.equal(store.read('desktop').revision,rev);
    assert.throws(()=>store.save('../../out',null,library()));
  });
  const id='web-'+'c'.repeat(24);
  let capability;
  await t.test('single-use delegated write access, no reads and no competing slot',async()=>{
    const issue=async()=>(await request('/sync/ticket',key)).data.ticket;
    const old=await issue(),ticket=await issue();
    const claim=(token,source=id)=>request('/sync/claim',token,{source},WEB);
    assert.equal((await claim(old)).status,403);
    assert.equal((await claim(ticket,'desktop')).status,400);
    const response=await claim(ticket);capability=response.data.key;
    assert.equal(response.status,200);
    assert.equal(response.headers['access-control-allow-origin'],WEB);
    assert.equal((await claim(ticket)).status,403);
    for(const uri of ['/sync/load','/sync/linked','/sync/desktop','/sync/ticket']){
      assert.equal((await request(uri,capability,{},WEB)).status,403);
    }
    const payload={source:id,revision:null,library:library('暖色')};
    assert.equal((await request('/sync/web',capability,payload,origin)).status,403);
    assert.equal((await request('/sync/web',capability,{...payload,source:'web-'+'d'.repeat(24)},WEB)).status,403);
    const result=await request('/sync/web',capability,payload,WEB);
    assert.equal(result.status,200);assert.ok(!result.text.includes('暖色'));
    assert.equal((await claim(await issue())).status,403);
    assert.equal((await request('/sync/linked',key)).data.libraries.length,1);
  });
  await t.test('spoken alias, cross-source collisions and literal untrusted titles',()=>{
    assert.equal(css('--local','彩光03').status,0);
    assert.match(css('--local','暖色').stdout,/--lg-cut: 1px/);
    const second=store.save(id,store.read(id).revision,library('彩光 · 03','d'.repeat(24),8));
    const result=css('--local','彩光 · 03');
    assert.ok(result.status!==0&&!result.stdout);
    assert.match(css('--web','彩光 · 03').stdout,/--lg-cut: 8px/);
    const label='<img onerror=example>';
    store.save(id,second.revision,library(label));
    assert.ok(!css('--local',label).stdout.includes('onerror'));
    assert.equal(css('--local','不存在').stdout,'');
  });
  await t.test('an unreadable file is not overwritten',async()=>{
    const file=path.join(temp,'plans','desktop.json');
    fs.writeFileSync(file,'{broken');
    assert.equal((await save(library(),rev)).status,400);
    assert.equal(fs.readFileSync(file,'utf8'),'{broken');
    assert.notEqual(css('--local').status,0);
  });
});
