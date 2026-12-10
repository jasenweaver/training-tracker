import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => (f.parentPath + "/" + f.name).replace(/^dist\//, ""));
const hash = createHash("sha256");
for (const f of files) hash.update(await readFile("dist/" + f));
await writeFile(
  "dist/sw.js",
  `const key='training-tracker-'+${JSON.stringify(hash.digest("hex").slice(0, 16))};const urls=${JSON.stringify(files)};self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(c=>c.addAll(urls))));self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('training-tracker-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;event.respondWith(caches.open(key).then(async c=>(await c.match(r.mode==='navigate'?'index.html':r,{ignoreVary:true}))||fetch(r)))})`,
);
