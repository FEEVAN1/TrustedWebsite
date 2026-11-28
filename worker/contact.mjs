const attempts = new Map();
const json = (status, message) => new Response(JSON.stringify({message}), {status, headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function contact(request, env, send = fetch) {
  if(request.method !== 'POST') return json(405,'Use POST to submit an enquiry.');
  const origin = request.headers.get('Origin');
  if(origin !== new URL(request.url).origin || request.headers.get('Sec-Fetch-Site') === 'cross-site') return json(403,'Please submit from our contact page.');
  if(!request.headers.get('Content-Type')?.startsWith('application/json')) return json(415,'Invalid submission format.');
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  for(const [key,value] of attempts) if(value.until < now) attempts.delete(key);
  const entry = attempts.get(ip) || {count:0,until:now+600000};
  if(entry.count >= 5 || (!attempts.has(ip) && attempts.size >= 4096)) return json(429,'Too many attempts. Please try again in ten minutes.');
  entry.count++; attempts.set(ip,entry);
  let data;
  try {
    const reader = request.body?.getReader();
    if(!reader) return json(400,'Please complete the form.');
    let size=0, chunks=[];
    while(true) {const {done,value}=await reader.read(); if(done) break; size+=value.byteLength; if(size>16384) {await reader.cancel();return json(413,'Please shorten your enquiry.');} chunks.push(value);}
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    data=JSON.parse(new TextDecoder().decode(bytes));
  } catch {return json(400,'Please check your enquiry and try again.');}
  if(!data || typeof data !== 'object' || Array.isArray(data)) return json(400,'Invalid enquiry.');
  const limits={name:100,email:200,company:150,interest:100,message:5000,website:200};
  for(const [key,max] of Object.entries(limits)) if(typeof data[key] !== 'string' || data[key].length>max) return json(400,'Please check the form fields.');
  if(data.website) return json(400,'Unable to submit this enquiry. Please email us directly.');
  for(const key of Object.keys(limits)) data[key]=data[key].trim();
  if(!data.name || !data.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || /[\r\n]/.test(data.name+data.email+data.interest)) return json(400,'Enter your name, a valid email address, and project details.');
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.requestId||'')) return json(400,'Please reload the page and try again.');
  if(!env.RESEND_API_KEY) return json(503,'Online sending is being configured. Please email hello@trusted.com.ng or download your brief.');
  const text=`Website enquiry\n\nName: ${data.name}\nEmail: ${data.email}\nCompany: ${data.company||'Not provided'}\nInterest: ${data.interest}\n\n${data.message}`;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(x=>x.toString(16).padStart(2,'0')).join('');
  try {
    const response=await send('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':`${data.requestId}-${digest}`},body:JSON.stringify({from:'Trusted Solutions Website <hello@trusted.com.ng>',to:['hello@trusted.com.ng'],reply_to:data.email,subject:`Website enquiry — ${data.interest||'General enquiry'}`,text}),signal:AbortSignal.timeout(15000)});
    const result=await response.json();
    if(!response.ok || typeof result.id !== 'string') return json(502,'Your enquiry could not be confirmed. Please retry or email hello@trusted.com.ng.');
    return json(200,'Thank you. Your enquiry has been accepted for sending to hello@trusted.com.ng.');
  } catch {return json(502,'Sending could not be confirmed. Please retry or email hello@trusted.com.ng.');}
}
