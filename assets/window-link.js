/* Liquid Glass · © 2026 TTflysky / tang-changxu · 个人学习与贡献许可，商用须事先取得书面授权。 See LICENSE. */
'use strict';

// Optional, explicit tab-to-tab transport. A MessagePort connects the two
// windows the user just opened. Only the three public write operations exist.
function glassWindowLink({local,site,native,post,genId,notify}) {
  const protocol='liquid-glass-window-v1',sender=new URL(site).origin;
  const received=native&&location.hash.match(/^#glass-window=([a-f0-9]{24})$/)?.[1];
  const routes=['claim','web','online'];
  if(received&&window.opener) {
    const source=window.opener;
    window.opener=null;
    history.replaceState(null,'',location.pathname);
    const {port1,port2}=new MessageChannel();
    port1.onmessage=async({data})=>{
      if(!data||!routes.includes(data.route)||!Number.isSafeInteger(data.id)||
         !/^[a-f0-9]{64}$/.test(data.auth))return;
      const {id,route,auth,body}=data;
      try {
        const result=await post(route,auth,body,true);
        port1.postMessage({id,result});
        if(route==='web'){
          notify('已收到网页版方案。保持两个窗口打开即可继续同步。');
          window.dispatchEvent(new Event('glasslinked'));
        }
      } catch(e) {
        port1.postMessage({id,error:/^\d{3}$/.test(e.message)?e.message:'disconnected'});
      }
    };
    source.postMessage({protocol,nonce:received},sender,[port2]);
    window.addEventListener('pagehide',()=>port1.close(),{once:true});
  }
  let remote=null,port=null,seq=0;
  const queue=new Map();
  const live=()=>!!port&&!!remote&&!remote.closed;
  function open() {
    return new Promise((resolve,reject)=>{
      const nonce=genId();
      const tab=window.open(local+'/#glass-window='+nonce,'_blank');
      if(!tab){reject(Error('popup'));return;}
      function done(){
        clearTimeout(timer);window.removeEventListener('message',welcome);
      }
      function welcome(e){
        if(e.origin!==local||e.source!==tab||e.data?.protocol!==protocol||
           e.data.nonce!==nonce||e.ports.length!==1)return;
        done();
        port?.close();
        remote=tab;port=e.ports[0];
        port.onmessage=({data})=>queue.get(data?.id)?.(data);
        resolve();
      }
      const timer=setTimeout(()=>{done();reject(Error('disconnected'));},9000);
      window.addEventListener('message',welcome);
    });
  }
  function request(route,auth,body) {
    return new Promise((resolve,reject)=>{
      if(!routes.includes(route)||!live()){reject(Error('disconnected'));return;}
      const id=++seq;
      const timer=setTimeout(()=>{
        queue.delete(id);port?.close();port=null;reject(Error('disconnected'));
      },8000);
      queue.set(id,data=>{
        queue.delete(id);clearTimeout(timer);
        if(data.error)reject(Error(data.error));
        else resolve(data.result);
      });
      port.postMessage({id,route,auth,body});
    });
  }
  return {open,live,request};
}
