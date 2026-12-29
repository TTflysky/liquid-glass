/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// Only the studio loads this module. No storage access in the production components.
function createGlassLibrary({$,icon,message,current,select,attach,checkRecipe}) {
  const key='liquid-glass.plans.v1',limit=120,maxLength=28;
  const dialog=$('plan-dialog'),form=$('plan-form'),manager=$('plan-manager');
  const name=$('plan-name'),list=$('plan-list'),alert=$('plan-alert');
  const bgNames={skin:'肤色',dark:'深色',light:'浅色',prism:'彩光',plain:'纯色',photo:'本地图片'};
  const swatches={
    skin:'linear-gradient(140deg,#ffd8b7,#b95e55 64%,#ffc6a1)',
    light:'linear-gradient(145deg,#adcefa,#f7ecdf 52%,#80b8dc)',
    dark:'linear-gradient(135deg,#407f89,#243551 45%,#0b132c)',
    prism:'linear-gradient(145deg,#fd887a,#9657da 40%,#88fafc 60%,#3658b3)',
    photo:'linear-gradient(135deg,#9297b8,#5a637b 52%,#d1bda3)'
  };
  const create=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  };
  const empty=()=>({version:1,active:null,plans:[]});
  const clean=s=>typeof s==='string'?s.trim().replace(/\s+/gu,' ').normalize('NFC'):'';
  const folded=s=>clean(s).toLowerCase();
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const genId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
  const validName=s=>s.length>0&&s.length<=maxLength&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
  const validInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const bad=()=>{throw Error('Invalid glass plan');};
  const normalize=entry=>{
    if(!entry||!validName(clean(entry.name)))bad();
    const {bg,plain,brightness,drift}=entry.scene||{};
    const recipe=checkRecipe(entry.recipe);
    if(!Object.hasOwn(bgNames,bg)||typeof bg!=='string'||typeof plain!=='string'||!/^#[a-f\d]{6}$/i.test(plain)||
      !validInt(brightness,55,135)||!validInt(drift,-100,100)||
      (['skin','light','dark'].includes(bg)&&recipe.tone!==bg))bad();
    return {name:clean(entry.name),recipe,scene:{bg,plain,brightness,drift}};
  };
  function decode(raw) {
    if(raw===null)return empty();
    const data=JSON.parse(raw);
    if(data?.version!==1||!Array.isArray(data.plans)||data.plans.length>limit)bad();
    const ids=new Set(),names=new Set();
    const plans=data.plans.map(entry=>{
      const plan=normalize(entry),id=entry.id;
      if(typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id)||ids.has(id)||names.has(folded(plan.name)))bad();
      ids.add(id);names.add(folded(plan.name));
      return {...plan,id};
    });
    if(data.active!==null&&!ids.has(data.active))bad();
    return {version:1,active:data.active,plans};
  }
  let library=empty(),saved=null,session='',mode='',editing=null,fromManager=false;
  let selection=null,dirty=false,selectedButton=null,buttonById=new Map();
  const find=id=>library.plans.find(plan=>plan.id===id);
  const inUse=(plans,title,ignore)=>plans.some(plan=>plan.id!==ignore&&folded(plan.name)===folded(title));
  const notify=text=>{
    if(dialog.open)alert.textContent=text;
    else message(text);
  };
  const localOnly='仅本次页面有效，请在关闭前备份。';
  try {
    saved=localStorage.getItem(key);
    library=decode(saved);
  } catch {
    session=saved===null?'浏览器限制了本地存储。':'原方案库无法读取，已保留原始数据。';
    message(session+localOnly);
  }

  // Never let an old tab overwrite newer changes or corrupt data in storage.
  function write(next) {
    if(!session) {
      try {
        const latest=localStorage.getItem(key);
        if(latest!==saved) {
          refreshFromStorage(latest);
          notify('方案库已在其他页面更改，请确认后重试。');
          return false;
        }
        const text=JSON.stringify(next);
        localStorage.setItem(key,text);
        saved=text;
      } catch {
        if(saved!==null) {
          notify('无法写入本地存储。已保留原方案，请先备份或检查浏览器空间。');
          return false;
        }
        session='当前无法写入本地存储。';
      }
    }
    library=next;
    return true;
  }
  function refreshFromStorage(text) {
    if(session||text===saved)return;
    try { library=decode(text);saved=text; }
    catch { notify('其他页面写入的记录无效，已保留当前方案。');return; }
    renderList();
    if(!dialog.open||manager.hidden)return;
    manage();
    notify('已同步其他页面的方案，预览保持不变。');
  }
  window.addEventListener('storage',e=>{
    if(!session&&(e.key===key||e.key===null)) {
      try { refreshFromStorage(localStorage.getItem(key)); } catch {}
    }
  });
  function mark(el,item) {
    const {bg,plain}=item.scene,v=item.recipe.values;
    el.style.setProperty('--plan-bg',bg==='plain'?plain:swatches[bg]);
    el.style.setProperty('--plan-ink',v.dye+Math.round(Math.min(1,.15+v.alpha/100)*255).toString(16).padStart(2,'0'));
    return el;
  }
  const preset=recipe=>$('material').querySelector('[value="'+recipe.material+'"]').textContent;
  const info=item=>bgNames[item.scene.bg]+' · '+preset(item.recipe);
  const badge=item=>mark(create('span','material-mark'),item);
  let returnFocus=null;
  function launch(trigger,action) {
    $(trigger).onclick=e=>{returnFocus=e.currentTarget;action();};
  }
  function closeDialog() {
    dialog.close();
    // Some touch browsers don't focus a button on tap. Restore the keyboard
    // origin explicitly, even when updating a plan has hidden the trigger.
    const target=returnFocus?.isConnected&&!returnFocus.hidden?returnFocus:(selectedButton||$('new-plan'));
    target.focus({preventScroll:true});
    returnFocus=null;
  }
  function switchTo(item,quiet=false) {
    if(!quiet&&dialog.open)closeDialog();
    const note=select(item,quiet);
    if(!quiet&&library.active!==item.id&&!write({...library,active:item.id}))return;
    if(note)message(note);
    else if(!quiet)message('已切换到「'+item.name+'」');
  }
  function revealSelection() {
    if(!selectedButton)return;
    // Resizing or showing the Update action narrows the scrollport. Move only
    // the strip, without disturbing the preview, slider focus or page scroll.
    const rect=selectedButton.getBoundingClientRect(),bounds=list.getBoundingClientRect();
    if(rect.left<bounds.left+3)list.scrollLeft-=bounds.left-rect.left+3;
    else if(rect.right>bounds.right-3)list.scrollLeft+=rect.right-bounds.right+3;
  }
  if(window.ResizeObserver)new ResizeObserver(revealSelection).observe(list);
  function showSelection(force=false) {
    const {id,recipe,scene}=current(),item=find(id);
    const next=item?.id??null,changed=!!item&&(!same(recipe,item.recipe)||!same(scene,item.scene));
    if(!force&&next===selection&&changed===dirty)return;
    selection=next;dirty=changed;
    if(selectedButton) {
      selectedButton.setAttribute('aria-pressed','false');
      selectedButton.removeAttribute('data-dirty');
      selectedButton.title=selectedButton.textContent;
    }
    selectedButton=buttonById.get(selection);
    $('update-plan').hidden=!dirty;
    if(selectedButton) {
      selectedButton.setAttribute('aria-pressed','true');
      selectedButton.toggleAttribute('data-dirty',dirty);
      selectedButton.title=item.name+(dirty?' · 已修改，点击恢复已存版本':'');
      $('update-plan').setAttribute('aria-label','更新方案「'+item.name+'」');
      revealSelection();
    }
  }
  function renderList() {
    const fragment=document.createDocumentFragment();
    buttonById=new Map();
    for(const item of library.plans) {
      const button=create('button');
      button.type='button';button.title=item.name;
      button.setAttribute('aria-pressed','false');
      button.append(badge(item),create('span','plan-label',item.name));
      button.onclick=()=>switchTo(item);
      buttonById.set(item.id,button);fragment.append(button);
    }
    list.replaceChildren(fragment);
    $('plan-empty').hidden=library.plans.length>0;
    $('new-plan').title=session?session+localOnly:'保存当前材质和背景';
    showSelection(true);
  }
  // Wheel on desktop, touch scroll on mobile. Keep vertical scrolling at either end.
  list.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
    const before=list.scrollLeft;
    list.scrollLeft+=e.deltaY*(e.deltaMode===1?18:1);
    if(list.scrollLeft!==before)e.preventDefault();
  },{passive:false});
  function open(title,hint,showManager=false) {
    manager.hidden=!showManager;form.hidden=showManager;
    $('show-guide').hidden=!showManager;$('plan-guide').hidden=true;
    $('plan-title').textContent=title;
    $('plan-hint').textContent=hint;
    name.removeAttribute('aria-invalid');
    alert.textContent=session?session+localOnly:'';
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  const buttonFor=(key,verb,item,action)=>{
    const button=create('button','icon '+key+'-plan');
    button.type='button';button.title=verb;button.setAttribute('aria-label',verb+'「'+item.name+'」');
    const i=create('i');icon(i,key);button.append(i);
    button.onclick=()=>action(item);
    return button;
  };
  function manage() {
    editing=null;mode='manage';
    const count=library.plans.length,rows=$('saved-plans');
    rows.replaceChildren();
    for(const item of library.plans) {
      const row=create('div','plan-item'),pick=create('button','plan-pick');
      pick.type='button';pick.title=item.name;pick.onclick=()=>switchTo(item);
      pick.setAttribute('aria-pressed',String(item.id===selection));
      const label=create('span','plan-label',item.name);
      label.append(create('span','plan-sub',info(item)));
      pick.append(badge(item),label);
      row.append(pick,buttonFor('rename','重命名',item,p=>edit('rename',p)),buttonFor('remove','删除',item,p=>edit('remove',p)));
      rows.append(row);
    }
    $('backup-plans').disabled=count===0;
    open('我的方案'+(count?' · '+count:''),count?
      '点击名称切换。方案保存在当前浏览器，换设备前请备份，图片需重新选择。':
      '调好玻璃质感后，新建方案就能在预览区一键切换。也可以导入备份或单份配方。',true);
    ($('saved-plans').querySelector('[aria-pressed="true"]')||$('add-managed')).focus({preventScroll:true});
    const active=rows.querySelector('[aria-pressed="true"]');
    if(active)rows.scrollTop=Math.max(0,active.getBoundingClientRect().top-rows.getBoundingClientRect().top+rows.scrollTop-16);
  }
  function edit(action,item=null) {
    fromManager=dialog.open&&mode==='manage';
    mode=action;editing=item;
    const fresh=action==='create',rename=action==='rename',remove=action==='remove';
    const snapshot=remove||rename?item:current();
    const askName=fresh||rename;
    let n=1;
    while(inUse(library.plans,'方案 '+n))n++;
    name.value=fresh?'方案 '+n:item.name;
    $('plan-name-row').hidden=!askName;
    $('plan-summary').hidden=rename;
    $('plan-kind').textContent=info(snapshot);
    const v=snapshot.recipe.values;
    $('plan-facts').textContent='圆角 '+v.radius+' px · 模糊 '+v.fog+' px · 映色 '+v.ambient+'%';
    mark($('plan-summary').firstElementChild,snapshot);
    const submit=$('confirm-plan');
    submit.textContent={create:'保存方案',update:'确认更新',rename:'保存名称',remove:'确认删除'}[action];
    submit.toggleAttribute('data-remove',remove);
    const label='「'+name.value+'」';
    const title={create:'新建方案',rename:'重命名方案',update:'更新方案',remove:'删除方案'}[action];
    let hint=fresh?'保存当前材质和背景，下次打开时恢复上次选中的方案。':
      rename?'给方案取个容易记住的名字。':remove?'删除'+label+'后无法恢复，当前预览会保留。':
      '用当前材质和背景覆盖'+label+'。想保留两版，可以取消后点「新建方案」。';
    if(!rename&&!remove&&snapshot.scene.bg==='photo')hint+='只记住图片模式，不保存图片。';
    open(title,hint);
    if(askName) { name.focus();name.select(); }
    else (remove?$('cancel-plan'):submit).focus();
  }
  $('show-guide').onclick=()=>{
    mode='guide';
    const sample=(find(selection)||library.plans[0])?.name||'琉璃彩光';
    open('调用液态玻璃技能','可以直接口述「用液态玻璃技能」，也可以在 Codex 里输入 $liquid-glass。');
    form.hidden=true;$('plan-guide').hidden=false;
    $('voice-example').textContent='用液态玻璃技能，把方案库里的「'+sample+'」应用到设置面板，保留原来的交互。';
    $('guide-back').focus({preventScroll:true});
  };
  $('guide-back').onclick=manage;
  function cancel() {
    if(mode==='guide'||(fromManager&&mode!=='manage'))manage();
    else closeDialog();
  }
  launch('new-plan',()=>edit('create'));
  $('add-managed').onclick=()=>edit('create');
  launch('manage-plans',manage);
  launch('update-plan',()=>{if(find(selection))edit('update',find(selection));});
  $('close-plans').onclick=()=>closeDialog();
  $('cancel-plan').onclick=cancel;
  dialog.oncancel=e=>{e.preventDefault();cancel();};
  name.oninput=()=>{name.removeAttribute('aria-invalid');alert.textContent=session?session+localOnly:'';};
  form.onsubmit=e=>{
    e.preventDefault();
    if(!dialog.open||manager.hidden===false)return;
    const fresh=mode==='create',remove=mode==='remove',rename=mode==='rename';
    const title=clean(name.value);
    if(!fresh&&find(editing.id)!==editing) {
      manage();notify('该方案已在其他页面更新，请重新选择。');return;
    }
    if(fresh&&library.plans.length>=limit) {notify('最多保存 '+limit+' 份，请备份后再整理。');return;}
    if((fresh||rename)&&(!validName(title)||inUse(library.plans,title,editing?.id))) {
      name.setAttribute('aria-invalid','true');
      notify(validName(title)?'已有同名方案，请换个名字。':'请填写有效的方案名称。');
      name.focus();name.select();return;
    }
    const id=fresh?genId():editing.id;
    const {recipe,scene}=current();
    const next=rename?{...editing,name:title}:{id,name:title,recipe,scene};
    const plans=fresh?[next,...library.plans]:remove?library.plans.filter(p=>p.id!==id):
      library.plans.map(p=>p.id===id?next:p);
    let active=library.active;
    if(remove&&id===active)active=null;
    if(fresh||mode==='update')active=id;
    if(!write({version:1,active,plans}))return;
    if(fresh||mode==='update')attach(id);
    if(remove&&id===selection)attach(null);
    renderList();
    const verb={create:'已保存',rename:'已重命名为',remove:'已删除',update:'已更新'}[mode];
    if(fromManager&&!fresh)manage();
    else closeDialog();
    notify(verb+'「'+title+'」'+(session?'。'+localOnly:''));
  };

  $('backup-plans').onclick=()=>{
    const data={format:'liquid-glass-plans',version:1,plans:library.plans.map(({name,recipe,scene})=>({name,recipe,scene}))};
    const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json;charset=utf-8'});
    const a=create('a');a.download='liquid-glass-plans.json';a.href=URL.createObjectURL(blob);
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    notify('已生成 '+data.plans.length+' 份方案的备份，不含本地图片。');
  };
  $('import-plans').onclick=()=>$('library-file').click();
  function importItems(data) {
    if(data?.version===2) {
      const recipe=checkRecipe(data);
      return [{name:'导入 · '+preset(recipe),recipe,scene:{bg:recipe.tone,plain:'#e2ae8f',brightness:100,drift:0}}];
    }
    if(data?.format!=='liquid-glass-plans'||data.version!==1||!Array.isArray(data.plans)||
       !data.plans.length||data.plans.length>limit)bad();
    return data.plans.map(normalize);
  }
  $('library-file').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try {
      if(file.size>1024*1024)bad();
      const items=importItems(JSON.parse(await file.text()));
      if(!dialog.open||mode!=='manage')return;
      const plans=[...library.plans];
      let renamed=0;
      for(const item of items) {
        let n=1,title=item.name;
        const duplicate=()=>plans.some(plan=>folded(plan.name)===folded(title)&&same(plan.recipe,item.recipe)&&same(plan.scene,item.scene));
        while(inUse(plans,title)&&!duplicate()) {
          const suffix=' ('+(++n)+')';
          title=item.name.slice(0,maxLength-suffix.length).replace(/[\uD800-\uDBFF]$/,'').trimEnd()+suffix;
        }
        if(duplicate())continue;
        if(n>1)renamed++;
        plans.push({...item,name:title,id:genId()});
      }
      const count=plans.length-library.plans.length;
      if(plans.length>limit) { notify('合并后超过 '+limit+' 份，本次未导入。');return; }
      if(!count) { notify('这些方案已在库中，无需重复导入。');return; }
      if(!write({...library,plans}))return;
      renderList();manage();
      notify('已导入 '+count+' 份'+(renamed?'，其中 '+renamed+' 份同名方案已自动编号':'')+'。'+(session?localOnly:''));
    } catch { notify('文件无效。请选择本调试台导出的方案库或配方 JSON，大小不超过 1 MB。'); }
  };

  const initial=find(library.active);
  if(initial)switchTo(initial,true);
  renderList();
  return {refresh:showSelection};
}
