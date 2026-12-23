// Galería de tipografías para PC y teléfono. Los archivos están en fuentes/ y se declaran en fuentes.css.
(()=>{
 const EXTRA_FONTS={"Modernas":["League Spartan","Inter","DM Sans","Outfit","Manrope","Sora","Urbanist","Plus Jakarta Sans","Raleway","Nunito","Quicksand","Lato","Open Sans","Work Sans","Rubik","Figtree","Lexend","Space Grotesk","Jost","Josefin Sans","Comfortaa","Kanit","Exo 2","Barlow","Syne","Red Hat Display","Public Sans","Archivo","Glacial Indifference"],"Gruesas y titulares":["League Gothic","Fjalla One","Passion One","Alfa Slab One","Bowlby One","Titan One","Luckiest Guy","Lilita One","Paytone One","Black Ops One","Bungee","Dela Gothic One","Rammetto One","Squada One","Teko","Big Shoulders Display","Sigmar One","Changa One","Racing Sans One","Staatliches","Rubik Mono One","Ultra","Holtwood One SC","Carter One","Chango","Bevan","Antonio","Saira Extra Condensed","Six Caps"],"Manuscritas":["Dancing Script","Great Vibes","Sacramento","Satisfy","Caveat","Allura","Alex Brush","Parisienne","Kaushan Script","Yellowtail","Cookie","Courgette","Pinyon Script","Tangerine","Italianno","Mr Dafoe","Damion","Marck Script","Shadows Into Light","Permanent Marker","Rock Salt","Amatic SC","Indie Flower","Patrick Hand","Homemade Apple","Nothing You Could Do","Reenie Beanie","Kalam","Gloria Hallelujah","Just Another Hand","Oooh Baby","Playball","Niconne","Leckerli One","Oleo Script","Sriracha","Sedgwick Ave Display","Style Script","Ephesis","Birthstone"],"Elegantes":["Cormorant Garamond","Cinzel","Cinzel Decorative","Bodoni Moda","Abril Fatface","DM Serif Display","Libre Baskerville","Lora","Merriweather","EB Garamond","Prata","Marcellus","Italiana","Forum","Tenor Sans","Yeseva One","Gilda Display","Bitter","Crimson Pro","Fraunces","Gloock","Young Serif","Instrument Serif","Julius Sans One","Poiret One","Limelight"],"Mexicanas y con carácter":["Rye","Sancreek","Ewert","Smokum","Rancho","Sail","Emilys Candy","Fascinate","Ribeye Marrow","Galindo","Chewy","Fredoka","Baloo 2","Boogaloo","Sniglet","Bubblegum Sans","Modak","Bagel Fat One","Shrikhand","Monoton","Righteous","Fugaz One","Audiowide","Orbitron","Press Start 2P","VT323","Special Elite","Creepster","Mountains of Christmas","Berkshire Swash","Lemon","Knewave","New Rocker","Metal Mania","UnifrakturCook","Pirata One","Faster One"]};
 const groups={'Las de siempre':FONTS.slice(),...EXTRA_FONTS},all=[...new Set(Object.values(groups).flat())];
 window.userFonts=(window.userFonts||[]).concat(Object.values(EXTRA_FONTS).flat());
 window.fontKnown=f=>all.includes(f);
 window.fontOpts=sel=>(sel&&!all.includes(sel)?`<option selected>${esc(sel)}</option>`:'')+Object.entries(groups).map(([g,l])=>`<optgroup label="${g}">${l.map(f=>`<option ${f===sel?'selected':''}>${f}</option>`).join('')}</optgroup>`).join('');
 const css=document.createElement('style');css.textContent=`#dlgFonts{width:min(900px,95vw)}#dlgFonts .db{width:auto;max-width:100%;box-sizing:border-box;overflow-x:hidden}
#dlgFonts .top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:12px}#dlgFonts .top label{margin:0;min-width:0}#dlgFonts :is(input,select){width:100%;box-sizing:border-box;min-height:44px;font-size:16px}
#fnGrid h3{font-size:13px;margin:16px 0 8px;color:var(--txt)}#fnGrid .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr));gap:8px}
#fnGrid button{height:auto;min-height:84px;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:8px;text-align:left;overflow:hidden;border:1px solid var(--line);border-radius:10px;background:#ffffff08;min-width:0}
#fnGrid button:hover{border-color:var(--acc)}#fnGrid button[aria-pressed=true]{border-color:var(--acc);background:#ffd34318}
#fnGrid b{font-weight:400;font-size:25px;line-height:1.25;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;color:#fff}#fnGrid small{font-size:12px;color:#c2c6cf}
@media(max-width:560px){#fnGrid .g{grid-template-columns:repeat(2,minmax(0,1fr))}#fnGrid b{font-size:21px}}`;document.head.append(css);
 const dlg=document.createElement('dialog');dlg.id='dlgFonts';
 dlg.innerHTML=`<div class="dh"><h2>🔤 Tipografías</h2><button data-close aria-label="Cerrar">✕</button></div><div class="db"><p class="muted" id="fnNote" style="margin:0 0 10px"></p>
 <div class="top"><label>Buscar<input id="fnFind" type="search" placeholder="Nombre de la letra"></label><label>Tipo<select id="fnCat"><option value="">Todas (${all.length})</option>${Object.keys(groups).map(g=>`<option>${g}</option>`).join('')}</select></label></div><div id="fnGrid"></div></div>`;
 document.body.append(dlg);const q=s=>dlg.querySelector(s);dlg.querySelector('[data-close]').onclick=()=>dlg.close();
 let targets=[];
 const texts=o=>!o?[]:isText(o)?[o]:o._objects?o._objects.flatMap(texts):[];
 /* cada letra se descarga hasta que su tarjeta se asoma en pantalla */
 const eye=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const b=e.target.querySelector('b');b.style.fontFamily=`"${e.target.dataset.f}",sans-serif`;eye.unobserve(e.target)}},{root:q('.db'),rootMargin:'150px'});
 const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function draw(){
  eye.disconnect();const grid=q('#fnGrid'),find=plain(q('#fnFind').value.trim()),cat=q('#fnCat').value,cur=targets[0]&&targets[0].fontFamily,sample=(targets[0]&&targets[0].text.trim().split('\n')[0].slice(0,24))||'¡Tacos al pastor!';
  const recent=store.get('fontRecent',[]).filter(f=>all.includes(f)),list=!find&&!cat&&recent.length?{'Usadas hace poco':recent,...groups}:groups;grid.replaceChildren();
  for(const [g,l] of Object.entries(list)){if(cat&&g!==cat)continue;const fs=l.filter(f=>!find||plain(f).includes(find));if(!fs.length)continue;
   const h=document.createElement('h3'),box=document.createElement('div');h.textContent=g;box.className='g';
   for(const f of fs){const b=document.createElement('button'),t=document.createElement('b'),n=document.createElement('small');b.type='button';b.dataset.f=f;t.textContent=sample;n.textContent=f;b.setAttribute('aria-pressed',f===cur);b.append(t,n);b.onclick=()=>use(f).catch(alertErr);box.append(b);eye.observe(b)}
   grid.append(h,box)}
  if(!grid.children.length){const p=document.createElement('p');p.className='muted';p.textContent='No encontré esa letra. Prueba con otro nombre o elige un tipo.';grid.append(p)}
 }
 async function use(f){
  store.set('fontRecent',[f,...store.get('fontRecent',[]).filter(x=>x!==f)].slice(0,6));dlg.close();
  let list=targets.filter(t=>t.canvas||t.group),fresh=!list.length;
  if(fresh)list=[newText('Escribe aquí',{style:'simple',fontFamily:f,fontSize:Math.round(W*.1)})];
  const got=await Promise.all(['400','700'].map(w=>document.fonts.load(`${w} 40px "${f}"`,'Añ').catch(()=>[])));
  if(!FONTS.includes(f)&&!got.flat().length)return toast('No se pudo descargar '+f+'. Conéctate a internet e intenta otra vez.',7000);
  const act=canvas.getActiveObject();
  for(const t of list){t.set('fontFamily',f);if(t.styles)for(const row of Object.values(t.styles))for(const s of Object.values(row))delete s.fontFamily;t.dirty=true}
  if(fresh)addAndSelect(list[0]);
  refreshFonts();if(act&&act.type==='group'&&act.addWithUpdate){act.dirty=true;act.setCoords()}
  canvas.requestRenderAll();histLabel='Tipografía';pushHistory();renderLayers();renderProps();toast('Letra: '+f);
 }
 function open(){
  const o=canvas.getActiveObject();if(o&&(o.mrStk||o.impacto))return toast('Este elemento trae su propia letra. Selecciona un texto normal para cambiarla.',6000);if(o&&o.isEditing)o.exitEditing();targets=texts(o).filter(t=>!t.lockedLayer);
  q('#fnNote').textContent=targets.length>1?'La letra que elijas se pone en los '+targets.length+' textos seleccionados.':targets.length?'Elige una letra para el texto seleccionado.':'No hay un texto seleccionado: al elegir una letra se agrega un texto nuevo.';
  openDialog('dlgFonts');draw();
 }
 q('#fnFind').oninput=draw;q('#fnCat').onchange=()=>{draw();q('.db').scrollTop=0};
 document.getElementById('tFonts').onclick=open;
 window.mrFonts={open,all};
})();
