import http from 'node:http';
import {Readable} from 'node:stream';
import {isIP} from 'node:net';
import worker from './dist/server/index.js';

const port=Number(process.env.PORT||3000);
const server=http.createServer(async(req,res)=>{
  try {
    const scheme=req.headers['x-forwarded-proto']==='https'?'https':'http';
    const url=new URL(req.url,`${scheme}://${req.headers.host||'localhost'}`);
    if(url.pathname==='/healthz' && ['GET','HEAD'].includes(req.method)){
      res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:'ok');return;
    }
    const headers=new Headers();
    for(const [key,value] of Object.entries(req.headers)){
      if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
    }
    // Railway's public HTTP edge supplies X-Real-IP. Never accept a caller's
    // CF-Connecting-IP header as the rate-limit identity on this Node adapter.
    const edgeIP=process.env.RAILWAY_ENVIRONMENT_ID?req.headers['x-real-ip']:null;
    headers.set('CF-Connecting-IP',typeof edgeIP==='string'&&isIP(edgeIP)?edgeIP:req.socket.remoteAddress||'unknown');
    const options={method:req.method,headers};
    if(!['GET','HEAD'].includes(req.method)){
      options.body=Readable.toWeb(req);options.duplex='half';
    }
    const response=await worker.fetch(new Request(url,options),process.env);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    if(response.body)Readable.fromWeb(response.body).pipe(res);
    else res.end();
  }catch{
    if(!res.headersSent)res.writeHead(500,{'Content-Type':'text/plain','Cache-Control':'no-store'});
    res.end('Unable to process this request. Please try again.');
  }
});
server.requestTimeout=30000;
server.headersTimeout=15000;
server.listen(port,'0.0.0.0',()=>console.log(`Trusted website listening on port ${port}`));
process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
