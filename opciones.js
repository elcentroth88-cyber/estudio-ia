// Opciones para armar el pedido con toques. Todo queda escrito en el cuadro, a la vista y corregible:
// lo marcado se lee del propio texto, así que escribir a mano y tocar opciones se pueden mezclar.
(()=>{
 // Pieza: [botón, singular, plural, artículo, cómo reconocerla ya escrita]
 const PIEZAS=[
  ['📄 Flyer','Flyer','Flyers','un','fl(?:y|ay)ers?|volantes?'],
  ['📱 Historia','Historia','Historias','una','historias?'],
  ['🔲 Post cuadrado','Post cuadrado','Posts cuadrados','un','posts? cuadrados?'],
  ['🪧 Cartel','Cartel','Carteles','un','cartel(?:es)?'],
  ['💌 Invitación','Invitación','Invitaciones','una','invitaci(?:ó|o)n(?:es)?'],
  ['🎉 Felicitación','Felicitación','Felicitaciones','una','felicitaci(?:ó|o)n(?:es)?'],
  ['📢 Aviso','Aviso','Avisos','un','avisos?']
 ];
 const DISENO=['','Diseño','Diseños','un','dise(?:ñ|n)os?|posts?|publicaci(?:ó|o)n(?:es)?'];
 // Las frases describen el diseño; no agregan precios, fechas ni títulos.
 const GRUPOS=[
  {id:'motivo',t:'¿Para qué es?',o:[['😋 Antojar','Para antojar'],['🏷️ Promoción','Es una promoción'],['2️⃣ 2x1','Promoción 2x1'],['🆕 Producto nuevo','Presenta un producto nuevo'],['📍 Invitar a venir','Invita a visitar el negocio'],['🛵 A domicilio','Anuncia el servicio a domicilio'],['🎊 Día especial','Celebra un día especial'],['🎤 Evento','Anuncia un evento']]},
  {id:'escena',t:'¿Qué se ve?',varias:true,o:[['🍽️ Producto grande','El producto grande al frente'],['🧺 Varios juntos','Varios productos juntos en la mesa'],['🏠 El negocio atrás','El negocio de fondo'],['👨‍👩‍👧 Gente disfrutando','Gente disfrutando al fondo'],['🔥 Humo y vapor','Con humo y vapor'],['⬜ Fondo liso','Fondo liso, sin distracciones']]},
  {id:'estilo',t:'¿Cómo lo quieres?',o:[['🇲🇽 Mexicano','Estilo mexicano con colores vivos'],['✨ Elegante','Estilo elegante, oscuro con dorado'],['🪵 Rústico','Estilo rústico con madera'],['🧼 Limpio','Estilo moderno, limpio y con pocos elementos'],['⚡ Llamativo','Estilo llamativo con mucho contraste'],['🎈 Divertido','Estilo divertido y alegre'],['🎄 Navideño','Estilo navideño'],['📜 Antiguo','Estilo antiguo, tipo cartel de época']]}
 ];
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const frase=f=>new RegExp('(^|[.;:\\n]\\s*|\\s)'+esc(f)+'(?=\\s*(?:[.;\\n]|$))','i');
 const tiene=(t,f)=>frase(f).test(t);
 const junta=t=>t.replace(/[ \t]{2,}/g,' ').replace(/(?:\s*\.){2,}/g,'.').replace(/^[\s.;]+/,'').trim();
 const quita=(t,f)=>junta(t.replace(new RegExp(frase(f).source+'\\s*[.;]?','i'),'$1 '));
 const agrega=(t,f)=>{t=t.trim();return (t?t+(/[.;:!?…]$/.test(t)?' ':'. '):'')+f+'.'};
 const TODAS=GRUPOS.flatMap(g=>g.o.map(o=>o[1]));
 const LEAD='^(\\s*(?:(?:por favor|quiero|necesito|hazme|haz|dame|crea|créame|un|una|unos|unas|\\d{1,2}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta)\\s+)*)';
 // La pieza solo se busca al inicio: "la historia de mi abuela" no es una Historia de Instagram.
 function pieza(t){for(const p of [...PIEZAS,DISENO]){const m=new RegExp(LEAD+'('+p[4]+')(?=[\\s.,;:]|$)','i').exec(t);if(m)return {p,lead:m[1],resto:t.slice(m[0].length)}}return null}
 function ponPieza(t,p){
  const a=pieza(t);if(!a)return t.trim()?p[1]+(/^(?:de|del|para|con|en)\s/i.test(t.trim())?' ':'. ')+t.trim():p[1]+'.';
  const n=/(\d{1,2}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta)\s+$/i.exec(a.lead),varios=n&&n[1]!=='1',lead=a.lead.replace(/\buna?(\s+)$/i,(m,s)=>(m[0]==='U'?p[3][0].toUpperCase()+p[3].slice(1):p[3])+s);
  const w=varios?p[2]:p[1];return lead+(lead.trim()?w.toLowerCase():w)+a.resto;
 }
 function quitaPieza(t){const a=pieza(t);if(!a)return t;return /^\s*[.;]?\s*$/.test(a.resto)?'':/^\s*\./.test(a.resto)&&!a.lead.trim()?junta(a.resto):ponPieza(t,DISENO)}
 const deNombre=(resto,n)=>new RegExp('^\\s+de\\s+'+esc(n)+'(?=[\\s.,;:]|$)','i').exec(resto);
 const nombreEn=(t,lista)=>[...lista].sort((a,b)=>b.length-a.length).find(n=>{const a=pieza(t);return a&&deNombre(a.resto,n)||tiene(t,'Producto: '+n)})||'';
 function ponNombre(t,n,lista){
  const ya=nombreEn(t,lista);
  if(ya){let a=pieza(t);const m=a&&deNombre(a.resto,ya);
   if(m)t=t.slice(0,t.length-a.resto.length)+(n===ya?'':' de '+n)+a.resto.slice(m[0].length);
   else{t=quita(t,'Producto: '+ya);if(n!==ya)t=agrega(t,'Producto: '+n)}
   return junta(t)}
  if(!pieza(t))t=ponPieza(t,DISENO);const a=pieza(t);
  return /^\s*(?:[.;]|$)/.test(a.resto)?t.slice(0,t.length-a.resto.length)+' de '+n+(a.resto.trim()?a.resto:'.'):agrega(t,'Producto: '+n);
 }
 function toca(t,g,f){
  if(tiene(t,f))return quita(t,f);
  if(!g.varias){const otra=g.o.find(o=>tiene(t,o[1]));if(otra)return t.replace(frase(otra[1]),(m,a)=>a+f)}
  return agrega(t,f);
 }
 let sello=0;
 // campo: cuadro de texto · lugar: elemento después del cual van las opciones · nombres: productos con foto · medida: fila de medidas, si la sección la lleva
 function monta(campo,lugar,nombres,medida){
  const box=document.createElement('div'),uno=++sello;box.className='opPed';
  const nota=document.createElement('p');nota.className='opNota';nota.textContent='Toca lo que quieras y se escribe solo arriba. También puedes corregirlo a mano.';box.append(nota);
  const escribe=t=>{t=t.replace(/^\s*Diseño\.\s*/,'');if(campo.maxLength>0&&t.length>campo.maxLength)return toast('El pedido ya está muy largo. Quita algo para agregar otra opción.');
   campo.value=t;campo.dispatchEvent(Object.assign(new Event('input',{bubbles:true}),{mrOpcion:true}));pinta()};
  const fila=(id,titulo)=>{const s=document.createElement('div'),h=document.createElement('b'),r=document.createElement('div');h.id='op'+uno+id;h.textContent=titulo;r.className='opFila';r.setAttribute('role','group');r.setAttribute('aria-labelledby',h.id);s.append(h,r);box.append(s);return [s,r]};
  const boton=(texto,si,clic)=>{const b=document.createElement('button');b.type='button';b.textContent=texto;b.onclick=clic;b.mrSi=si;return b};
  const [,fp]=fila('pieza','¿Qué necesitas?');
  fp.append(...PIEZAS.map(p=>boton(p[0],t=>pieza(t)?.p===p,()=>{const t=campo.value;escribe(pieza(t)?.p===p?quitaPieza(t):ponPieza(t,p))})));
  if(medida){const [s,r]=fila('medida','¿De qué medida?');medida(r,s.firstChild)}
  const [sn,fn]=fila('nombre','¿De qué producto?');let clave=null;
  for(const g of GRUPOS){const [,r]=fila(g.id,g.t);r.append(...g.o.map(([n,f])=>boton(n,t=>tiene(t,f),()=>escribe(toca(campo.value,g,f)))))}
  function pinta(){
   const lista=[...new Set((nombres?.()||[]).map(n=>String(n||'').replace(/\s+/g,' ').trim()).filter(Boolean))].slice(0,40),k=JSON.stringify(lista);
   if(k!==clave){clave=k;sn.hidden=!lista.length;fn.replaceChildren(...lista.map(n=>boton(n,t=>nombreEn(t,lista)===n,()=>escribe(ponNombre(campo.value,n,lista)))))}
   for(const b of box.querySelectorAll('.opFila button'))if(b.mrSi)b.setAttribute('aria-pressed',String(!!b.mrSi(campo.value)));
  }
  campo.addEventListener('input',e=>{if(!e.mrOpcion)pinta()});lugar.after(box);pinta();return {pinta};
 }
 window.mrOpciones={monta,
  // El pedido sin las frases de las opciones: de ahí se leen el título y el producto.
  limpio:t=>{t=String(t||'');for(const f of TODAS)if(tiene(t,f))t=quita(t,f);return t.replace(/(^|[.;\n]\s*)Producto:\s*/gi,'$1')},
  sinPieza:t=>{const a=pieza(t);return a&&!/\d|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce/i.test(a.lead)?a.resto:t},
  conMotivo:t=>GRUPOS[0].o.some(o=>tiene(t,o[1])),
  _:{pieza,ponPieza,quitaPieza,ponNombre,toca,GRUPOS,PIEZAS}};
})();
