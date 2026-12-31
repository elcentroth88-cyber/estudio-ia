// Imágenes de referencia de la persona: estilos y letras que le gustaron. Se suben una vez y quedan guardadas.
// Viven en la misma lista que «Mis flyers» (genStyles), así que también viajan al sincronizar; las letras llevan letra:true.
(()=>{
 const input=document.createElement('input');input.type='file';input.accept='image/*';input.multiple=true;input.hidden=true;input.id='mrMioFile';document.body.append(input);
 const lista=letra=>genStyles.filter(x=>!!x.letra===!!letra).sort((a,b)=>(b.t||0)-(a.t||0)),por=id=>genStyles.find(x=>x.id===id)||null;
 async function guarda(next){await idb.set('genStyles',next);genStyles=next;genStyRender();for(const w of document.querySelectorAll('.mrFila'))w.mrRepinta?.()}
 function nombre(letra,extra=[]){const base=letra?'Mi letra ':'Mi estilo ',ya=new Set(genStyles.concat(extra).map(x=>x.name));let n=1;while(ya.has(base+n))n++;return base+n}
 // Guarda las imágenes y regresa sus registros. Una repetida no se guarda dos veces: se regresa la que ya estaba.
 async function agrega(files,letra){
  const out=[],nuevas=[],mal=[];busy('Guardando tu imagen…');
  try{
   for(const f of files){let u;try{u=await fileToDataURL(f,1024);await loadImg(u)}catch(e){mal.push(f.name);continue}
    const ya=genStyles.concat(nuevas).find(x=>!!x.letra===!!letra&&x.imgs.length===1&&x.imgs[0]===u);if(ya){out.push(ya);continue}
    const x={id:'mio-'+Date.now().toString(36)+'-'+nuevas.length,name:nombre(letra,nuevas),imgs:[u],t:Date.now()+nuevas.length};if(letra)x.letra=true;nuevas.push(x);out.push(x)}
   if(nuevas.length)await guarda(genStyles.concat(nuevas));
  }finally{busy()}
  if(mal.length)toast('No se pudo abrir: '+mal.join(', ')+'. Guárdala como JPG o PNG y vuelve a subirla.',9000);
  else if(out.length)toast(nuevas.length?(nuevas.length>1?nuevas.length+' imágenes guardadas':'Imagen guardada')+'. La próxima vez ya estará aquí.':'Esa imagen ya la tenías guardada.',5000);
  return out;
 }
 function sube(letra,listo){input.value='';input.onchange=async()=>{const files=[...input.files];input.value='';if(!files.length)return;try{const l=await agrega(files,letra);if(l.length)listo(l.at(-1).id)}catch(e){alertErr(e)}};input.click()}
 // Debajo de cada fila: nombre de la imagen elegida, con cambiar nombre y borrar.
 function barra(wrap,id){
  let b=wrap.nextElementSibling;if(!b?.classList.contains('mrMioBar')){b=document.createElement('div');b.className='mrMioBar';wrap.after(b)}
  const x=por(id);b.hidden=!x;if(!x)return b.replaceChildren();
  const s=document.createElement('span'),n=document.createElement('button'),d=document.createElement('button');n.type=d.type='button';s.textContent='💾 Guardada: '+x.name;n.textContent='Renombrar';d.textContent='Borrar';
  n.onclick=async()=>{const v=(prompt('Nombre para esta imagen:',x.name)||'').trim().slice(0,40);if(v)try{await guarda(genStyles.map(y=>y.id===x.id?{...y,name:v}:y))}catch(e){alertErr(e)}};
  d.onclick=async()=>{if(confirm('¿Borrar “'+x.name+'” de tus imágenes guardadas?'))try{await guarda(genStyles.filter(y=>y.id!==x.id))}catch(e){alertErr(e)}};
  b.replaceChildren(s,n,d);
 }
 function mas(texto,clic){const b=document.createElement('button'),s=document.createElement('span'),t=document.createElement('small');b.type='button';b.className='mrMas';s.textContent='＋';t.textContent=texto;b.append(s,t);b.setAttribute('aria-pressed','false');b.onclick=clic;return b}
 window.mrMios={estilos:()=>lista(false),letras:()=>lista(true),por,agrega,sube,barra,mas};
})();
