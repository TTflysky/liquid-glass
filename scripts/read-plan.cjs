/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// Offline only. Read the selected backup as data, never as markup or executable code.
const fs=require('node:fs');
const {checkRecipe,cssLines}=require('../assets/recipe.js')();
const [file,name]=process.argv.slice(2);
const label=value=>typeof value==='string'?value.trim().replace(/\s+/gu,' ').normalize('NFC'):'';
const valid=title=>title.length&&title.length<=28&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(title);
const fail=text=>{console.error(text);process.exit(1);};

if(!file||process.argv.length>4)fail('用法  node scripts/read-plan.cjs <方案库.json> [方案名称]');
try {
  const stat=fs.statSync(file);
  if(!stat.isFile()||stat.size>1024*1024)fail('请选择小于等于 1 MB 的方案库 JSON 文件。');
  const data=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  if(data?.format!=='liquid-glass-plans'||data.version!==1||!Array.isArray(data.plans)||
      !data.plans.length||data.plans.length>120)fail('请选择「管理 → 备份全部」生成的文件。');
  const titles=data.plans.map(plan=>label(plan.name));
  const keys=titles.map(title=>title.toLowerCase());
  if(titles.some(title=>!valid(title))||new Set(keys).size!==keys.length)fail('方案名无效或重复，请先在调试台整理。');
  if(name===undefined)console.log(JSON.stringify(titles));
  else {
    const index=keys.indexOf(label(name).toLowerCase());
    if(index<0)fail('未找到该方案，请先核对方案名。');
    const recipe=checkRecipe(data.plans[index].recipe);
    console.log(cssLines(recipe).join('\n'));
  }
} catch {
  fail('无法读取或验证该方案，没有生成 CSS。请检查文件和参数。');
}
