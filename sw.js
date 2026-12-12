// Offline cache. The page itself always comes from the network when online, so players get updates
// right away; the cached copy is only the fallback. Library URLs contain their version, so they are
// served from the cache. Bump CACHE when LIBS or the icons change.
const CACHE='xplosive-v1';
const SHELL=['./','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/favicon-32.png'];
const LIBS=[
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/shaders/CopyShader.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/ShaderPass.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/Pass.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/MaskPass.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/shaders/LuminosityHighPassShader.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/OutputPass.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/shaders/OutputShader.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js',
  'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);await c.addAll(SHELL);
  await Promise.allSettled(LIBS.map(u=>c.add(u))); // a CDN hiccup must not block installing
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('xplosive-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  if(LIBS.includes(r.url)){e.respondWith(libFirst(r));return;}
  if(new URL(r.url).origin===location.origin)e.respondWith(netFirst(e,r)); // everything else (multiplayer) is left alone
});
async function libFirst(r){
  const c=await caches.open(CACHE),hit=await c.match(r.url);if(hit)return hit;
  const res=await fetch(r);if(res.ok)await c.put(r.url,res.clone());return res;
}
async function netFirst(e,r){
  const c=await caches.open(CACHE),page=r.mode==='navigate',key=page?'./':r;
  try{const res=await fetch(r,{cache:'no-cache'});if(res.ok){const copy=res.clone();e.waitUntil(c.put(key,copy));}return res;}
  catch(err){const hit=await c.match(key);if(hit)return hit;throw err;}
}
