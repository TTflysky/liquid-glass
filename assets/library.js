/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// One validation boundary for browser storage, local sync and the skill reader.
function glassLibrarySchema(checkRecipe) {
  const limit=120,maxLength=28;
  const bgNames={skin:'肤色',dark:'深色',light:'浅色',prism:'彩光',plain:'纯色',photo:'本地图片'};
  const empty=()=>({version:1,active:null,plans:[]});
  const clean=s=>typeof s==='string'?s.trim().replace(/\s+/gu,' ').normalize('NFC'):'';
  const folded=s=>clean(s).toLowerCase();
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
  return {limit,maxLength,bgNames,empty,clean,folded,validName,bad,normalize,decode};
}
if(typeof module==='object'&&module.exports)module.exports=glassLibrarySchema;
