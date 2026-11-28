const fs=require('node:fs');
const path=require('node:path');
const assets={};
function collect(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name==='server')continue;const file=path.join(dir,entry.name);if(entry.isDirectory())collect(file);else assets['/'+path.relative('dist',file).replaceAll('\\','/')]=fs.readFileSync(file).toString('base64');}}
collect('dist');
const handler=fs.readFileSync('worker/contact.mjs','utf8').replace('export async function contact','async function contact');
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js',handler+`\nconst assets=${JSON.stringify(assets)};
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname==='/api/contact')return contact(request,env);
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 const file=url.pathname==='/'?'/index.html':url.pathname;
 if(!Object.hasOwn(assets,file))return new Response('Page not found',{status:404});
 const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',xml:'application/xml',txt:'text/plain; charset=utf-8'};
 const bytes=Uint8Array.from(atob(assets[file]),c=>c.charCodeAt(0));
 return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':types[file.split('.').pop()]||'application/octet-stream','Cache-Control':file.endsWith('.html')?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
}};\n`);
console.log('Built server and embedded static assets.');
