import assert from 'node:assert/strict'
import {submitInquiry,ADMIN_EMAIL} from '../src/lib/inquiries.ts'
const data={name:"Test",email:"person@example.com",phone:'000',message:'local',quantity:'-',category:'contact',customization:'-'}
const id=crypto.randomUUID()
const ok=async()=>Response.json({saved:true,id})
const down=async()=>new Response('no',{status:503})
globalThis.location={pathname:"/contact/"};let post=ok,status=412;globalThis.fetch=async(url,opts)=>{if(url==="/api/inquiries")return post();const p=JSON.parse(opts.body).template_params;assert.equal(p.email,ADMIN_EMAIL);assert.equal(p.customer_email,data.email);return new Response("mock",{status})}
assert.deepEqual(await submitInquiry(data,id),{reference:id.slice(0,8).toUpperCase(),notification:false,status:412})
assert.equal((await submitInquiry(data,id,true)).notification,false)
post=down
await assert.rejects(submitInquiry(data,id))
status=200
assert.equal((await submitInquiry(data,id)).notification,true)
post=ok
assert.equal((await submitInquiry(data,id)).notification,true)
console.log('Mocked EmailJS 412, double failure, email-only fallback and dual success passed')
