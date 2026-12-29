/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
/* Read an explicit, already loaded same-origin image or canvas once.
   update() only samples the small in-memory grid. No page capture or network access. */
function createLiquidEnvironment(source) {
  const width=source.naturalWidth || source.videoWidth || source.width;
  const height=source.naturalHeight || source.videoHeight || source.height;
  if(!(width>0&&height>0)) throw new TypeError('A decoded image or canvas is required.');
  const scale=Math.min(1,752/Math.max(width,height));
  const canvas=document.createElement('canvas');
  const w=canvas.width=Math.max(1,Math.round(width*scale));
  const h=canvas.height=Math.max(1,Math.round(height*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,0,0,w,h);
  const texture='url("'+canvas.toDataURL('image/png')+'")';
  const grid=ctx.getImageData(0,0,w,h).data;
  const clamp=(n,max)=>Math.max(0,Math.min(max,n));
  function sample(x,y,rx,ry,brightness) {
    let r=0,g=0,b=0,n=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const px=clamp(Math.round(x+dx*rx/2),w-1);
      const py=clamp(Math.round(y+dy*ry/2),h-1);
      const i=4*(py*w+px);
      const weight=grid[i+3]*(5-Math.abs(dx)-Math.abs(dy));
      r+=grid[i]*weight;g+=grid[i+1]*weight;b+=grid[i+2]*weight;n+=weight;
    }
    return n?[r,g,b].map(c=>Math.round(clamp(c*brightness/n,255))).join(' '):null;
  }
  function update(element,area,options={}) {
    const box=options.box||element.getBoundingClientRect();
    if(!area.width||!area.height||!box.width||!box.height)return [];
    const {cover=false, positionX=.5,positionY=.5,brightness=1}=options;
    const k=Math.max(area.width/width,area.height/height);
    const iw=cover?width*k:area.width, ih=cover?height*k:area.height;
    const ox=area.left+(area.width-iw)*positionX, oy=area.top+(area.height-ih)*positionY;
    const reach=options.reach??(parseFloat(getComputedStyle(element).getPropertyValue('--lg-sample'))||0);
    const dx=box.width*.39+reach*.68,dy=box.height*.39+reach*.68;
    const cx=box.left+box.width/2,cy=box.top+box.height/2;
    const rx=(5+reach*.64)*w/iw, ry=(5+reach*.64)*h/ih;
    const points=[[cx-dx,cy-dy],[cx+dx,cy-dy],[cx+dx,cy+dy],[cx-dx,cy+dy]];
    const colors=points.map(([x,y])=>sample((x-ox)*w/iw-.5,(y-oy)*h/ih-.5,rx,ry,brightness));
    const centers=[[0,0],[-.22,0],[.22,0],[-.32,-.28],[.32,-.28]].map(([x,y])=>
      sample((cx+x*box.width-ox)*w/iw-.5,(cy+y*box.height-oy)*h/ih-.5,
        Math.max(rx,box.width*.08*w/iw),Math.max(ry,box.height*.14*h/ih),brightness));
    const lens=options.lens!==false && element.querySelector(':scope > .lg-prism');
    const zoom=options.zoom||1;
    const cap=options.radius??parseFloat(getComputedStyle(element).getPropertyValue('--lg-radius'));
    setLiquidEnvironment(element,colors,lens?{
      map:texture, brightness, x:(ox-box.left)/zoom, y:(oy-box.top)/zoom,
      w:iw/zoom, h:ih/zoom, cap:Math.min(cap||0,Math.min(box.width,box.height)/(2*zoom))
    }:null);
    protectLiquidText(element,centers.concat(colors),options.material);
    return colors;
  }
  return {update};
}
function setLiquidEnvironment(element,colors=[],texture=null) {
  ['tl','tr','br','bl'].forEach((key,i)=>{
    const prop='--lg-env-'+key;
    const value=colors[i];
    if(!value)element.style.removeProperty(prop);
    else if(element.style.getPropertyValue(prop)!==value)element.style.setProperty(prop,value);
  });
  const host=element.querySelector(':scope > .lg-prism');
  if(!host)return;
  let layer=host.querySelector(':scope > .lg-lens');
  if(!texture||!CSS.supports('mix-blend-mode:screen')||
     !(CSS.supports('mask-image:linear-gradient(black,transparent)')||CSS.supports('-webkit-mask-image:linear-gradient(black,transparent)'))) {
    layer?.remove();return;
  }
  if(!layer) {
    layer=document.createElement('span');
    layer.className='lg-lens';layer.append(document.createElement('span'));host.append(layer);
  }
  const old=layer._lgTexture;
  if(old?.map!==texture.map)layer.style.setProperty('--_lg-map',texture.map);
  for(const key of ['x','y','w','h','cap']) {
    if(old?.[key]!==texture[key]) {
      layer.style.setProperty('--_lg-'+(key==='cap'?key:'bg-'+key),texture[key].toFixed(2)+'px');
    }
  }
  if(old?.brightness!==texture.brightness)layer.style.filter=texture.brightness===1?'none':'brightness('+texture.brightness+')';
  layer._lgTexture=texture;
}

/* Estimate a neutral backing for the requested foreground. This is a visual aid,
   not a guarantee of contrast on a changing photo. */
