/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// Shared by the browser studio and the optional local skill helper.
function liquidGlassRecipe() {
  // id, label, token, units, min, max, step, help
  const spec={
    arc:[
      ['cut','内弧退距','cut','px',0,12,.1,'从玻璃外沿向内量。退距越大，光带会略微变柔。'],
      ['soft','内弧羽化','softness','px',.6,8,.1,'把光带向两边晕开，肤色底建议从 2.8 px 开始。'],
      ['band','光带宽度','band','px',.5,12,.1,'增加弧光面积，模拟更厚的弯曲截面。'],
      ['inner','内弧亮度','inner','%',0,100,1,'只调受光和透光部分。暖底宜用较弱的亮部。'],
      ['depth','内弧暗部','depth','%',0,100,1,'调整弧面背光处的深浅，避免整圈泛白。'],
      ['falloff','弧光延伸','falloff','%',10,50,1,'数值越小，反光越集中在相对的两个角。']
    ],
    spectrum:[
      ['dispersion','色散强度','dispersion','%',0,100,1,'只对弧面加冷暖分色，中心文字和图标保持原色。'],
      ['split','分光距离','split','px',0,8,.1,'调宽冷暖光的间隔。小按钮建议使用 1 到 3 px。'],
      ['hue','光谱色相','hue','°',0,360,1,'调整冷暖分色的基准色相。'],
      ['prismAngle','分光偏角','prism-angle','°',-180,180,1,'让色散沿主光方向偏转，改变彩边出现的位置。'],
      ['bend','边缘折射','bend','%',0,65,1,'从不同位置取样背景，仅放大圆角边缘的景物，文字不参与。'],
      ['ambient','环境映色','ambient','%',0,100,1,'每个控件从周围独立取色，调高后四角映色更明显。'],
      ['sample','取色外扩','sample','px',0,72,1,'增加向控件外部的取样距离。纯色背景各处取色相同。']
    ],
    face:[
      ['radius','面板圆角','radius','px',0,100,1,'外角和内弧共用同一个圆心。'],
      ['alpha','染色浓度','alpha','%',0,100,1,'调低可以透出更多背景。文字始终独立渲染。'],
      ['fog','背景模糊','blur','px',0,40,.5,'只模糊玻璃背后的景物，数值越高雾感越重。'],
      ['sat','饱和度','saturation','%',0,220,1,'改变透过玻璃的背景色彩浓度。'],
      ['contrast','对比度','contrast','%',60,160,1,'压低透过玻璃的明暗差，可以减轻文字背后的干扰。'],
      ['guard','文字衬底','guard','%',0,100,1,'根据文字和背景的明暗，自动在文字下方补一层底色。调到 0 可关闭。'],
      ['dye','玻璃染色','dye','rgb'],['ink','文字颜色','ink','hex']
    ],
    light:[
      ['angle','光源方向','dir','°',0,360,1,'角度沿光线传播方向。135° 从左上照向右下。'],
      ['power','高光强度','power','%',0,100,1,'同时调节外沿、内弧和面光，投影保持独立。'],
      ['rim','外缘宽度','rim','px',0,4,.1,'控制最外侧的切边。浅色底可从 1 px 左右开始。'],
      ['back','反向透光','back','%',0,100,1,'控制背光面的边缘亮度，弱于主光时层次更清晰。'],
      ['fill','表面反光','fill','%',0,60,1,'调整正面的柔和反射，减少漂白感可优先降低它。'],
      ['edgeLight','高光色','edge-light','rgb'],['glow','透射色','glow','rgb']
    ],
    shade:[
      ['shadow','投影浓度','shadow','%',0,70,1,'控制离开玻璃表面的投影，不改变内弧。'],
      ['lift','离地距离','lift','px',0,40,.5,'沿光线方向挪动投影，玻璃越高，阴影离得越远。'],
      ['diffuse','投影柔度','diffuse','px',0,65,1,'增大投影的扩散范围，软化阴影边界。'],
      ['contact','接触阴影','contact','%',0,60,1,'控制紧贴外沿的暗部，帮助浅色背景识别边界。'],
      ['shadeColor','环境暗色','edge-shadow','rgb']
    ],
    press:[
      ['press','按压缩小','press','%',0,12,.1,'设置按住按钮时的缩小比例。系统减少动效时不缩放。'],
      ['spot','触点亮度','spot','%',0,100,1,'调节跟手光斑。整体高光强度也会影响亮度。'],
      ['spotSize','光斑半径','spot-size','px',8,150,1,'改变触点附近柔光覆盖的范围。']
    ]
  };
  const fields=Object.entries(spec).flatMap(([group,items])=>items.map(([id,label,token,unit,min,max,step,help])=>({
    group,id,label,token:'--lg-'+token,unit,min,max,step,help,
    isColor:['rgb','hex'].includes(unit),
    pct:unit==='%' && token!=='falloff'
  })));
  const themes=['skin','light','dark'];
  const presets=['soft','clear','crystal','frost'];
  const toRgb=hex=>hex.slice(1).match(/../g).map(c=>parseInt(c,16)).join(' ');
  const toHex=rgb=>'#'+rgb.trim().split(/\s+/).map(c=>Number(c).toString(16).padStart(2,'0')).join('');
  const round=n=>Number(n.toFixed(3));
  const toCss=(f,v)=> f.unit==='rgb'?toRgb(v):f.isColor?v:f.pct?String(round(v/100)):v+(f.unit==='°'?'deg':f.unit);
  // Use the same schema for the older recipe files and every saved snapshot.
  function checkRecipe(recipe) {
    if(recipe?.version!==2||!themes.includes(recipe.tone)||!presets.includes(recipe.material))throw Error();
    const data={};
    for(const f of fields) {
      const v=recipe.values[f.id];
      if(f.isColor?(typeof v!=='string'||!/^#[a-f0-9]{6}$/i.test(v)):
        (!Number.isFinite(v)||v<f.min||v>f.max||Math.abs((v-f.min)/f.step-Math.round((v-f.min)/f.step))>.0001))throw Error();
      data[f.id]=f.isColor?v.toLowerCase():v;
    }
    return {version:2,tone:recipe.tone,material:recipe.material,values:data};
  }
  function cssLines({tone,material,values:data},snapshot) {
    const lines=[];
    lines.push('/* $liquid-glass | v1 | data-lg-tone="'+tone+'" | preset='+material+' */',
      '/* © TTflysky · 个人学习与贡献许可 · 商用需授权 */',
      '.my-glass[data-lg] {');
    for(const f of fields)if(f.id!=='radius')lines.push('  '+f.token+': '+toCss(f,data[f.id])+';');
    if(snapshot) {
      lines.push('  /* 四角映色与文字衬底快照，动态取色时由当前背景更新 */');
      for(const k of ['env-tl','env-tr','env-br','env-bl','guard-color','guard-alpha']) {
        const token='--lg-'+k,v=snapshot(token);
        if(v)lines.push('  '+token+': '+v+';');
      }
    }
    lines.push('}', '.my-glass[data-lg="panel"] {','  --lg-radius: '+data.radius+'px;','}');
    return lines;
  }
  return {fields,themes,toHex,toRgb,round,toCss,checkRecipe,cssLines};
}

if(typeof module==='object'&&module.exports)module.exports=liquidGlassRecipe;
