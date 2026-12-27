import assert from 'node:assert/strict'
import {submitInquiry,ADMIN_EMAIL} from '../src/lib/inquiries.ts'
const data={name:"Test",email:"person@example.com",phone:'000',message:'local',quantity:'-',category:'contact',customization:'-'}
const id=crypto.randomUUID()
const ok=async()=>Response.json({saved:true,id})
const down=async()=>new Response('no',{status:503})
globalThis.location={pathname:'/contact/'}
let post=ok,status=412
const sends=[]
globalThis.fetch=async(url,opts)=>{
  if(url==='/api/inquiries')return post()
  sends.push(JSON.parse(opts.body))
  return new Response('mock',{status})
}
assert.deepEqual(await submitInquiry(data,id),{reference:id.slice(0,8).toUpperCase(),notification:false,status:412})
assert.equal((await submitInquiry(data,id,true)).notification,false)
post=down
await assert.rejects(submitInquiry(data,id))
status=200
assert.equal((await submitInquiry(data,id)).notification,true)
post=ok
assert.equal((await submitInquiry(data,id)).notification,true)
const quote={...data,category:'Caps',quantity:'500',customization:'Embroidery'}
assert.equal((await submitInquiry(quote,id,true)).notification,true)
await new Promise(resolve=>setTimeout(resolve,1400))
assert.equal(sends.length,6)
for(const [i,request] of sends.entries()){
  assert.equal(request.service_id,'service_aw36x0r')
  assert.equal(request.template_id,'template_dyz19fg')
  const p=request.template_params
  const input=i===5?quote:data
  assert.equal(p.email,ADMIN_EMAIL)
  assert.equal(p.to_email,ADMIN_EMAIL)
  assert.equal(p.customer_email,input.email)
  assert.equal(p.reply_to,input.email)
  assert.equal(p.full_name,input.name)
  for(const key of ['phone','message','category','quantity','customization'])assert.equal(p[key],input[key])
  assert.equal(p.reference,[2,3].includes(i)?'':id.slice(0,8).toUpperCase())
}
console.log('Contact, quote, owner template fields, failure and fallback checks passed')
