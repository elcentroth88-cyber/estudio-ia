// Las referencias aportan dirección visual. El contenido pertenece al encargo actual.
const estilosMesa=(()=>{
  const styles=[
    {name:'Glaseado y caramelo',title:'#fffaf1',depth:'#b4080f',paper:'#69050c',ink:'#fffaf1',accent:'#ffe44c',edge:'#ffead0',font:'Lobster',
     art:'Fondo terciopelo granate con viñeta. Lettering blanco de glaseado convexo con bisel brillante, doble extrusión cereza y sombra oclusiva. Mesa de nogal, luces de veladoras en cristal ámbar. Bastones de caramelo y lazos satinados en esquinas, galletas de jengibre con ribete de azúcar. Transición ondulada de glaseado y ramas de pino. Pie vino con acentos amarillos.'},
    {name:'Bordado mexicano',title:'#ac071d',depth:'#630712',paper:'#fff0d6',ink:'#561122',accent:'#ffdf58',edge:'#e8ad32',font:'Pacifico',
     art:'Manta de algodón marfil con trama visible a escala fina. Lettering rojo en puntada de satén con hebras direccionales y sombra corta. Colibríes de hilo multicolor, hojas verdes y nochebuenas bordadas en los márgenes. Camino de mesa tejido magenta sobre madera. Cordón trenzado dorado entre escenas, cenefa de puntadas rojas. Pie de terciopelo carmín y horarios en manta clara.'},
    {name:'Nieve y satén',title:'#bf0c18',depth:'#740510',paper:'#fffdf5',ink:'#123b24',accent:'#153b24',edge:'#ba902e',font:'Lobster',
     art:'Blanco invernal luminoso, pino escarchado y bayas en las esquinas. Caligrafía roja de esmalte pulido con finos reflejos blancos y remate de cinta. Mesa de madera clara, farol a contraluz, regalos de papel kraft a los lados. Lazo de satén carmesí y campanillas de latón como transición. Pie marfil con filete verde abeto y franja roja de horarios.'},
    {name:'Rótulo de verbena',title:'#fff1c8',depth:'#a30c0a',paper:'#071239',ink:'#fff5de',accent:'#ffdf74',edge:'#ffc442',font:'Lobster',
      relief:.009,art:'Rotulación mexicana pintada a mano, curvas gruesas de tinta marfil con extrusión bermellón desplazada y sombra profunda azul tinta. Papel de seda troquelado y flecos de papel en acentos de magenta, turquesa y amarillo. Luz de faroles ámbar sobre índigo. Limita el color cálido a reflejos y conserva los blancos del producto.'},
    {name:'Oro satinado y verde bosque',title:'#ffe8a4',depth:'#805212',paper:'#04291d',ink:'#fff6dc',accent:'#ffdf7e',edge:'#eabd59',font:'Lobster',
      metal:['#fff9da','#fff1b7','#edbc5a','#fff3ce','#d29438','#ffda84'],relief:.003,
      art:'Caligrafía ligada de oro champán con bisel suave, reflejos anchos y difusos. Terciopelo verde bosque, toques de satén rubí y detalles de latón pulido. Luz envolvente con pequeños reflejos desenfocados. Contrasta fibras mate y metal sin teñir la comida.'},
    {name:'Oro grabado y azul noche',title:'#ffda74',depth:'#71350a',paper:'#061531',ink:'#fff9e9',accent:'#ffdd80',edge:'#eebb50',font:'Playfair Display',
      metal:['#ffda72','#fff9c7','#e9a629','#b97017','#fff1a3','#ffd05c','#d88419'],relief:.005,
      art:'Tipografía serif de alto contraste, oro grabado con biseles nítidos, microtextura de lámina y brillos especulares selectivos. Filigrana dorada fina sobre azul medianoche con profundidad atmosférica. Contraluz cálida y relleno azul frío en las sombras. Usa símbolos religiosos únicamente a petición expresa.'}
  ];
  function lettering(s,w){
    return {fill:s.metal?makeGrad(s.metal):s.title,fontWeight:'normal',stroke:s.depth,strokeWidth:w*.0018,
      paintFirst:'stroke',extrude:w*(s.relief??(s.font==='Pacifico'?.002:.006)),extrudeColor:s.depth,
      outerColor:s.metal?s.edge:s.title,outerWidth:w*(s.metal?.001:.002),dropShadow:true};
  }
  function init(panel){
    const field=document.createElement('label');
    field.innerHTML=`Acabado visual<select id="daMesa"><option value="">Sin acabado predefinido</option>
      <option value="serie">Serie · tres acabados originales</option>
      <option value="muestra">Serie · cuatro referencias nuevas</option>
      <option value="todos">Serie · los seis acabados</option></select>
      <span class="tip">El acabado define textura, luz y lettering. Las series alternan estilos según la cantidad de propuestas que elijas. Para explorar composiciones distintas con el mismo acabado, selecciona uno y pide varias propuestas.</span>`;
    panel.querySelector('#daMode').closest('label').after(field);
    const layout=document.createElement('label');
    layout.innerHTML='<select id="daStructure"><option value="free">Libre · solo acabados</option><option value="bands">Franjas de campaña · distribución anterior</option></select>';
    layout.prepend('Composición de campaña');
    field.after(layout);
    styles.forEach((s,i)=>$('#daMesa').add(new Option(s.name,String(i))));
  }
  function select(value,index){
    if(!value)return null;
    const order={serie:[0,1,2],muestra:[3,0,4,5],todos:[0,1,2,3,4,5]}[value];
    return styles[order?order[index%order.length]:Number(value)]||null;
  }
  function finishGuide(s){
    const material=s.metal||s.relief?s.art:[
      'Glaseado blanco convexo con reflejos puntuales, contornos de caramelo, extrusión cereza y sombra de contacto sobre tonos granate. Curvas fluidas y brillo de azúcar pulida. Contrasta la superficie lisa con grano de galleta, destellos de satén rojo y reflejos de cristal ámbar.',
      'Bordado mexicano sobre manta marfil. Puntada de satén carmín siguiendo el trazo de cada letra, volumen de hilo, fibras finas, acentos multicolor y sombra corta. El producto conserva textura fotográfica.',
      'Esmalte rojo con reflejos blancos finos, caligrafía satinada, luz difusa de invierno sobre blanco perla, acentos verde abeto y metal cálido. Contraste entre superficies mate y brillantes.'
    ][styles.indexOf(s)];
    return s.name+'. '+material+' Traslada solo el acabado a la campaña actual. Inventa la composición desde el objetivo, el formato y el producto. No heredes posiciones, proporciones, objetos, festividad, datos ni ornamentos de los ejemplos. Ajusta el color a la identidad del cliente.';
  }
  function guide(s){
    return s.name+'. '+s.art+' Usa una sola familia material. Si la campaña no es navideña, adapta los motivos a la ocasión pedida manteniendo materiales, luz y color. No inventes festividades. Jerarquía editorial 4:5 adaptable: saludo y mensaje junto al logo, mesa protagonista al centro, fachadas reales alineadas sobre sus datos y horarios al pie solo si se proporcionan. Redistribuye espacios ausentes. Fotografía comercial realista, vista ligeramente elevada, productos a distintas profundidades, sombras de contacto, reflejos en vidrio, blancos neutros, ingredientes frescos sin dominante naranja. La textura decorativa jamás cubre la comida. Conserva la identidad y el texto autorizado. No copies datos, sucursales ni marcas de las referencias.';
  }
  // Los índices del director solo clasifican. Cada cadena se toma literalmente del editor.
  function layout(lines,assets,plan,w,h,logo){
    const groups={titulo:[],mensaje:[],contacto:[],horario:[]};
    let contact=false;
    lines.forEach((line,i)=>{
      let key=plan.rolesTexto?.[i];
      if(!Object.hasOwn(groups,key)){
        if(/horario|lunes|martes|miércoles|jueves|viernes|sábado|domingo|\d{1,2}:\d{2}/i.test(line))key='horario';
        else if(/matriz|sucursal|tel\.|calle|avenida|col\.|\d[\d ()+-]{6,}\d/i.test(line)||contact)key='contacto';
        else key=groups.titulo.length?'mensaje':'titulo';
      }
      if(key==='contacto')contact=true;
      if(key==='titulo'&&groups.titulo.length)key='mensaje';
      groups[key].push(i);
    });
    const products=[],shops=[];
    assets.forEach((a,i)=>(a.kind==='local'?shops:products).push(i));
    const topLogo=logo?.pos[0]==='t',bottomLogo=logo?.pos[0]==='b';
    const logoHeight=logo?Math.min(.3,w/h*logo.size/100)+.09*w/h:0;
    const inset=logo?Math.min(.56,logo.size/100+.095):0;
    const beside=topLogo&&logo.pos[1]!=='c';
    const start=topLogo&&!beside?logoHeight:.025;
    const end=bottomLogo?1-logoHeight:.975;
    const contacts=groups.contacto.length,hours=groups.horario.length;
    const header=groups.titulo.length+groups.mensaje.length;
    const weights=[header?Math.min(.34,.14+groups.mensaje.length*.055):0,
      products.length||!shops.length?.36:0,shops.length?.19:0,contacts?Math.min(.32,.09+.017*contacts):0,hours?.09:0];
    const sum=weights.reduce((a,b)=>a+b,0);
    let y=start;
    const bands=weights.map(v=>{const b=[.04*w,y*h,.92*w,v/sum*(end-start)*h];y+=b[3]/h;return b});
    if(beside){
      for(const box of bands)if(box[1]<logoHeight*h && box[3]>0){
        box[2]-=w*inset;if(logo.pos[1]==='l')box[0]+=w*inset;
      }
    }
    return {groups,products,shops,bands};
  }
  async function layers(d,bg){
    const {theme:s,layout:{bands,groups,products,shops},lines,assets,w,h}=d;
    const list=[bg];
    const rect=(name,[left,top,width,height],fill,edge,rx=0)=>list.push(new fabric.Rect({
      name,left,top,width,height,fill,stroke:edge,strokeWidth:edge?w*.002:0,rx,ry:rx,
      strokeDashArray:s.font==='Pacifico'?[w*.006,w*.004]:null
    }));
    function label(i,box,fill,kind){
      const [x,y,a,b]=box,title=kind==='Titular';
      const font=title?d.font||s.font:'Montserrat';
      const obj=new fabric.FancyText(lines[i],{name:kind+' · '+(i+1),width:a*.97,
        fontFamily:font,fontSize:Math.min(b*.74,w*(title?.125:.034)),fontWeight:title?'normal':'bold',
        textAlign:'center',lineHeight:1.02,splitByGrapheme:true,fill,originX:'center',originY:'center',left:x+a/2,top:y+b/2});
      if(title){
        obj.set(lettering(s,w));
        if(d.fontEffect.startsWith('Metal'))applyStyle(obj,'plata');
        if(d.fontEffect.startsWith('3D'))applyStyle(obj,'oro3d');
        if(d.fontEffect==='Texto curvo')obj.set({curve:18});
        if(d.fontEffect==='Perspectiva')obj.set({skewX:-10});
        if(/^(Lettering|Rótulo)/.test(d.fontEffect))obj.set({fontStyle:'italic',outerWidth:w*.004});
      }
      obj.initDimensions();
      obj.scale(Math.min(1,a*.97/obj.getScaledWidth(),b*(title?.85:.93)/obj.getScaledHeight()));
      list.push(obj);
    }
    const [x,y,a,b]=bands[0],th=groups.titulo.length?b*(groups.mensaje.length?.58:1):0;
    if(b){
      rect('Soporte del mensaje',bands[0],s.paper+'ed',null,w*.018);
      groups.titulo.forEach(i=>label(i,[x,y,a,th],s.title,'Titular'));
      const step=(b-th)/Math.max(1,groups.mensaje.length);
      groups.mensaje.forEach((i,j)=>label(i,[x,y+th+step*j,a,step],s.ink,'Mensaje'));
    }
    for(const [k,ids] of [[1,products],[2,shops]]){
      if(!ids.length)continue;
      const [l,t,width,height]=bands[k];
      const cols=k===2?ids.length:Math.min(ids.length,Math.ceil(Math.sqrt(ids.length*width/height)));
      const rows=Math.ceil(ids.length/cols),bh=height/rows;
      for(const [n,i] of ids.entries()){
        const row=Math.floor(n/cols),count=Math.min(cols,ids.length-row*cols),bw=width/count;
        const item=assets[i],img=await fabricImage(item.url);
        img.scale(.975*Math.min(bw/img.width,bh/img.height));
        img.set({name:'Original · '+item.kind,left:l+(n%cols+.5)*bw,top:t+(row+.5)*bh,originX:'center',originY:'center'});
        if(k===2)rect('Marco de fachada',[img.left-img.getScaledWidth()/2,img.top-img.getScaledHeight()/2,img.getScaledWidth(),img.getScaledHeight()],'transparent',s.edge);
        list.push(img);
      }
    }
    for(const [k,ids] of [[3,groups.contacto],[4,groups.horario]]){
      if(!ids.length)continue;
      const [l,t,width,height]=bands[k],light=k===3?s.name==='Nieve y satén':s.font==='Pacifico';
      rect(k===3?'Directorio':'Horarios',bands[k],light?'#fff5e4':'#830716',s.edge,w*.012);
      const starts=ids.map((i,j)=>/^(matriz|sucursal)\b/i.test(lines[i].trim())?j:-1).filter(j=>j>=0);
      const split=k===3&&starts.length===2&&starts[0]===0?starts[1]:0;
      const cols=k===4?Math.min(3,ids.length):split?2:1;
      const rows=Math.ceil(ids.length/cols);
      ids.forEach((i,j)=>{
        const col=split?Number(j>=split):j%cols,row=split?j-col*split:Math.floor(j/cols);
        const count=split?(col?ids.length-split:split):rows;
        const highlight=/matriz|sucursal/i.test(lines[i]);
        label(i,[l+col*width/cols,t+row*height/count,width/cols,height/count],light?s.ink:highlight?s.accent:'#ffffff',k===3?'Contacto':'Horario');
      });
    }
    return list;
  }
  return {init,select,lettering,guide,finishGuide,layout,layers};
})();