function protectLiquidText(element,colors,material) {
  const rgb=v=>v.trim().split(/\s+/).map(Number);
  const fromHex=s=>s.slice(1).match(/../g).map(c=>parseInt(c,16));
  let ink,dye,opacity,contrast,saturation;
  if(material) {
    ink=fromHex(material.ink);dye=fromHex(material.dye);
    opacity=material.alpha/100;contrast=material.contrast/100;saturation=material.sat/100;
  } else {
    const st=getComputedStyle(element);
    const opt=key=>st.getPropertyValue('--lg-'+key).trim();
    ink=st.color.match(/[\d.]+/g)?.map(Number).slice(0,3);
    dye=rgb(opt('dye'));
    opacity=parseFloat(opt('alpha')); contrast=parseFloat(opt('contrast'));saturation=parseFloat(opt('saturation'));
  }
  const valid=colors.filter(Boolean);
  if(!valid.length||!ink||ink.length!==3||dye.length!==3||![...ink,...dye,opacity,contrast,saturation].every(Number.isFinite)) {
    element.style.removeProperty('--lg-guard-color');element.style.removeProperty('--lg-guard-alpha');return;
  }
  const weights=[.2126,.7152,.0722];
  const luma=c=>c[0]*weights[0]+c[1]*weights[1]+c[2]*weights[2];
  const linear=c=>c<=10.31475?c/3294.6:((c+14.025)/269.025)**2.4;
  const relative=c=>luma(c.map(linear));
  const lightInk=relative(ink)>.179;
  const fg=relative(ink)+.05;
  const under=valid.map((s,index)=>{
    const channels=rgb(s),gray=luma(channels);
    const alpha=index<5?opacity:Math.min(.92,opacity+.04);
    return channels.map((c,i)=>{
      const filtered=127.5+(gray+(c-gray)*saturation-127.5)*contrast;
      return Math.max(0,Math.min(255,filtered))*(1-alpha)+dye[i]*alpha;
    });
  });
  // The last four samples can lie beyond the edge. Keep their weight lower.
  const extreme=lightInk?Math.max:Math.min;
  const face=under.slice(0,5);
  const mid=extreme(...face.map(relative));
  const limit=extreme(...under.map(relative));
  const target=.8*mid+.2*limit;
  const worst=under.reduce((a,b)=>Math.abs(relative(a)-target)<Math.abs(relative(b)-target)?a:b);
  const backing=lightInk?0:255;
  const ratio=v=> {
    const surface=relative(worst.map(c=>c+(backing-c)*v))+.05;
    return lightInk?fg/surface:surface/fg;
  };
  let amount=0;
  if(ratio(0)<4.8) {
    let lo=0,hi=.72;
    for(let j=0;j<7;j++){
      const mid=(lo+hi)/2;
      if(ratio(mid)<4.8)lo=mid;else hi=mid;
    }
    amount=hi;
  }
  element.style.setProperty('--lg-guard-color',lightInk?'0 0 0':'255 255 255');
  element.style.setProperty('--lg-guard-alpha',amount.toFixed(3));
}

/* Optional adapter for an object-fit:cover <img> inside a glass component root.
   Use update() after an application-controlled move. Call destroy() on unmount. */
function bindLiquidEnvironment(root,image,options={}) {
  if(!root || !image)throw new TypeError('Pass a component root and its background image.');
  const view=root.ownerDocument?.defaultView || window;
  let env=null,frame=0,disposed=false;
  const targets=()=>Array.from(root.querySelectorAll(options.selector||'[data-lg]'));
  const tracked=new Set();
  const clear=el=>{
    setLiquidEnvironment(el);
    el.style.removeProperty('--lg-guard-color');
    el.style.removeProperty('--lg-guard-alpha');
  };
  function paint() {
    frame=0;
    if(disposed||!env)return;
    const rect=image.getBoundingClientRect(), list=targets();
    const items=list.map(el=>({el,box:el.getBoundingClientRect()}));
    for(const old of tracked)if(!list.includes(old)){clear(old);observer?.unobserve(old);tracked.delete(old);}
    for(const {el,box} of items) {
      if(!tracked.has(el)){tracked.add(el);observer?.observe(el);}
      env.update(el,rect,{cover:true,...options,box});
    }
  }
  function update() { if(!disposed&&!frame)frame=view.requestAnimationFrame(paint); }
  function refresh() {
    if(disposed)return;
    try { env=createLiquidEnvironment(image);update(); }
    catch(error) {
      env=null;tracked.forEach(clear);
      if(typeof options.onError==='function')options.onError(error);
    }
  }
  const observer=view.ResizeObserver?new view.ResizeObserver(update):null;
  if(root.nodeType===1)observer?.observe(root);
  observer?.observe(image);
  view.addEventListener('resize',update,{passive:true});
  view.addEventListener('scroll',update,{passive:true,capture:true});
  image.addEventListener('load',refresh);
  image.addEventListener('error',refresh);
  if(image.complete)refresh();
  return {
    update,refresh,
    destroy() {
      disposed=true;env=null;
      if(frame)view.cancelAnimationFrame(frame);
      image.removeEventListener('load',refresh);
      image.removeEventListener('error',refresh);
      view.removeEventListener('resize',update);
      view.removeEventListener('scroll',update,true);
      observer?.disconnect();
      tracked.forEach(clear);tracked.clear();
    }
  };
}
