(()=>{
  const get=id=>document.getElementById(id);
  const panel=document.createElement('section');
  panel.id='mrFlyers';
  panel.innerHTML=`<div class="mrTitle"><strong>Flyers de estilo</strong><span><button type="button" id="mrDel">Borrar de mis flyers</button> <button type="button" id="mrNone">Quitar selección</button></span></div>
    <p>Elige un acabado. La composición se adapta a tu campaña.</p>
    <h4>El Pastorcito</h4>
    <div class="mrGrid" id="mrPastorcito"></div>
    <h4>Generales</h4>
    <div class="mrGrid" id="mrIncluded"></div>
    <h4>Mis flyers · Este dispositivo</h4>
    <div class="mrGrid" id="mrSaved"></div>
    <button type="button" id="mrAdd">＋ Guardar nuevos flyers</button>
    <input type="file" accept="image/*" multiple hidden id="mrFiles">`;
  const box=get('genStyBox');
  (box.closest('.gpStep')?.firstElementChild || box).after(panel);
  const select=get('genStySel');
  function choose(id){
    select.value=id;
    select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  get('mrNone').onclick=()=>choose('');
  get('mrDel').onclick=()=>get('genStyDel').click();
  // La galería reemplaza la lista de estilos guardados y su botón de guardar.
  box.hidden=true;box.style.display='none';get('genStySave').parentElement.style.display='none';
  function cards(grid,items){
    grid.replaceChildren();
    for(const item of items){
      const btn=document.createElement('button'),img=new Image();
      btn.type='button';
      img.src=item.mini||item.imgs[0];
      img.alt='';
      btn.append(img,item.name);
      btn.dataset.styleId=item.id;
      btn.onclick=()=>choose(item.id);
      grid.append(btn);
    }
  }
  let previous;
  window.renderFlyerGallery=()=>{
    window.pdStyles?.();
    if(previous!==genStyles){
      cards(get('mrSaved'),genStyles);
      previous=genStyles;
    }
    for(const btn of panel.querySelectorAll('[data-style-id]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.styleId===select.value));
    }
    get('mrNone').disabled=!select.value;
    get('mrDel').hidden=!select.value||!!genStyCur()?.builtin;
    get('genStyDel').disabled=!!genStyCur()?.builtin;
  };
  const input=get('mrFiles');
  get('mrAdd').onclick=()=>input.click();
  input.onchange=async()=>{
    const files=Array.from(input.files);
    input.value='';
    try{
      busy('Guardando flyers…');
      const added=[];
      for(const file of files){
        const src=await fileToDataURL(file,1024);
        if(genStyles.concat(added).some(x=>x.imgs.length===1&&x.imgs[0]===src))continue;
        added.push({id:'flyer-'+Date.now()+'-'+added.length,name:file.name.replace(/\.[^.]+$/,''),imgs:[src],t:Date.now()});
      }
      const next=genStyles.concat(added);
      await idb.set('genStyles',next);
      genStyles=next;
      genStyRender();
      toast('Flyers nuevos guardados aquí · '+added.length);
    }catch(e){alertErr(e)}finally{busy()}
  };
  window.renderFlyerGallery();
  const sheet=new Image();
  sheet.onload=()=>{
    const names=['Talavera','Postal vintage','Nevada','Negro y oro','Bordado mexicano','Cabaña','Belén','Dulce','Esmeralda'];
    const tile=document.createElement('canvas');
    tile.width=366;tile.height=455;
    mrFlyers=mrFlyers.concat(names.map((name,i)=>{
      tile.getContext('2d').drawImage(sheet,374*(i%3)+4,[5,470,938][Math.floor(i/3)],366,455,0,0,366,455);
      return {id:'mr-nav-'+i,name,imgs:[tile.toDataURL('image/jpeg',.94)],builtin:true};
    }));
    cards(get('mrIncluded'),mrFlyers.filter(x=>!x.flyer));
    genStyRender(select.value||store.get('genStyLast',''));
    genRefUI();
  };
  sheet.onerror=()=>get('mrIncluded').textContent='No se descargaron las muestras. Vuelve a abrir con conexión.';
  sheet.src='flyers.png';
  // Flyers terminados del cliente: las miniaturas vienen juntas y cada original se carga aparte.
  const dir='estilos/pastorcito/',own=[['taquero','Taquero y tacos'],['negro-oro','Negro y oro'],['bordado','Bordado mexicano'],['cabana','Cabaña'],['belen','Belén'],['esmeralda','Esmeralda'],['dulce','Dulce'],['posada','Posada y piñata'],['vintage','Postal vintage'],['talavera','Talavera'],['nevada','Nevada'],['ano-nuevo','Año Nuevo azul y oro']];
  const mini=new Image();
  mini.onload=async()=>{
    const c=document.createElement('canvas');c.width=240;c.height=300;
    try{
      const items=[];
      for(const [i,[file,name]] of own.entries()){
        c.getContext('2d').drawImage(mini,240*(i%4),300*Math.floor(i/4),240,300,0,0,240,300);
        const r=await fetch(dir+file+'.jpg');if(!r.ok)throw Error(r.status);
        items.push({id:'mr-pas-'+file,name:'Pastorcito · '+name,mini:c.toDataURL('image/jpeg',.85),imgs:[await readFileAsDataURL(await r.blob())],builtin:true,flyer:true});
      }
      mrFlyers=items.concat(mrFlyers);
      cards(get('mrPastorcito'),items.map(x=>({...x,name:x.name.split(' · ')[1]})));
      genStyRender(select.value||store.get('genStyLast',''));
      genRefUI();
    }catch{mini.onerror()}
  };
  mini.onerror=()=>get('mrPastorcito').textContent='No se descargaron estos estilos. Vuelve a abrir con conexión.';
  mini.src=dir+'mini.jpg';
})();
