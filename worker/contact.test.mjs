import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contact} from './contact.mjs';
let counter=0;
const valid={name:'Test User',email:'visitor@example.com',company:'Example',interest:'General enquiry',message:'A project enquiry.',website:'',requestId:'99eb7c41-554e-4e41-a080-6e2c4dd239c7'};
const request=(data=valid,origin='https://trusted.com.ng')=>new Request('https://trusted.com.ng/api/contact',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':String(++counter)},body:JSON.stringify(data)});
test('missing configuration fails honestly without sending',async()=>{assert.equal((await contact(request(),{})).status,503)});
test('cross-origin, invalid fields, bots and oversized input are rejected',async()=>{
 for(const [req,status] of [[request(valid,'https://other.example'),403],[request({...valid,email:'bad\r\nmail'}),400],[request({...valid,website:'spam'}),400],[request({...valid,message:'x'.repeat(17000)}),413]])assert.equal((await contact(req,{RESEND_API_KEY:'test'})).status,status);
});
test('accepted provider response uses fixed recipient and visitor reply address',async()=>{
 const r=await contact(request(),{RESEND_API_KEY:'test'},async(url,options)=>{
  assert.equal(url,'https://api.resend.com/emails');const body=JSON.parse(options.body);assert.deepEqual(body.to,['hello@trusted.com.ng']);assert.equal(body.reply_to,valid.email);assert.ok(options.headers['Idempotency-Key']);return Response.json({id:'provider-id'});
 });assert.equal(r.status,200);
});
test('provider failures never produce success or expose internals',async()=>{
 const r=await contact(request(),{RESEND_API_KEY:'test'},async()=>Response.json({message:'private provider detail'},{status:401}));assert.equal(r.status,502);assert.ok(!(await r.text()).includes('private provider detail'));
 const timeout=await contact(request(),{RESEND_API_KEY:'test'},async()=>{throw Error('timeout')});assert.equal(timeout.status,502);
});
test('repeated attempts are limited',async()=>{
 const req=()=>new Request('https://trusted.com.ng/api/contact',{method:'POST',headers:{Origin:'https://trusted.com.ng','Content-Type':'application/json','CF-Connecting-IP':'rate-test'},body:JSON.stringify(valid)});
 for(let i=0;i<5;i++)assert.equal((await contact(req(),{})).status,503);
 assert.equal((await contact(req(),{})).status,429);
});
