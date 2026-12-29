/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// Only validated material values go to stdout. No server, browser or network needed.
const fs=require('node:fs');
const {checkRecipe,cssLines}=require('../assets/recipe.js')();
const {clean,folded,validName,limit}=require('../assets/library.js')(checkRecipe);
const [input,name]=process.argv.slice(2);
const fail=text=>{console.error(text);process.exit(1);};
const alias=s=>clean(s).normalize('NFKC').toLowerCase().replace(/[\s·・、。，“”「」『』《》.,!！?？_-]/gu,'');
const local=['--local','--desktop','--web'].includes(input);
function fromFile(file) {
  const stat=fs.statSync(file);
  if(!stat.isFile()||stat.size>1024*1024)fail('请选择小于等于 1 MB 的方案库 JSON 文件。');
  const data=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  if(data?.format!=='liquid-glass-plans'||data.version!==1||!Array.isArray(data.plans)||
      !data.plans.length||data.plans.length>limit)fail('请选择「管理 → 备份全部」生成的文件。');
  const titles=data.plans.map(plan=>clean(plan.name));
  if(titles.some(title=>!validName(title))||new Set(titles.map(folded)).size!==titles.length)
    fail('方案名无效或重复，请先在调试台整理。');
  return data.plans;
}
function fromSkill() {
  return require('./store.cjs').sources()
    .filter(r=>input==='--local'||(input==='--desktop')===(r.source==='desktop'))
    .flatMap(r=>r.library.plans);
}
if(!input||process.argv.length>4)fail('用法  node scripts/read-plan.cjs --local|--desktop|--web|<备份.json> [方案名称]');
try {
  const plans=local?fromSkill():fromFile(input);
  if(name===undefined)console.log(JSON.stringify([...new Set(plans.map(p=>clean(p.name)))]));
  else {
    const exact=plans.filter(p=>folded(p.name)===folded(name));
    const options=exact.length||!alias(name)?exact:plans.filter(p=>alias(p.name)===alias(name));
    if(!options.length)fail('未找到该方案，请核对名称和调试台中的技能同步状态。');
    const materials=new Set(options.map(p=>cssLines(checkRecipe(p.recipe)).join('\n')));
    if(materials.size!==1||(!exact.length&&new Set(options.map(p=>folded(p.name))).size!==1))
      fail('有多个匹配方案，请说明完整名称和来源。可用 --desktop 或 --web 限定范围。');
    console.log([...materials][0]);
  }
} catch {fail('无法读取或验证方案，没有生成 CSS。请检查本机库、备份文件和参数。');}
