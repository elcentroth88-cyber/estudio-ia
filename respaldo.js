// Respaldo: ventana con botones claros y un aviso semanal. En el teléfono se puede mandar a Archivos o Drive.
(()=>{
 const get=id=>document.getElementById(id),DAY=864e5;
 const dlg=document.createElement('dialog');dlg.id='dlgResp';
 dlg.innerHTML=`<div class="dh"><h2>💽 Guardar respaldo</h2><button type="button" data-x aria-label="Cerrar">✕</button></div>
 <div class="db"><p id="rsWhen"></p><p id="rsHave" role="status"></p>
 <button type="button" class="pri" id="rsShare" hidden>📤 Mandar a Drive o Archivos</button>
 <button type="button" id="rsPick" hidden>📁 Elegir dónde guardarlo</button>
 <button type="button" id="rsDown">⬇ Descargar en este equipo</button>
 <p class="mjTip">Lleva tus clientes, diseños, fotos de platillos y ajustes. No lleva tu clave de IA.</p>
 <hr><p><b>¿Vas a pasar todo a otro equipo?</b> Guarda aquí el respaldo. En el otro equipo abre DISEÑO MR, entra a esta misma ventana y toca este botón. Se junta con lo que ya tengas ahí.</p>
 <button type="button" id="rsLoad">📥 Traer un respaldo</button></div>`;document.body.append(dlg);
 let file=null,turn=0;
 const name=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return 'DISENO-MR-respaldo-'+d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+'.json'};
 const when=()=>{const t=store.get('lastBackup',0);if(!t)return 'Todavía no has guardado un respaldo en este equipo.';const n=Math.floor((Date.now()-t)/DAY);return 'Último respaldo: '+(n<1?'hoy':n===1?'ayer':'hace '+n+' días')+'.'};
 const saved=t=>{store.set('lastBackup',Date.now());store.set('backupLater',0);dlg.close();toast('💽 '+t,7000)};
 async function build(){const me=++turn;file=null;for(const id of ['rsShare','rsPick','rsDown'])get(id).disabled=true;get('rsWhen').textContent=when();get('rsHave').textContent='Preparando…';
  try{const data=await buildBackupData();if(me!==turn)return;const kv=k=>(data.idb.kv.find(x=>x.k===k)||{}).v||[];
   file=new File([JSON.stringify(data)],name(),{type:'application/json'});const mb=file.size/1048576;
   get('rsHave').textContent=[[kv('brands').length,'cliente'],[data.idb.designs.length,'diseño'],[kv('platBank').length,'foto','fotos de platillos','foto de platillo'],[data.idb.tpl.length,'plantilla']].map(([n,s,many,one])=>n+' '+(n===1?one||s:many||s+'s')).join(' · ')+' · '+(mb<1?'menos de 1':mb.toFixed(0))+' MB';
   let ok=false;try{ok=!!navigator.canShare&&navigator.canShare({files:[file]})}catch(e){}
   get('rsShare').hidden=!ok;get('rsPick').hidden=ok||!window.showSaveFilePicker;for(const id of ['rsShare','rsPick','rsDown'])get(id).disabled=false;
  }catch(e){if(me===turn){get('rsHave').textContent='No se pudo preparar el respaldo.';alertErr(e)}}}
 async function open(){note.hidden=true;if(!dlg.open)dlg.showModal();await build()}
 get('rsShare').onclick=async()=>{try{await navigator.share({files:[file]});saved('Respaldo enviado')}catch(e){if(e.name!=='AbortError')toast('No se pudo compartir. Usa Descargar.',6000)}};
 get('rsPick').onclick=async()=>{try{const h=await showSaveFilePicker({suggestedName:file.name,types:[{description:'Respaldo',accept:{'application/json':['.json']}}]}),w=await h.createWritable();await w.write(file);await w.close();saved('Respaldo guardado')}catch(e){if(e.name!=='AbortError')alertErr(e)}};
 get('rsDown').onclick=()=>{download(file,file.name);saved('Respaldo descargado. Guárdalo también en Drive o en una USB.')};
 get('rsLoad').onclick=()=>{dlg.close();get('bRestore').click()};
 dlg.querySelector('[data-x]').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{turn++;file=null});
 get('bBackup').onclick=open;

 const note=document.createElement('aside');note.id='rsNote';note.hidden=true;note.setAttribute('aria-label','Aviso de respaldo');
 note.innerHTML='<p></p><div><button type="button" class="pri">💽 Guardar respaldo</button><button type="button">Mañana</button></div>';document.body.append(note);
 note.querySelectorAll('button')[0].onclick=open;note.querySelectorAll('button')[1].onclick=()=>{store.set('backupLater',Date.now()+DAY);note.hidden=true};
 async function check(){try{if(window.mrSync&&mrSync.recent())return;const last=Math.max(store.get('lastBackup',0)||0,window.dcNative?store.get('lastAutoBackup',0)||0:0);if(Date.now()-last<7*DAY||Date.now()<(store.get('backupLater',0)||0))return;
   if(document.querySelector('dialog[open]')||canvas.getActiveObject()||get('busy').classList.contains('show'))return void setTimeout(check,30000);
   const n=((await idb.designs())||[]).length+((await idb.tpls())||[]).length+((await idb.get('platBank'))||[]).length+((await idb.get('brands'))||[]).filter(b=>b.id!=='mr-pastorcito').length;if(!n)return;
   note.querySelector('p').textContent=(last?'Hace más de una semana que no guardas un respaldo.':'Aún no tienes respaldo.')+' Tus clientes y diseños viven solo en este equipo.';note.hidden=false}catch(e){}}
 setTimeout(check,8000);window.mrRespaldo={open,check};
})();
