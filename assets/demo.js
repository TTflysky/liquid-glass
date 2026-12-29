/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = (q, root=document) => Array.from(root.querySelectorAll(q));
  const scene = document.querySelector('.scene');
  const samples = all('[data-lg]',scene);
  const panel = samples[0];
  const svgPaths = {
    add:'M12 5v14M5 12h14',
    close:'m6 6 12 12M18 6 6 18',
    folder:'M3 6a2 2 0 0 1 2-2h5l2.5 3H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18',
    rename:'M14 5l5 5M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z',
    remove:'M3 6h18M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6M14 10v6',
    upload:'M12 16V3M6 9l6-6 6 6M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
    undo:'M4 10h10a5 5 0 0 1 0 10h-4 M4 10l5.5-5.5 M4 10l5.5 5.5',
    redo:'M20 10H10a5 5 0 0 0 0 10h4 M20 10l-5.5-5.5 M20 10l-5.5 5.5',
    reset:'M3 5v5h5 M3.4 10A9 9 0 1 1 4 16',
    code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
    zoom:'M16 16l5 5 M9.75 17a7.25 7.25 0 1 1 0-14.5 7.25 7.25 0 0 1 0 14.5 M9.75 6.6v6.3m-3.15-3.15h6.3',
    smaller:'M16 16l5 5 M9.75 17a7.25 7.25 0 1 1 0-14.5 7.25 7.25 0 0 1 0 14.5 M6.6 9.75h6.3',
    expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    collapse:'M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5',
    direction:'M12 3l6.8 17-6.8-3.8L5.2 20z',
    center:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    timer:'M9.5 2h5m-2.5 0v3m6.3 2.1L20 5.4 M12 5a8.3 8.3 0 1 1 0 16.6A8.3 8.3 0 0 1 12 5 M12 13.3l3.4-3.5',
    play:'M6.4 4.7a1.5 1.5 0 0 1 2.2-1.3l11.2 7.3a1.54 1.54 0 0 1 0 2.6L8.6 20.6a1.5 1.5 0 0 1-2.2-1.3z',
    pause:'M6 4h3v16H6zM15 4h3v16h-3z',
    photo:'M6 4h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V7q0-3 3-3z M3 17l5-5 4 4 4-5 5 5M14.5 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
    tune:'M3 7h3m5 0h10M3 17h10m5 0h3 M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
    layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
    chevron:'M6 9l6 6 6-6',
    info:'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 1 0 0-19 M12 11v5m0-9v.5',
    back:'M20 12H4m7-7-7 7 7 7',
    copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2z M15 4V3H5Q3 3 3 5v10h1',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3'
  };
  function icon(node,key) {
    node.setAttribute('aria-hidden','true');
    node.innerHTML='<svg viewBox="0 0 24 24"><path d="'+svgPaths[key]+'"/></svg>';
  }
  all('i[data-icon]').forEach(node=>icon(node,node.dataset.icon));
  let timer;
  function message(text) {
    $('notice').textContent=text;
    clearTimeout(timer);
    timer=setTimeout(()=>$('notice').textContent='',2600);
  }
  const groups=[
    ['arc','内弧','退距控制弧光位置，羽化控制它向两侧散开的程度。'],
    ['spectrum','色散','拖动面板，观察四个角怎样映出周围的颜色。'],
    ['face','表面','低浓度保留背景细节。圆角只改变面板，按钮保持胶囊形。'],
    ['light','光照','光源转动时，高光、内弧和投影会一起转动。'],
    ['shade','阴影','接触阴影贴着外沿，离地投影决定悬浮感。'],
    ['press','按压','按住预览里的播放键，移动指针查看跟手高光。']
  ];
  const {fields,themes,toHex,toRgb,round,toCss,checkRecipe,cssLines}=liquidGlassRecipe();
  const defaults={};
  for(const tone of themes) {
    scene.dataset.lgTone=tone;
    const read=getComputedStyle(panel);
    defaults[tone]={};
    for (const f of fields) {
      const raw=read.getPropertyValue(f.token).trim();
      defaults[tone][f.id]=f.unit==='rgb'?toHex(raw):f.isColor?raw:round(parseFloat(raw)*(f.pct?100:1));
    }
  }
  scene.dataset.lgTone='skin';
  function baseFor(tone,name) {
    const d=defaults[tone];
    const configs={
      soft:{},
      clear:{cut:2.5,band:2.8,fog:4,alpha:Math.round(d.alpha*.67),rim:1.1,shadow:Math.round(d.shadow*.72),sat:108,contact:11,fill:6,lift:6,dispersion:26,split:1.8},
      crystal:{cut:6.8,band:6.4,soft:Math.round(d.soft*8)/10,rim:1.9,fog:9,angle:127,inner:d.inner+14,depth:d.depth+9,back:d.back+12,lift:15,diffuse:28,shadow:d.shadow+5,contrast:110,radius:39,dispersion:68,split:3.7,ambient:65},
      frost:{cut:4.2,band:5,soft:3.6,rim:.9,fog:29,alpha:d.alpha+18,inner:d.inner-6,depth:d.depth-10,sat:103,contrast:92,fill:7,radius:27,power:78,dispersion:24,ambient:35}
    };
    return {...d,...configs[name]};
  }
  let library;
  const state={planId:null,bg:'skin', tone:'skin', material:'soft', changes:{}, drift:0, brightness:100, plain:'#e2ae8f'};
  let currentTab='arc',format='css',frame=0,photoURL='',last='',sentinel=0;
  const past=[],future=[];
  const values=()=>({...baseFor(state.tone,state.material),...state.changes});
  const serialize=()=>JSON.stringify(state);
  const undoButtons=()=>{ $('undo').disabled=!past.length;$('redo').disabled=!future.length; };
  function commit() {
    const next=serialize();
    if(last===next)return;
    if(last)past.push(last);
    if(past.length>80)past.shift();
    last=next; future.length=0; undoButtons();library?.refresh();
  }
  function restore(stack,other) {
    if(!stack.length)return;
    other.push(last); last=stack.pop();
    Object.assign(state,JSON.parse(last));
    if(state.bg==='photo'&&!photoURL)state.bg=state.tone;
    setView('glass'); render(true); undoButtons();library?.refresh();
  }
  $('undo').onclick=()=>restore(past,future);
  $('redo').onclick=()=>restore(future,past);
  document.addEventListener('keydown',e=>{
    if($('plan-dialog').open)return;
    if(e.key==='Escape') {
      if(document.body.classList.contains('expanded'))expand(false);
      else if(!$('export-panel').hidden)toggleExport(false);
      else if(scene.hasAttribute('data-detail'))detail(false);
      else sceneOptions(false);
    }
    if(!(e.ctrlKey||e.metaKey)||e.altKey||/^(textarea|select)$/i.test(e.target.tagName)||e.target.matches('input:not([type=range])'))return;
    const k=e.key.toLowerCase();
    if(k==='z'||k==='y') { e.preventDefault(); $(k==='y'||e.shiftKey?'redo':'undo').click(); }
  });
  function reset(group) {
    if(group)for(const f of fields) { if(f.group===group)delete state.changes[f.id]; }
    else {state.changes={};state.material='soft';}
    changed();
  }
  $('reset').onclick=()=>reset();
  $('group-reset').onclick=()=>reset(currentTab);
  $('material').onchange=e=>{state.material=e.target.value;state.changes={};changed();};
  function selectTab(group,focus=false) {
    currentTab=group;
    for(const [key,,hint] of groups) {
      const selected=key===group, tab=$('tab-'+key);
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex=selected?0:-1;
      $('group-'+key).hidden=!selected;
      if(selected) { $('hint').textContent=hint; if(focus)tab.focus(); }
    }
  }
  function rail(el) {
    el.style.setProperty('--percent',100*(+el.value-Number(el.min))/(+el.max-Number(el.min))+'%');
  }
  function edit(f,v) {
    if(!f.isColor) {
      const n=Math.min(f.max,Math.max(f.min,Number(v)));
      if(!Number.isFinite(n))return;
      v=round(Math.round((n-f.min)/f.step)*f.step+f.min);
    }
    if(v===baseFor(state.tone,state.material)[f.id])delete state.changes[f.id];
    else state.changes[f.id]=v;
    setView('glass');
    refreshField(f,v); queuePaint(); if(f.id==='sample'||f.group==='face')queueEnv();
  }
  function refreshField(f,v) {
    f.input.value=v;
    f.box.value=v;
    if(!f.isColor) {
      if(['angle','prismAngle'].includes(f.id))f.caption.style.setProperty('--direction',v+'deg');
      rail(f.input);
      f.input.setAttribute('aria-valuetext',v+f.unit);
    }
    f.caption.classList.toggle('modified',Object.hasOwn(state.changes,f.id));
  }
  for (const [i,[key,title]] of groups.entries()) {
    const tab=document.createElement('button'), body=document.createElement('div');
    tab.id='tab-'+key; tab.textContent=title; tab.setAttribute('role','tab'); tab.setAttribute('aria-controls','group-'+key);
    body.id='group-'+key; body.setAttribute('role','tabpanel');body.setAttribute('aria-labelledby',tab.id);
    tab.onclick=()=>selectTab(key);
    tab.onkeydown=e=>{
      const index={ArrowLeft:(i+groups.length-1)%groups.length,ArrowRight:(i+1)%groups.length,Home:0,End:groups.length-1}[e.key];
      if(index!==undefined) { e.preventDefault();selectTab(groups[index][0],true); }
    };
    $('tabs').append(tab); $('controls').append(body);
    let palette;
    for (const f of fields.filter(field=>field.group===key)) {
      const row=document.createElement('div');
      row.className='control';
      const props='min="'+f.min+'" max="'+f.max+'" step="'+f.step+'"';
      row.innerHTML='<label for="'+f.id+'">'+f.label+'</label>'+(f.isColor?
        '<div class="swatch"><input type="color" id="'+f.id+'"><input type="text" id="'+f.id+'-value" spellcheck="false" maxlength="7" aria-label="'+f.label+'色值"></div>':
        '<div class="entry"><input type="number" inputmode="decimal" id="'+f.id+'-value" aria-label="'+f.label+'数值 '+f.unit+'" '+props+'><span>'+f.unit+'</span></div><input type="range" id="'+f.id+'" '+props+'>');
      if(f.isColor&&!palette) {palette=document.createElement('div');palette.className='palette';body.append(palette);}
      (f.isColor?palette:body).append(row);
      f.input=$(f.id); f.box=$(f.id+'-value'); f.caption=row.querySelector('label');
      if(['angle','prismAngle'].includes(f.id)){
        const arrow=document.createElement('i');
        arrow.className='pointer';icon(arrow,'direction');f.caption.append(arrow);
      }
      f.input.oninput=()=>edit(f,f.input.value);
      f.input.onchange=commit;
      f.box.onfocus=()=>f.box.select();
      f.box.onkeydown=e=>{
        if(e.key==='Enter') {e.preventDefault();f.box.blur();}
        else if(e.key==='Escape') {e.stopPropagation();f.box.value=values()[f.id];f.box.blur();}
      };
      f.box.onchange=()=>{
        const v=f.box.value.trim();
        if(f.isColor && /^#?[a-f0-9]{6}$/i.test(v))edit(f,'#'+v.replace('#','').toLowerCase());
        else if(!f.isColor&&v!=='')edit(f,v);
        else refreshField(f,values()[f.id]);
        commit();
      };
      f.box.onblur=()=>{f.box.value=values()[f.id];};
      if(f.help)row.onfocusin=row.onpointerenter=()=>{$('hint').textContent=f.help;};
      f.caption.title='双击恢复该项预设';
      f.caption.ondblclick=()=>{delete state.changes[f.id];changed();};
    }
  }
  selectTab('arc');
  function paint() {
    frame=0;
    const data=values();
    for (const f of fields) {
      const v=toCss(f,data[f.id]);
      if(f.applied===v)continue;
      f.applied=v;
      for(const item of samples) {
        if (f.id!=='radius'||item===panel)item.style.setProperty(f.token,v);
      }
    }
    $('material').value=Object.keys(state.changes).length?'custom':state.material;
    if(!$('export-panel').hidden)output();
  }
  function queuePaint(){ if(!frame)frame=requestAnimationFrame(paint); }
  function render(force=false) {
    scene.dataset.lgTone=state.tone;
    scene.dataset.scene=state.bg;
    if(force)rebuildMap(); else queueEnv();
    scene.style.setProperty('--drift',state.drift*.16+'%');
    scene.style.setProperty('--pan',(50-state.drift*.5)+'%');
    scene.style.setProperty('--brightness',String(state.brightness/100));
    $('tone').style.setProperty('--plain',state.plain);
    scene.style.setProperty('--plain',state.plain);
    for(const el of all('[data-bg]'))el.setAttribute('aria-pressed',String(el.dataset.bg===state.bg));
    $('palette-row').hidden=!['photo','plain'].includes(state.bg);
    $('plain-row').hidden=state.bg!=='plain';
    $('drift-row').hidden=state.bg==='plain';
    $('palette').value=state.tone;
    $('plain').value=state.plain;
    $('plain-row').lastElementChild.textContent=state.plain.toUpperCase();
    for (const k of ['brightness','drift']) {
      $(k).value=state[k];rail($(k));
      $(k+'-row').lastElementChild.textContent=state[k]+'%';
    }
    if(force) {
      const data=values();
      for(const f of fields)refreshField(f,data[f.id]);
      if(frame)cancelAnimationFrame(frame);
      paint();
    }
  }
  function changed(){setView('glass');render(true);commit();}
  function setView(mode) {
    if(scene.dataset.view===mode)return;
    scene.dataset.view=mode;
    for (const b of all('button[data-view]'))b.setAttribute('aria-pressed',String(mode===b.dataset.view));
  }
  for(const b of all('button[data-view]'))b.onclick=()=>setView(b.dataset.view);
  function detail(on) {
    scene.toggleAttribute('data-detail',on);
    place(move.x,move.y);
    $('detail').setAttribute('aria-pressed',String(on));
    $('detail').title=on?'恢复原比例':'放大左上角';
    $('detail').setAttribute('aria-label',$('detail').title);
    icon($('detail').firstElementChild,on?'smaller':'zoom');
    $('detail').lastElementChild.textContent=on?'1×':'2×';
  }
  $('detail').onclick=()=>detail(!scene.hasAttribute('data-detail'));
  function expand(on) {
    document.body.classList.toggle('expanded',on);
    $('expand').setAttribute('aria-pressed',String(on));
    $('expand').title=on?'收起预览区':'放大预览区';
    $('expand').setAttribute('aria-label',$('expand').title);
    icon($('expand').firstElementChild,on?'collapse':'expand');
  }
  $('expand').onclick=()=>expand(!document.body.classList.contains('expanded'));
  function sceneOptions(on) {
    $('scene-panel').hidden=!on;
    $('scene-tools').setAttribute('aria-expanded',String(on));
  }
  $('scene-tools').onclick=()=>sceneOptions($('scene-panel').hidden);
  function background(bg) {
    state.bg=bg;
    if(themes.includes(bg))state.tone=bg;
    else if(bg==='prism')state.tone='dark';
    sceneOptions(bg==='plain'||bg==='photo');
    render(true);commit();
  }
  for(const b of all('[data-bg]'))b.onclick=()=>{
    if(b.dataset.bg==='photo') {
      if(photoURL&&state.bg!=='photo')background('photo');
      else $('photo').click();
    } else background(b.dataset.bg);
  };
  $('palette').onchange=e=>{state.tone=e.target.value;render(true);commit();};
  for(const k of ['brightness','drift','plain']) {
    $(k).oninput=()=>{state[k]=k==='plain'?$(k).value:+$(k).value;render();};
    $(k).onchange=commit;
  }
  $('bg-reset').onclick=()=>{Object.assign(state,{drift:0,brightness:100,plain:'#e2ae8f'});render();commit();};
  $('photo').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    e.target.value='';
    if(!/^image\/(png|jpeg|webp|avif)$/.test(file.type)||file.size>25*1024*1024) {
      message('请选择 25 MB 以内的 JPG、PNG、WebP 或 AVIF 图片');return;
    }
    const stamp=++sentinel, url=URL.createObjectURL(file), check=new Image();
    check.src=url;
    try {
      await check.decode();
      if(stamp!==sentinel) { URL.revokeObjectURL(url);return; }
      photoMap=createLiquidEnvironment(check);
      if(photoURL)URL.revokeObjectURL(photoURL);
      photoURL=url;
      scene.style.setProperty('--photo','url("'+url+'")');
      background('photo');
      message('仅在本页预览，再点「图片」可更换');
    } catch { URL.revokeObjectURL(url);message('图片无法读取，请换一张。'); }
  };
  // Maintain real elapsed time when the browser has throttled timers.
  let minutes=25, seconds=1500, deadline=0, ticker=0;
  const ticks=Array.from({length:51},()=>document.createElement('span'));
  document.querySelector('.meter').append(...ticks);
  function showTime(){
    const done=seconds===0;
    $('clock').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    $('duration').textContent=minutes+' 分钟';
    $('state').textContent=done?'专注完成':deadline?'专注中':seconds===minutes*60?'专注时间':'已暂停';
    const text=done?'重新开始':deadline?'暂停专注':seconds===minutes*60?'开始专注':'继续专注';
    if($('play').lastElementChild.textContent!==text) {
      $('play').lastElementChild.textContent=text;
      icon($('play').querySelector('i'),deadline?'pause':'play');
    }
    $('plus').disabled=minutes>=95;
    const pos=Math.floor((1-seconds/(minutes*60))*(ticks.length-1));
    ticks.forEach((t,i)=>t.classList.toggle('lit',i<=pos));
  }
  function tick(){
    const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    if(left===seconds)return;
    seconds=left;
    if(seconds===0){clearInterval(ticker);deadline=0;}
    showTime();
  }
  $('play').onclick=()=>{
    if(deadline) {tick();deadline=0;clearInterval(ticker);}
    else {
      if(!seconds)seconds=minutes*60;
      deadline=Date.now()+seconds*1000;
      ticker=setInterval(tick,200);
    }
    showTime();
  };
  $('restart').onclick=()=>{clearInterval(ticker);deadline=0;minutes=25;seconds=minutes*60;showTime();};
  $('plus').onclick=()=>{if(minutes>=95)return; minutes+=5;seconds+=300;if(deadline)deadline+=300000;showTime();};
  const release=bindLiquidGlass(scene);
  window.addEventListener('pagehide',e=>{
    if(!e.persisted) {release();if(photoURL)URL.revokeObjectURL(photoURL);clearInterval(ticker);}
  });
  const field=scene.querySelector('.field'),silk=scene.querySelector('.silk'), block=scene.querySelector('.samples');
  let gridKey='',envFrame=0,cssMap=null,photoMap=null,lastEnv='',mapToken=0,pendingMap=null;
  const move={x:0,y:0};
  const strip=document.createElement('div');
  strip.className='sample-colors';
  strip.innerHTML='<span>面板取色</span>'+['左上','右上','右下','左下'].map(s=>'<span title="'+s+'"></span>').join('');
  $('group-spectrum').append(strip);
  function showColors(pixels) {
    const key=pixels.join('|');
    if(lastEnv===key)return;
    lastEnv=key;
    if(!$("export-panel").hidden&&format==="css")output();
    all('span',strip).slice(1).forEach((swatch,i)=>{
      const c=pixels[i];
      swatch.style.backgroundColor=c?'rgb('+c+')':'transparent';
      swatch.title=['左上','右上','右下','左下'][i]+(c?'  '+toHex(c).toUpperCase():'');
    });
  }
  function updateEnv() {
    envFrame=0;
    const {bg,brightness,drift}=state;
    const map=bg==='photo'?photoMap:cssMap;
    const area=(bg==='photo'?field:silk).getBoundingClientRect();
    const boxes=samples.map(el=>el.getBoundingClientRect());
    const cfg=values();
    const zoom=scene.hasAttribute('data-detail')?2:1;
    const reach=cfg.sample*zoom;
    let solid=null;
    if(bg==='plain') {
      const rgb=toRgb(state.plain).split(' ').map(c=>Math.min(255,Math.round(+c*brightness/100))).join(' ');
      solid=[rgb,rgb,rgb,rgb];
    }
    samples.forEach((item,i)=>{
      let colors;
      if(solid||!map) { colors=solid||[];setLiquidEnvironment(item,colors); protectLiquidText(item,colors,cfg); }
      else colors=map.update(item,area,{box:boxes[i],reach,zoom,material:cfg,radius:i?9999:cfg.radius,brightness:brightness/100,cover:bg==='photo',positionX:.5-drift/200});
      if(!i)showColors(colors);
    });
    if(!pendingMap)scene.removeAttribute('aria-busy');
  }
  function queueEnv() {
    if(!envFrame)envFrame=requestAnimationFrame(updateEnv);
  }
  // The four CSS gradient layers are our only source. Render their resolved
  // dimensions into a tiny, inert SVG once per palette/size, never during a drag.
  function rebuildMap() {
    scene.setAttribute('aria-busy','true');
    if(!themes.includes(state.bg) && state.bg!=='prism') {
      mapToken++;gridKey='';pendingMap=null;cssMap=null;queueEnv();return;
    }
    const w=silk.offsetWidth,h=silk.offsetHeight;
    const key=state.bg+'/'+w+'/'+h;
    if(!w||!h||gridKey===key){queueEnv();return;}
    gridKey=key;
    const token=++mapToken;
    cssMap=null;
    // Drop the previous palette on the next frame, even on a slow decode.
    queueEnv();
    pendingMap=decodeMap(w,h,token).finally(()=>{
      if(token===mapToken) { pendingMap=null;queueEnv(); }
    });
  }
  async function decodeMap(w,h,token) {
    const q=736/Math.max(w,h),sw=Math.max(1,Math.round(w*q)),sh=Math.max(1,Math.round(h*q));
    const sized=value=>value.replace(/(-?\d*\.?\d+)px/g,(_,v)=>Number(v)*q+'px');
    const clone=node=>{
      const c=document.createElement('div'),st=getComputedStyle(node);
      c.style.cssText='position:absolute;margin:0;box-sizing:border-box;';
      const keys=['width','height','background-image','background-color','background-size','background-position'];
      if(node!==silk)keys.push('left','top','border-radius','box-shadow','transform');
      else c.style.inset='0';
      for(const name of keys)c.style.setProperty(name,sized(st.getPropertyValue(name)));
      for(const child of node.children)c.append(clone(child));
      return c;
    };
    const markup=new XMLSerializer().serializeToString(clone(silk));
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+sw+'" height="'+sh+
      '" viewBox="0 0 '+sw+' '+sh+'" preserveAspectRatio="none"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>';
    const img=new Image();
    try {
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
      await img.decode();
      if(token!==mapToken)return;
      cssMap=createLiquidEnvironment(img);
    } catch {
      if(token!==mapToken)return;
      cssMap=null;
      message('浏览器不支持渐变取样，已保留 CSS 透色和色散');
    }
  }
  function place(x,y) {
    const xmax=Math.max(0,(scene.clientWidth-block.offsetWidth)/2-14);
    const top=parseFloat(getComputedStyle(block).marginTop);
    const bottom=parseFloat(getComputedStyle(block).marginBottom);
    const y0=(scene.clientHeight-block.offsetHeight+top-bottom)/2;
    const ymax=Math.max(0,scene.clientHeight-y0-block.offsetHeight-14);
    const ymin=Math.min(0,scene.querySelector('.viewer-tools').offsetTop+scene.querySelector('.viewer-tools').offsetHeight+10-y0);
    move.x=Math.round(Math.max(-xmax,Math.min(x,xmax)));
    move.y=Math.round(Math.max(ymin,Math.min(y,ymax)));
    block.style.setProperty('--move-x',move.x+'px');
    block.style.setProperty('--move-y',move.y+'px');
    const detailOn=scene.hasAttribute('data-detail');
    if(detailOn) {
      const zoomX=Math.min(scene.clientWidth*.13,130)-2*(block.offsetLeft+move.x);
      const zoomY=Math.max(76,(scene.clientHeight-panel.offsetHeight*2)/2)-2*(block.offsetTop+move.y);
      scene.style.setProperty('--zoom-x',Math.min(0,Math.max(-scene.clientWidth,zoomX))+'px');
      scene.style.setProperty('--zoom-y',Math.min(0,Math.max(-scene.clientHeight,zoomY))+'px');
    }
    $('center').hidden=!(move.x||move.y)||detailOn;
    queueEnv();
  }
  const recenter=()=>place(0,0);
  $('center').onclick=recenter;
  panel.ondblclick=()=>{if(!scene.hasAttribute('data-detail'))recenter();};
  panel.onclick=()=>{if(scene.hasAttribute('data-detail'))detail(false);};
  let drag=null;
  panel.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||scene.hasAttribute('data-detail'))return;
    drag={id:e.pointerId,x:e.clientX-move.x,y:e.clientY-move.y};
    panel.setPointerCapture(e.pointerId);panel.setAttribute('data-drag','');
  });
  panel.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    place(e.clientX-drag.x,e.clientY-drag.y);
  });
  const stopMove=()=>{drag=null;panel.removeAttribute('data-drag');};
  panel.addEventListener('lostpointercapture',stopMove);
  panel.addEventListener('pointercancel',stopMove);
  window.addEventListener('blur',stopMove);
  panel.addEventListener('keydown',e=>{
    if(scene.hasAttribute('data-detail'))return;
    const step=e.shiftKey?40:10;
    const delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
    if(delta){ e.preventDefault(); place(move.x+delta[0],move.y+delta[1]); }
    if(e.key==='Home'){e.preventDefault();recenter();}
  });
  const resize=()=>{place(move.x,move.y);rebuildMap();};
  if(window.ResizeObserver) {
    const observer=new ResizeObserver(resize);
    observer.observe(scene);observer.observe(block);
  } else window.addEventListener('resize',resize);
  const instructions={
    css:'手动接入时把基础样式与本文件放在一起。使用 $liquid-glass 时，点顶部「复制方案」就够了。',
    plan:'浏览器没有允许自动复制。下方是调好的 CSS，请复制选区，粘贴给 $liquid-glass 并说明目标控件。',
    html:'搭配 CSS 参数使用。取消图片注释、换成自己的背景，再接入「环境 JS」，即可动态取色。',
    js:'先引入 environment-light.js，再在组件挂载后运行此段。图片需为同源或已允许跨域取色。',
    json:'把这组参数存成配方，之后可重新导入。配方不包含图片和计时数据。'
  };
  const htmlSnippet=()=>[
    '<div class="glass-area" data-lg-tone="'+state.tone+'">',
    '  <!-- <img class="glass-bg" src="./background.jpg" alt=""> -->',
    '  <button type="button" class="my-glass" data-lg="pill" data-lg-press>',
    '    <span class="lg-prism" aria-hidden="true"></span>',
    '    <span class="lg-optics" aria-hidden="true"></span>',
    '    开始专注',
    '  </button>',
    '  <section class="my-glass" data-lg="panel">',
    '    <span class="lg-prism" aria-hidden="true"></span>',
    '    <span class="lg-optics" aria-hidden="true"></span>',
    '    专注时间',
    '  </section>',
    '</div>',
    '',
    '<!-- 可选，跟手高光 -->',
    '<script src="./press-light.js"><'+'/script>',
    '<script>const unbind = bindLiquidGlass(document);<'+'/script>'
  ].join('\n');
  const envSnippet=()=>[
    '// 加载 environment-light.js 后，在组件内运行。',
    "const area = document.querySelector('.glass-area');",
    "const backdrop = area.querySelector('.glass-bg');",
    'const lighting = backdrop && bindLiquidEnvironment(area, backdrop, {',
    "  selector: '.my-glass',",
    '  cover: true, positionX: .5, positionY: .5',
    '});',
    '',
    '// 应用改变控件位置后调用 lighting?.update()。',
    '// 卸载组件时调用 lighting?.destroy()。'
  ].join('\n');
  function cssSnippet(data,planOnly=false) {
    // The skill supplies layout, optics and runtime helpers. Keep its clipboard
    // payload to validated CSS values, with no URLs, images or user file names.
    const lines=planOnly?[]:['@import url("./liquid-glass.css");',''];
    lines.push(...cssLines({tone:state.tone,material:state.material,values:data},token=>panel.style.getPropertyValue(token)));
    if(planOnly)return lines.join('\n');
    lines.push('button.my-glass { border: 0; padding: .9em 1.6em; font: inherit; }',
      'section.my-glass { padding: 2em; }',
      '.glass-area { position: relative; isolation: isolate; }',
      '.glass-area > .glass-bg { position: absolute; inset: 0; z-index: -1;',
      '  width: 100%; height: 100%; object-fit: cover; pointer-events: none; }');
    return lines.join('\n');
  }
  function output() {
    const data=values();
    const fmt={plan:'CSS',css:'CSS',html:'HTML',js:'JS',json:'配方'}[format];
    $('preset').value=format==='plan'?cssSnippet(data,true):format==='css'?cssSnippet(data):format==='html'?htmlSnippet():format==='js'?envSnippet():JSON.stringify({version:2,tone:state.tone,material:state.material,values:data},null,2);
    $('preset').setAttribute('aria-label','当前'+fmt);
    $('instructions').textContent=instructions[format];
    $('copy').lastElementChild.textContent='复制 '+fmt;
    $('load').hidden=format!=='json';
    $('copy-state').textContent='';
    for(const b of all('[data-format]'))b.setAttribute('aria-pressed',String(b.dataset.format===(format==='plan'?'css':format)));
  }
  function toggleExport(on) {
    if(on) {expand(false);setView('glass');}
    $('export').setAttribute('aria-expanded',String(on));
    $('edit-panel').hidden=on;
    $('export-panel').hidden=!on;
    if(on) {format='css';output();}
    const node=on?$('close-export'):$('tab-'+currentTab);
    node.focus({preventScroll:true});
    if(!matchMedia('(min-width:900px)').matches)node.scrollIntoView({block:'nearest'});
  }
  $('export').onclick=()=>toggleExport($('export-panel').hidden);
  $('close-export').onclick=()=>toggleExport(false);
  for(const b of all('[data-format]'))b.onclick=()=>{format=b.dataset.format;output();};
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text);return true; } catch {}
    // Some file:// pages still offer selection copying without the Clipboard API.
    const restore=document.activeElement;
    const box=document.createElement('textarea');
    box.id='manual-css';box.readOnly=true;box.value=text;
    document.body.append(box);
    try {
      box.focus({preventScroll:true});box.select();box.setSelectionRange(0,text.length);
      return document.execCommand('copy');
    } catch {return false;}
    finally {box.remove();restore?.focus({preventScroll:true});}
  }
  const copyPlan=$('copy-plan');
  let copyTimer=0,copyRequest=0;
  copyPlan.onclick=async()=>{
    const request=++copyRequest;
    clearTimeout(copyTimer);
    copyPlan.removeAttribute('data-done');
    copyPlan.lastElementChild.textContent='复制方案';
    if(pendingMap) {
      const before=serialize(),token=mapToken;
      copyPlan.lastElementChild.textContent='取色中';
      let timeout;
      await Promise.race([pendingMap,new Promise(resolve=>{timeout=setTimeout(resolve,3500);})]);
      clearTimeout(timeout);
      if(copyRequest!==request)return;
      copyPlan.lastElementChild.textContent='复制方案';
      if(token!==mapToken||serialize()!==before) {
        message('预览已改变，请重新复制当前方案');return;
      }
      if(pendingMap) { message('背景仍在取色，请稍后再试');return; }
    }
    if(frame){cancelAnimationFrame(frame);paint();}
    if(envFrame){cancelAnimationFrame(envFrame);updateEnv();}
    const plan=cssSnippet(values(),true);
    const ok=await copyText(plan);
    if(copyRequest!==request)return;
    if(ok) {
      copyPlan.setAttribute('data-done','');
      copyPlan.lastElementChild.textContent='已复制';
      message('方案已复制，粘贴给 $liquid-glass 并说明目标控件');
      copyTimer=setTimeout(()=>{
        copyPlan.removeAttribute('data-done');
        copyPlan.lastElementChild.textContent='复制方案';
      },1800);
      return;
    }
    toggleExport(true);
    format='plan';output();
    $('preset').value=plan;
    $('preset').focus();$('preset').select();
    $('copy-state').textContent='已选中方案，请手动复制。';
  };
  $('copy').onclick=async()=>{
    const success=await copyText($('preset').value);
    if(!success){$('preset').focus();$('preset').select();}
    $('copy-state').textContent=success?'已复制到剪贴板':'已选中全部内容，请手动复制。';
  };
  $('save').onclick=()=>{
    const url=URL.createObjectURL(new Blob([$('preset').value+'\n'],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='my-glass.'+(format==='plan'?'css':format);a.click();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  };
  $('load').onclick=()=>$('import').click();
  function applyRecipe({tone,material,values:data}) {
    const changes={},base=baseFor(tone,material);
    for(const f of fields)if(data[f.id]!==base[f.id])changes[f.id]=data[f.id];
    Object.assign(state,{tone,material,changes});
  }
  $('import').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try {
      if(file.size>64000)throw Error();
      applyRecipe(checkRecipe(JSON.parse(await file.text())));
      state.bg=state.tone;
      sceneOptions(false);toggleExport(false);changed();message('已应用配方');
    } catch { $('copy-state').textContent='配方无效，请选择调试台导出的 JSON 文件。'; }
  };
  library=createGlassLibrary({
    $,icon,message,checkRecipe,
    current() {
      const {planId:id,tone,material,bg,plain,brightness,drift}=state;
      return {id,recipe:{version:2,tone,material,values:values()},scene:{bg,plain,brightness,drift}};
    },
    attach(id) {
      state.planId=id;
      // A name change is not a material edit in the undo history.
      last=serialize();
    },
    select(item,initial) {
      ++sentinel;
      applyRecipe(item.recipe);
      Object.assign(state,item.scene,{planId:item.id});
      const noPhoto=state.bg==='photo'&&!photoURL;
      if(noPhoto)state.bg=state.tone;
      if(!initial) { sceneOptions(false);changed(); }
      if(noPhoto)return '已恢复材质，请重新选择本地图片。';
      if(state.bg==='photo')return '已切换材质，沿用本页选中的图片。';
    }
  });
  render(true);commit();showTime();resize();
})();
