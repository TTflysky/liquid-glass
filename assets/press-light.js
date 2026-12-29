/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
/* Optional delegated press lighting. No network, dependencies or business actions. */
function bindLiquidGlass(root) {
  const held = new Map();
  const view = root.ownerDocument?.defaultView || window;
  const doc = view.document;
  const reduce = view.matchMedia('(prefers-reduced-motion: reduce)');
  const options = {capture:true, passive:true};
  const place = item => {
    item.frame=0;
    const {element, box, x, y}=item;
    const pct=v=>Math.min(100,Math.max(0,Math.round(v*100)))+'%';
    element.style.setProperty('--lg-x',pct((x-box.left)/Math.max(1,box.width)));
    element.style.setProperty('--lg-y',pct((y-box.top)/Math.max(1,box.height)));
  };
  const finish = event => {
    const item=held.get(event.pointerId);
    if (!item) return;
    held.delete(event.pointerId);
    if (item.frame) view.cancelAnimationFrame(item.frame);
    item.element.removeAttribute('data-lg-down');
    item.element.style.removeProperty('--lg-x');
    item.element.style.removeProperty('--lg-y');
  };
  const releaseAll=()=>{ for(const pointerId of held.keys()) finish({pointerId}); };
  const onBlur=event=>{if(event.target===view)releaseAll();};
  const press = event => {
    const element=event.target.closest?.('[data-lg-press]');
    if (!element || !root.contains(element) || event.button!==0 || event.isPrimary===false ||
        element.matches(':disabled,[aria-disabled="true"],[inert]')) return;
    releaseAll();
    const x=event.clientX, y=event.clientY;
    const item={element,box:element.getBoundingClientRect(),x,y,x0:x,y0:y,frame:0};
    held.set(event.pointerId,item);
    element.setAttribute('data-lg-down','');
    if (!reduce.matches) place(item);
  };
  const move = event => {
    const item=held.get(event.pointerId);
    if (!item) return;
    const x=event.clientX, y=event.clientY;
    if ((event.pointerType==='touch' && Math.hypot(x-item.x0,y-item.y0)>14) ||
        x<item.box.left || x>item.box.right || y<item.box.top || y>item.box.bottom) {
      finish(event);
      return;
    }
    if (reduce.matches) return;
    item.x=x; item.y=y;
    if (!item.frame) item.frame=view.requestAnimationFrame(()=>place(item));
  };
  const listeners=[
    [root,'pointerdown',press], [view,'pointermove',move], [view,'pointerup',finish],
    [view,'pointercancel',finish], [view,'blur',onBlur], [view,'pagehide',releaseAll],
    [doc,'visibilitychange',releaseAll], [doc,'scroll',releaseAll]
  ];
  for(const [target,name,listener] of listeners) target.addEventListener(name,listener,options);
  return ()=> {
    releaseAll();
    for (const [target,name,listener] of listeners) target.removeEventListener(name,listener,options);
  };
}
