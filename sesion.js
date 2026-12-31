// La cola vive en esta pestaña. No reenviar solicitudes al recuperar el foco.
const sesionIA=(()=>{
  const key='mr-en-curso';
  const note=document.createElement('p');
  note.style.cssText='max-width:min(80vw,360px);font-size:14px;text-align:center';
  note.hidden=true;
  document.getElementById('busySec').after(note);
  let current=null;
  const interrupted='Se interrumpió la sesión anterior. Consulta Mis imágenes con IA antes de repetir. El proveedor podría haber cobrado una solicitud pendiente.';
  try{
    if(sessionStorage.getItem(key)){
      sessionStorage.removeItem(key);
      setTimeout(()=>toast(interrupted,15000),1200);
    }
  }catch{}
  /* en la PC el trabajo sigue aunque cambies de pestaña; el teléfono sí corta la conexión, así que ahí espera a que vuelvas */
  const telefono=/iP(hone|ad|od)|Android/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let vivas=0;
  const marca=n=>{vivas+=n;try{vivas?sessionStorage.setItem(key,'1'):sessionStorage.removeItem(key)}catch{}};
  function start(fondo){
    const controller=new AbortController(),signal=controller.signal;
    let lock;
    async function wake(){
      if(document.hidden||signal.aborted||lock)return;
      try{
        const token=await navigator.wakeLock.request('screen');
        if(signal.aborted||document.hidden||lock){await token.release();return}
        lock=token;
        token.addEventListener('release',()=>{if(lock===token)lock=null});
      }catch{} // No disponible en todos los dispositivos.
    }
    function ready(){
      if(signal.aborted)return Promise.reject(cancelled());
      if(!document.hidden||fondo&&!telefono)return Promise.resolve();
      return new Promise((resolve,reject)=>{
        function check(){
          if(document.hidden&&!signal.aborted)return;
          document.removeEventListener('visibilitychange',check);
          signal.removeEventListener('abort',check);
          if(signal.aborted)reject(cancelled());else resolve();
        }
        signal.addEventListener('abort',check);
        document.addEventListener('visibilitychange',check);
      });
    }
    function cancelled(){return Object.assign(Error('Operación cancelada.'),{aborted:true})}
    function end(){
      if(signal.aborted)return;
      controller.abort();
      aborts.forEach(c=>{try{c.abort('user')}catch{}});aborts.clear();
      document.removeEventListener('visibilitychange',wake);
      lock?.release().catch(()=>{});
      if(!fondo){note.hidden=true;current=null}
      marca(-1);
    }
    const aborts=new Set(),ses={ready,end,signal,aborts,fondo,gasto:0,timer:(fn,ms)=>reloj(fn,ms,telefono)};
    marca(1);
    if(!fondo){
    current=ses;
    note.hidden=false;
    note.textContent='Mantén la app abierta. Si cambias de aplicación, vuelve para autorizar las propuestas. El teléfono puede interrumpir la conexión.';
    }
    document.addEventListener('visibilitychange',wake);
    wake();
    return ses;
  }
  const timer=(fn,ms)=>reloj(fn,ms,!!current);
  function reloj(fn,ms,pausa){
    if(!pausa){const id=setTimeout(fn,ms);return ()=>clearTimeout(id)}
    let id,since;
    function change(){
      if(id!==undefined){
        clearTimeout(id);
        ms-=performance.now()-since;
        id=undefined;
      }
      if(!document.hidden){since=performance.now();id=setTimeout(fn,Math.max(0,ms))}
    }
    document.addEventListener('visibilitychange',change);
    change();
    return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',change)};
  }
  return {start:()=>start(false),fondo:()=>start(true),timer,get active(){return current}};
})();
window.mrSession=sesionIA;
