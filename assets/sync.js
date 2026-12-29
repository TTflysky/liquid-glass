/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// The desktop shortcut opens a first-party, local studio. The public page
// contacts loopback only after pairing. It cannot read desktop plans.
function connectGlassSkill({$,key,decode,genId,notify,blocked,restore,merge,showLinked}) {
  const local='http://127.0.0.1:47219',site='https://ttflysky.github.io/liquid-glass/';
  const native=location.origin===local&&document.querySelector('meta[name="glass-connection"]')?.content;
  const web=location.origin+location.pathname===site;
  const marker='liquid-glass.connection.v1',dirtyKey=marker+'.pending';
  const label=$('sync-label'),action=$('sync-action'),dot=$('sync-dot'),pause=$('sync-pause');
  const viaWindow=$('sync-window');
  const help=()=>$('show-guide').click();
  let ticket=web&&location.hash.match(/^#glass-link=([0-9a-f]{64})$/)?.[1];
  if(ticket)history.replaceState(null,'',location.pathname+location.search);
  let running=false,again=false,enabled=!!native,broken=false,approved=false;
  let windowed=false;
  function status(state,title,note,button='技能用法',fn=help) {
    label.textContent=title;
    $('sync-help').textContent=note;
    for(const el of [$('skill-sync'),dot])el.dataset.sync=state;
    dot.hidden=state==='off';
    $('manage-plans').title='管理我的方案 · '+title;
    $('manage-plans').setAttribute('aria-label','管理我的方案 · '+title);
    action.textContent=button;action.onclick=fn;
    action.hidden=!button;
    pause.hidden=!web||!enabled;
    viaWindow.hidden=!web||!(ticket||state==='error'&&enabled)||state==='ready';
    pause.textContent='暂停网页同步';
  }
  status('off','仅存浏览器','用桌面快捷方式打开调试台，可将已存方案同步到本机技能。','如何连接');
  const noop=()=>{};
  if((!native&&!web)||blocked())return noop;
  function config() {
    const text=localStorage.getItem(marker);
    if(!text)return {};
    const data=JSON.parse(text);
    if(!data||typeof data!=='object'||(data.revision!=null&&!/^[a-f0-9]{32}$/.test(data.revision))||
       (web&&(!/^web-[a-f0-9]{24}$/.test(data.source)||!/^[a-f0-9]{64}$/.test(data.key))))throw Error('configuration');
    return data;
  }
  const remember=data=>localStorage.setItem(marker,JSON.stringify(data));
  const link=glassWindowLink({local,site,native,post,genId,notify});
  async function post(route,auth,body={},relay=false) {
    if(web&&windowed)return link.request(route,auth,body);
    const text=JSON.stringify(body),controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),route==='claim'?60000:8000);
    try {
      const opts={method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json','X-Glass-Key':auth},body:text,signal:controller.signal};
      if(relay)opts.headers['X-Glass-Relay']=native;
      if(route==='ping'||route==='online')opts.keepalive=true;
      if(route==='desktop'||route==='web')opts.keepalive=new Blob([text]).size<56000;
      const r=await fetch(local+'/sync/'+route,opts);
      if(!r.ok)throw Error(String(r.status));
      return await r.json();
    } finally { clearTimeout(timer); }
  }
  async function pair() {
    action.disabled=true;
    try {
      const data=await post('ticket',native);
      if(!/^[\da-f]{64}$/.test(data.ticket))throw Error();
      window.open(site+'?v=1.2.0#glass-link='+data.ticket,'_blank','noopener,noreferrer');
      notify('请在新打开的网页里确认连接。若页面没打开，请允许打开新标签页后重试。');
    } catch {notify('请重新打开桌面快捷方式，再接入网页版。');}
    finally {action.disabled=false;}
  }
  let webRevision=null,webCount=0;
  async function updateLinked(result) {
    if(result.webRevision===webRevision)return;
    const views=await post('linked',native);
    const records=views.libraries.flatMap(data=>decode(JSON.stringify(data)).plans);
    webRevision=views.webRevision;webCount=records.length;
    showLinked(records);
  }
  if(native)$('connect-existing').onclick=pair;
  function ready(count) {
    broken=false;
    const subtitle=native?(webCount?'其中 '+webCount+' 份来自网页版。网页方案可直接预览，修改后请另存到桌面。':'保存后可直接说方案名。接入网页版可同步原浏览器里的方案。'):
      windowed?'通过桌面窗口同步，请保持两个窗口打开。':'网页版只向这台电脑同步，桌面版和网页版的方案分别保存。';
    count+=webCount;
    status('ready',count?'技能已同步 · '+count+' 份':'技能已连接',subtitle,
      native?'接入网页版':'技能用法',native?pair:help);
  }
  function failure(error) {
    broken=true;
    if(web&&(error.message==='disconnected'||error.message==='popup')) {
      status('error','等待桌面窗口','请先打开桌面快捷方式，允许本页打开新窗口，再点击连接。','连接窗口',openWindow);
      viaWindow.hidden=true;
    } else if(error.message==='400'||error.message==='configuration'){
      status('error','同步未完成','无法校验方案库或连接配置，已保留原文件。请先备份并检查本机数据。','重试',request);
    } else if(error.message==='409'){
      status('error','存在其他版本','已保留两边的修改。桌面版可合并后再同步，网页版请从桌面版重新接入。','重试',request);
    } else {
      const note=native?'请重新打开桌面快捷方式，再点重试。浏览器已存的内容会保留。':
        '请先打开电脑上的桌面版。若浏览器拦截访问，请在网址旁的站点设置中允许本地网络，再点重试。过期后请重新接入。';
      status('error','待同步',note,'重试',request);
    }
  }
  async function openWindow() {
    action.disabled=viaWindow.disabled=true;
    try {
      await link.open();
      windowed=true;approved=true;
      if(!ticket)remember({...config(),windowed:true});
      await request();
      if(!broken&&!ticket)notify('已通过桌面窗口连接本机技能。');
    } catch(e){failure(e);}
    finally {action.disabled=viaWindow.disabled=false;}
  }
  viaWindow.onclick=openWindow;
  async function sync() {
    if(blocked()||(ticket&&!approved))return;
    let state=config();
    if(ticket) {
      const source=state.source||'web-'+genId();
      const result=await post('claim',ticket,{source,previous:state.key});
      if(!/^[\da-f]{64}$/.test(result.key))throw Error('configuration');
      state={...result,source,enabled:true,windowed};
      remember(state);ticket=null;enabled=true;
      localStorage.setItem(dirtyKey,genId());
    }
    if(web&&!state.enabled) {
      enabled=false;
      status('off','同步已暂停','方案仍保存在浏览器和本机技能库。恢复后会同步本页的最新版本。','恢复同步',()=>{
        remember({...config(),enabled:true});enabled=true;changed();
      });
      return;
    }
    enabled=true;
    if(web){
      windowed=!!state.windowed;
      if(windowed&&!link.live())throw Error('disconnected');
    }
    // Resolve the latest disk revision before publishing a local browser edit.
    // A missing browser record (e.g. a cleared profile) never means "delete all".
    if(native) {
      const disk=await post('load',native);
      await updateLinked(disk);
      const raw=localStorage.getItem(key);
      state=config();
      if(disk.library) {
        const record=decode(JSON.stringify(disk.library));
        const different=raw!==null&&JSON.stringify(decode(raw))!==JSON.stringify(record);
        if(different&&disk.revision!==state.revision&&localStorage.getItem(dirtyKey)) {
          broken=true;
          const localCopy=raw;
          status('error','两个窗口都有修改','合并会保留不同的方案，同名的不同版本会自动编号。','合并两份',()=>{
            if(localCopy!==localStorage.getItem(key)){request();return;}
            if(merge(record.plans)) {
              remember({revision:disk.revision});changed();
            }
          });
          return;
        }
        if(raw===null||(different&&disk.revision!==state.revision)){
          restore(record);
        }
        if(!different||disk.revision!==state.revision) {
          remember({revision:disk.revision});localStorage.removeItem(dirtyKey);
          ready(record.plans.length);return;
        }
      } else if(state.revision&&raw!==null) {
        // A different machine directory should receive a new, validated copy.
        state={};
      }
    }
    const raw=localStorage.getItem(key),library=decode(raw),pending=localStorage.getItem(dirtyKey);
    if(raw===null){ready(0);return;}
    if(web&&!pending&&state.revision){
      await post('online',state.key,{source:state.source});ready(library.plans.length);return;
    }
    const saved=await post(native?'desktop':'web',native||state.key,
      {source:state.source,revision:state.revision??null,library});
    if(typeof saved.revision!=='string'||!/^[a-f0-9]{32}$/.test(saved.revision))throw Error('configuration');
    const next=config();
    if(web&&(!next.enabled||next.source!==state.source))return;
    remember({...next,revision:saved.revision});
    if(raw!==localStorage.getItem(key)||pending!==localStorage.getItem(dirtyKey)){again=true;return;}
    localStorage.removeItem(dirtyKey);
    ready(saved.count);
  }
  async function request() {
    if(running){again=true;return;}
    running=true;
    try {
      do {
        again=false;
        if(navigator.locks)await navigator.locks.request(marker,sync);
        else await sync();
      } while(again);
    } catch(e) {failure(e);}
    finally {running=false;}
  }
  function changed() {
    if(blocked()||(ticket&&!approved))return;
    try {
      if(web&&!config().enabled&&!ticket)return;
      localStorage.setItem(dirtyKey,genId());
      status('pending','正在同步','已保存在浏览器，正在更新本机方案库。','');
      request();
    } catch(e){failure(e);}
  }
  pause.onclick=()=>{
    try {
      remember({...config(),enabled:false});enabled=false;request();
    } catch(e){failure(e);}
  };
  window.addEventListener('storage',e=>{
    if(ticket&&!approved)return;
    if(e.key===marker||e.key===dirtyKey){
      try {
        const info=config();
        if(!native&&(!info.enabled||!enabled)) {if(info.source)request();return;}
        if(!localStorage.getItem(dirtyKey))ready(decode(localStorage.getItem(key)).plans.length);
      } catch(e){failure(e);}
    }
  });
  function resume(event){
    if(!enabled||running||(!native&&document.hidden&&event?.type!=='glasslinked'))return;
    if(broken){request();return;}
    if(native)post('ping',native).then(async data=>{
      if(data.webRevision===webRevision)return;
      await updateLinked(data);
      if(!running&&!broken)ready(decode(localStorage.getItem(key)).plans.length);
    }).catch(failure);
    else if(localStorage.getItem(dirtyKey))request();
    else {
      const info=config();
      if(info.enabled)post('online',info.key,{source:info.source}).catch(failure);
    }
  }
  // Persist a last small edit even if the tab closes before the queued read.
  // The same revision predicate and idempotent write apply on the server.
  window.addEventListener('pagehide',()=>{
    try {
      if(!enabled||blocked()||!localStorage.getItem(dirtyKey))return;
      const state=config(),raw=localStorage.getItem(key);
      if(raw===null||(!native&&!state.enabled))return;
      post(native?'desktop':'web',native||state.key,
        {source:state.source,revision:state.revision??null,library:decode(raw)}).catch(()=>{});
    } catch {}
  });
  let focusTimer;
  function refreshSoon(){
    clearTimeout(focusTimer);
    if(!document.hidden)focusTimer=setTimeout(resume,180);
  }
  window.addEventListener('pagehide',()=>clearTimeout(focusTimer));
  window.addEventListener('glasslinked',resume);
  window.addEventListener('focus',refreshSoon);
  document.addEventListener('visibilitychange',refreshSoon);
  setInterval(resume,60000);
  try {
    if(ticket) {
      status('pending','等待网页授权','允许同步后，请确认浏览器的本地网络权限。也可用桌面窗口连接。只同步名称、参数和场景设置，不含照片。','允许同步',async()=>{
        approved=true;action.disabled=true;
        await request();action.disabled=false;
        if(!broken&&!ticket)notify('已连接本机技能。以后保存方案会自动同步。');
      });
      $('manage-plans').click();action.focus();
    } else if(native||config().source) {
      status('pending','正在连接技能','正在核对本机方案库。','');
      request();
    }
  } catch(e){failure(e);}
  return changed;
}
