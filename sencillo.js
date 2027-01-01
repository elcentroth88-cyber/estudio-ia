// Menú sencillo: a la vista lo de todos los días y el resto detrás de "Ver todas". Lo que usas seguido se queda visible.
(()=>{
 const get=id=>document.getElementById(id),tools=get('tools'),grid=get('mobMoreGrid');if(!tools||!grid)return;
 const TOOLS=['tText','tFonts','tImg','tLoteN','tLogos','aMonta','tStock','tShapes','tStickers','tDatos','tWa','tFranja','tForma','tTabla','tQr','tColores','tCambiar','tTitles','tNews','tCut','aBg','tFix','tCollage','tBrand'];
 const MENU=['bNew','bDesigns','bSave','bTpl','bResize','bBank','tLoteN','tLogos','aMonta','aIdeas','bWeek','bSync','bDrive','bHist','bBackup','bSettings','_pages'];
 const all=[[tools,TOOLS,'toolsAll','id',()=>[...tools.querySelectorAll(':scope>button[id^=t],:scope>button[id^=a]')]],[grid,MENU,'menuAll','mm',()=>[...grid.querySelectorAll('[data-mm]')]]];
 const use=()=>store.get('toolUse',{})||{},idOf=b=>b.dataset.mm||b.id,paints=[];
 for(const [box,core,key,,list] of all){
  const more=document.createElement('button');more.type='button';more.className='mrMore';
  const paint=()=>{const u=use(),open=!!store.get(key,false);let hidden=0;
   for(const b of list()){const rare=!core.includes(idOf(b))&&(u[idOf(b)]||0)<3;b.classList.toggle('mrRare',rare);if(rare)hidden++}
   box.classList.toggle('mrFew',!open);
   let sep=null,any=false;const end=()=>{if(sep)sep.classList.toggle('mrRare',!any)};
   if(box===tools){for(const e of box.children){if(e.classList.contains('sep')){end();sep=e;any=false}else if(list().includes(e)&&!e.classList.contains('mrRare'))any=true}end();
    /* títulos que se quedaron sin botones */
    for(const e of box.querySelectorAll(':scope>.sep'))e.classList.toggle('mrEmpty',!e.nextElementSibling||e.nextElementSibling.classList.contains('sep'))}
   more.textContent=open?'Ver menos':'Ver todas (+'+hidden+')';more.hidden=!hidden;more.setAttribute('aria-expanded',String(open));
   const last=list().pop();if(last&&last.nextElementSibling!==more)last.after(more)};
  more.onclick=e=>{e.stopPropagation();store.set(key,!store.get(key,false));paint()};paints.push(paint);paint();
 }
 const count=e=>{const b=e.target.closest('button');if(!b||b.classList.contains('mrMore')||!idOf(b))return;const u=use();u[idOf(b)]=Math.min(99,(u[idOf(b)]||0)+1);store.set('toolUse',u);if(u[idOf(b)]===3)setTimeout(()=>paints.forEach(f=>f()),300)};
 tools.addEventListener('click',count,true);grid.addEventListener('click',count,true);
 setTimeout(()=>paints.forEach(f=>f()),1200);window.mrMenu=()=>paints.forEach(f=>f());
})();
