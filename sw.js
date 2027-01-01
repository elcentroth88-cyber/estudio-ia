// Cambiar la versión al publicar una nueva colección de recursos.
const prefix='diseno-centro-offline-'+self.registration.scope+'-';
const cacheName=prefix+'96';
const urls=new Set([
  'index.html','cuantas.js','sesion.js','cola.js','recorte-ligero.js','recorte-worker.js','medidas.js','mis-estilos.js','letras.js','avanzadas.js','estilos-datos.js','acomodos.js','datos-partes.js','piezas.js','imprenta.js','vendor/harfbuzz/index.mjs','vendor/harfbuzz/harfbuzz.js','vendor/harfbuzz/harfbuzz.wasm','vendor/woff2/descomprimir.mjs','whatsapp.js','espacio.js','collage-fotos.js','franja.js','entender.js','opciones.js','pedido.js','ideas.js','chat-ideas.js','mejorar.js','porpartes.js','saldo.js','voz.js','respaldo.js','sincroniza.js','drive.js','fotos-drive.js','logo-fotos.js','fotomontaje.js','claves.js','bot.js','resultado.js','carpetas.js','noticias.js','lote-noticias.js','equipo.js','sencillo.js','flyers.png','estilos/pastorcito/taquero.jpg','estilos/pastorcito/negro-oro.jpg','estilos/pastorcito/bordado.jpg','estilos/pastorcito/cabana.jpg','estilos/pastorcito/belen.jpg','estilos/pastorcito/esmeralda.jpg','estilos/pastorcito/dulce.jpg','estilos/pastorcito/posada.jpg','estilos/pastorcito/vintage.jpg','estilos/pastorcito/talavera.jpg','estilos/pastorcito/nevada.jpg','estilos/pastorcito/ano-nuevo.jpg','estilos/pastorcito/mini.jpg','flyers.js','clientes/pastorcito.json','copy.js','movil.js','movil.css','manifest.json','icon-192.png','icon-512.png','icon-maskable.png','icon-apple.png',
  'desenfoque.js','opacidad.js','dedo.js','texto.js','extras.js','tabla.js','cajas.js','fotos-gratis.js','candado.js','vendor/qrcode/qrcode.js','revelado.js','gen-pro.js','frases.js','nombres.js','armar.js','revisar.js',
  'banco.js','semana.js','brandg.js','versiones.js','fuentes.js','fuentes.css','iconos-flyer.js','stickers.js','iman.js',
  'lazo.js','seleccion.js','titulos.js','tamano.js','fondo.js','area.js',
  'partes.js','mover.js','impacto.js','ui2.js','campana.js','estilos.js','direccion.js',
  'people-cut.js','upscaler.bundle.js'
].map(file=>new URL(file,self.registration.scope).href));
const home=new URL('index.html',self.registration.scope).href;
async function prepare(){
  const cache=await caches.open(cacheName);
  await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
}
self.addEventListener('install',event=>event.waitUntil(prepare().then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data!=='offline-check')return;
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const stored=new Set((await cache.keys()).map(r=>r.url));
    if(![...urls].every(url=>stored.has(url)))await prepare();
    event.ports[0].postMessage(true);
  })().catch(()=>event.ports[0].postMessage(false)));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  url.search='';url.hash='';
  const key=url.href===self.registration.scope?home:url.href;
  // Tipografías: se guardan al usarlas y sobreviven a los cambios de versión.
  if(key.startsWith(new URL('fuentes/',self.registration.scope).href)&&key.endsWith('.woff2')){
    event.respondWith((async()=>{
      const cache=await caches.open('mr-fuentes-1'),saved=await cache.match(key);
      if(saved)return saved;
      const response=await fetch(req);
      if(response.ok)await cache.put(key,response.clone()).catch(()=>{});
      return response;
    })());
    return;
  }
  if(!urls.has(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    const saved=await cache.match(key);
    if(saved)return saved;
    const response=await fetch(req);
    if(response.ok)await cache.put(key,response.clone()).catch(()=>{});
    return response;
  })());
});
