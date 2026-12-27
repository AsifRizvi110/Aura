process.env.WHATSAPP_TO='12025550101,12025550102';delete process.env.AURA_OWNERS
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const invitations=[crypto.randomUUID(),crypto.randomUUID()]
const hashes=invitations.map(v=>createHash('sha256').update(v).digest('base64'))
const codeUnderTest=fs.readFileSync('dist/server/index.js','utf8').replace(/^const enrollmentHashes=.*$/m,'const enrollmentHashes='+JSON.stringify(hashes))
const worker=(await import('data:text/javascript;base64,'+Buffer.from(codeUnderTest).toString('base64'))).default
const db=new DatabaseSync(':memory:')
for(const file of fs.readdirSync('dist/.openai/drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('dist/.openai/drizzle/'+file,'utf8'))
const DB={prepare(sql){const stmt=db.prepare(sql)
 return {all(){return {results:stmt.all()}},bind(...params){return {
  run(){return {success:true,meta:stmt.run(...params)}},
  all(){return {results:stmt.all(...params)}},
  first(){return stmt.get(...params)}
 }}}}}
const base='https://example.org'
const get=(path,headers={})=>worker.fetch(new Request(base+path,{headers}),{DB})
const send=(body,origin=base)=>worker.fetch(new Request(base+'/api/inquiries',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)}),{DB})
const sample={id:crypto.randomUUID(),name:'Buyer <script>',email:'buyer@example.org',phone:'5550100',category:'General Contact Inquiry',customization:'-',quantity:'-',message:'Test only <script>alert(0)</script>'}
assert.equal((await send({})).status,422)
assert.equal((await send(sample,'https://elsewhere.invalid')).status,403)
const shop='https://auraglobalindustries.com'
const preflight=(origin,path='/api/inquiries')=>worker.fetch(new Request(base+path,{method:'OPTIONS',headers:{origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}}),{DB})
for(const host of [shop,'https://www.auraglobalindustries.com']){
 const opt=await preflight(host)
 assert.equal(opt.status,204)
 assert.equal(opt.headers.get('access-control-allow-origin'),host)
 assert.equal(opt.headers.get('access-control-allow-credentials'),null)
}
assert.equal((await preflight(shop+'.invalid')).status,403)
assert.equal((await preflight(shop,'/inbox/')).headers.get('access-control-allow-origin'),null)
const posted=await worker.fetch(new Request(base+'/api/inquiries',{method:'POST',headers:{origin:shop,'sec-fetch-site':'cross-site','content-type':'application/json'},body:JSON.stringify(sample)}),{DB})
assert.equal(posted.status,201)
assert.equal(posted.headers.get('access-control-allow-origin'),shop)
assert.equal((await posted.json()).id,sample.id)
assert.equal((await send(sample)).status,200)
assert.equal((await send({...sample,message:'changed'})).status,409)
assert.equal((await send({...sample,id:crypto.randomUUID(),category:'Custom leather project',quantity:'100 pcs'},shop)).status,201)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiries').get().n,2)
assert.equal((await get('/inbox/')).status,403)
assert.equal((await get('/inbox/',{'oai-authenticated-user-email':'visitor@example.org','oai-authenticated-user-id':'visitor'})).status,403)
const auth={'oai-authenticated-user-id':'first','oai-authenticated-user-email':'owner1@example.test'}
const second={'oai-authenticated-user-id':'second','oai-authenticated-user-email':'owner2@example.test'}
const real=Date.parse('2026-12-26T08:00:00Z')
let now=real
Date.now=()=>now
const pw=crypto.randomUUID()
const recoveryCodes=new Map()
async function unlock(h,action='setup',wrong=false,recovery=recoveryCodes.get(h)||''){
 const email=h['oai-authenticated-user-email']
 const invite=invitations[h===auth?0:1]
 const setup=await (await worker.fetch(new Request(base+'/partner/?setup',{method:'POST',headers:{origin:base},body:new URLSearchParams({email,invite})}),{DB})).text()
 const key=db.prepare('select secret from partner_locks where email=?').get(email.toLowerCase()).secret
 assert.equal(setup.includes(key),action==='setup')
 if(action==='setup'){
  assert.match(setup,/Private Authenticator QR code/)
  assert.match(setup,/maxlength="6"/)
  assert.notEqual(key,'A'.repeat(32))
 }
 const b=key.split('').map(c=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5,'0')).join('')
 const buffer=Buffer.alloc(8)
 buffer.writeBigUInt64BE(BigInt(Math.floor(now/30000)))
 const digest=(await import('node:crypto')).createHmac('sha1',Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)))).update(buffer).digest()
 const code=String((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).padStart(6,'0')
 return worker.fetch(new Request(base+'/partner/?'+action,{method:'POST',headers:{...h,origin:base},body:new URLSearchParams({email,invite,recovery,password:wrong?'wrong':pw,confirm:pw,code})}),{DB})
}
const company={'oai-authenticated-user-id':'company','oai-authenticated-user-email':'auraglobalindustries@gmail.com'}
db.prepare('INSERT INTO partner_locks(email,uid,secret) VALUES(?,?,?)').run('owner1@example.test','aura:legacy','A'.repeat(32))
for(const h of [auth,second]){
 const res=await unlock(h)
 assert.equal(res.status,200)
 const recovery=(await res.text()).match(/<code [^>]*>([0-9a-f-]{36})<\/code>/)[1]
 recoveryCodes.set(h,recovery)
 h.cookie=res.headers.get('set-cookie').split(';')[0]
 assert.match(await (await get('/admin/',h)).text(),/DASHBOARD OWNER/)
 assert.match(await (await get('/inbox/',h)).text(),/100 pcs/)
 assert.match(await (await unlock(h,'login')).text(),/Sign-in failed/)
}
assert.match(await (await get('/admin/',{...auth,cookie:'bogus'})).text(),/locked/)
{
 const ids=Array.from({length:20},()=>crypto.randomUUID())
 for(const id of ids)assert.equal((await send({...sample,id,name:'Trash demo <script>',message:'Disposable example'})).status,201)
 const selection=ids.map(id=>id+':0')
 const act=(action,items,confirm='',permanent='',h=auth,origin=base)=>{
   const body=new URLSearchParams({action,confirm,permanent})
   items.forEach(item=>body.append('item',item))
   return worker.fetch(new Request(base+'/admin/',{method:'POST',body,headers:{...h,origin}}),{DB})
 }
 const list=async(path,h=auth)=>(await get(path,h)).text()
 const row=id=>db.prepare('SELECT * FROM inquiries WHERE id=?').get(id)
 assert.match(await list('/admin/?id='+ids[0]),/Delete message/)
 assert.equal((await act('trash',selection,'trash','',{})).status,403)
 assert.equal((await act('trash',selection,'trash','',auth,'https://example.net')).status,403)
 assert.equal((await act('trash',['invalid'])).status,422)
 assert.match(await (await act('trash',[])).text(),/No messages selected/)
 const review=await (await act('trash',selection)).text()
 assert.match(review,/Move to Recycle Bin \(20\)/)
 assert(!review.includes('<script>'))
 assert.equal(row(ids[0]).deleted_at,null)
 assert.equal((await act('trash',selection,'trash')).status,303)
 assert(ids.every(id=>row(id).deleted_at))
 assert(!(await list('/inbox/')).includes('Disposable example'))
 assert(!(await list('/admin/?q=trash')).includes('Trash demo'))
 assert.match(await list('/admin/?bin=1&q=trash',second),/Trash demo/)
 assert.match(await list('/admin/?id='+ids[0]),/Restore/)
 assert.equal((await act('restore',[ids[0]+':1'],'','',second)).status,303)
 assert.match(await (await act('purge',ids.map(id=>id+':1'),'purge','yes')).text(),/Selection changed/)
 assert(ids.every(id=>row(id)))
 const rest=ids.slice(1).map(id=>id+':1')
 assert.match(await (await act('purge',rest)).text(),/cannot be restored/)
 assert.match(await (await act('purge',rest,'purge')).text(),/Confirmation required/)
 assert.equal((await act('purge',rest,'purge','yes')).status,303)
 assert(ids.slice(1).every(id=>!row(id)))
 assert.equal(row(ids[0]).message,'Disposable example')
 assert.match(await list('/inbox/'),/Disposable example/)
 assert.equal((await act('trash',[ids[0]+':2'],'trash')).status,303)
 assert.equal((await act('purge',[ids[0]+':3'],'purge','yes')).status,303)
 assert(!row(ids[0]))
 assert.equal(row(sample.id).message,sample.message)
 console.log('Recycle Bin tests passed: shared access, invalid requests, stale selection, restore, single and bulk deletion')
}
{
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 const env={DB,AURA_PUSH_JWK:JSON.stringify(await crypto.subtle.exportKey('jwk',pair.privateKey))}
 const endpoint='https://fcm.googleapis.com/fcm/send/mock'
 const settings=(h,action,url=endpoint,origin=base)=>worker.fetch(new Request(base+'/admin/push',{method:'POST',headers:{...h,origin},body:new URLSearchParams({action,endpoint:url})}),env)
 assert.equal((await settings({},'enable')).status,403)
 assert.equal((await settings(auth,'enable',endpoint,'https://invalid.example')).status,403)
 assert.equal((await settings(auth,'enable','https://example.org/invalid')).status,422)
 assert.equal((await settings(auth,'enable')).status,200)
 assert.equal((await settings(second,'enable',endpoint+'2')).status,200)
 assert.equal((await (await settings(second,'status')).json()).enabled,false)
 const dash=await worker.fetch(new Request(base+'/admin/',{headers:auth}),env)
 assert.match(await dash.text(),/Enable notifications/)
 assert.match(dash.headers.get('content-security-policy'),/worker-src 'self'/)
 for(const path of ['sw.js','alerts.js'])new Function(await (await get('/admin/'+path)).text())
 assert.match(await (await get('/admin/?alerts')).text(),/Dashboard locked/)
 const original=globalThis.fetch
 let calls=0
 globalThis.fetch=async(url,opts)=>{
   const [a,b,sig]=opts.headers.Authorization.slice(8).split(',')[0].split('.')
   if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pair.publicKey,Buffer.from(sig,'base64url'),new TextEncoder().encode(a+'.'+b)))throw Error('Invalid signature')
   assert.equal(JSON.parse(Buffer.from(b,'base64url')).aud,new URL(url).origin)
   assert.equal(opts.body.byteLength,0)
   calls++
   if(url===endpoint)throw Error('Network down')
   return new Response(null,{status:410})
 }
 const fresh={...sample,id:crypto.randomUUID()}
 const submit=()=>worker.fetch(new Request(base+'/api/inquiries',{method:'POST',headers:{origin:shop,'content-type':'application/json'},body:JSON.stringify(fresh)}),env)
 assert.equal((await submit()).status,201)
 assert.equal(db.prepare('SELECT message FROM inquiries WHERE id=?').get(fresh.id).message,fresh.message)
 assert.equal((await submit()).status,200)
 assert.equal(calls,2)
 assert.equal((await (await settings(second,'status',endpoint+'2')).json()).enabled,false)
 assert.equal((await (await settings(auth,'disable')).json()).enabled,false)
 assert.equal(db.prepare('SELECT COUNT(*) n FROM aura_push').get().n,0)
 globalThis.fetch=original
 console.log('Push checks passed for both owners, expired devices, duplicate submissions and storage during provider failure')
}
now+=30000
for(let i=0;i<4;i++)await unlock(second,'login',true)
assert.match(await (await unlock(second,'login')).text(),/Temporarily locked/)
const login=await unlock(auth,'login')
assert.equal(login.status,303)
auth.cookie=login.headers.get('set-cookie').split(';')[0]
const page=await get('/inbox/',auth)
assert.equal(page.status,200)
const html=await page.text()
assert(!html.includes('<script>'))
assert(html.includes('100 pcs')&&html.includes('General Contact Inquiry'))
for(const path of ['/','/contact/','/products/','/blog/','/leather/','/blog/leather-logo-sample/']){
 const result=await get(path)
 assert.equal(result.status,200,path)
 assert.match(await result.text(),/src="\/assets\/main-/)
}
console.log('Local SQL, contact, quote, validation, idempotency, owner access, output escaping and site routes passed')

const edit='/admin/?id='+sample.id
const save=(values,origin=base)=>worker.fetch(new Request(base+edit,{method:'POST',headers:{...auth,origin},body:new URLSearchParams({revision:'0',status:'confirmed',...values})}),{DB})
assert.equal((await get(edit)).status,403)
assert.equal((await get(edit,company)).status,403)
assert.equal((await save({},'https://other.example')).status,403)
assert.equal((await save({})).status,422)
assert.equal((await save({units:'500',product:'Caps',notes:'<script>'})).status,303)
assert.equal((await save({status:'closed'})).status,409)
assert(!(await (await get(edit,auth)).text()).includes('<script>'))
assert.match(await (await get('/admin/?status=orders&q=caps',auth)).text(),/Caps/)
const calls=[]
global.fetch=async(url,opts)=>{
 calls.push(JSON.parse(opts.body))
 return calls.length===1?Response.json({messages:[{id:'mock'}]}):new Response('',{status:400})
}
const alertSample={...sample,id:crypto.randomUUID()}
for(const code of [201,200]){
 const response=await worker.fetch(new Request(base+'/api/inquiries',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(alertSample)}),{DB,WHATSAPP_TOKEN:'mock',WHATSAPP_TEMPLATE:'mock',WHATSAPP_PHONE_ID:'123'})
 assert.equal(response.status,code)
}
assert.deepEqual(calls.map(c=>c.to),['12025550101','12025550102'])
assert(!JSON.stringify(calls).includes(sample.email))
assert.match(db.prepare('SELECT alerts from inquiries WHERE id=?').get(alertSample.id).alerts,/Accepted by Meta.*\n.*Failed/)
console.log('Admin access, edits, filters, simulated WhatsApp fanout, deduplication and partial failure passed')
now+=1900000
assert.match(await (await get('/admin/',auth)).text(),/locked/)
assert.match(await (await unlock(second,'reset',false,'wrong')).text(),/Sign-in failed/)
const recovered=await unlock(second,'reset')
assert.equal(recovered.status,200)
assert.match(await recovered.text(),/Save your recovery code/)
now+=30000
assert.match(await (await unlock(second,'reset')).text(),/Sign-in failed/)
console.log('Enrolment, both dashboard owners, replay, account isolation, lockout, expiry and reset passed')


assert.equal(db.prepare('select count(*) n from partner_locks').get().n,2)

const activate=(email,invite)=>worker.fetch(new Request(base+'/partner/?setup',{method:'POST',headers:{origin:base},body:new URLSearchParams({email,invite})}),{DB})
assert.match(await (await activate('owner1@example.test',invitations[0])).text(),/Account already active/)
assert.match(await (await activate('auraglobalindustries@gmail.com',invitations[0])).text(),/Access unavailable/)
assert.equal((await get('/admin/',{})).status,403)
const nav={'sec-fetch-site':'same-origin','sec-fetch-mode':'navigate',origin:'null'}
const formCheck=headers=>worker.fetch(new Request(base+'/partner/?setup',{method:'POST',headers,body:new URLSearchParams({email:'test@example.invalid'})}),{DB})
assert.equal((await get('/partner/?setup')).headers.get('referrer-policy'),'same-origin')
assert.equal((await formCheck(nav)).status,200)
for(const row of [{origin:'null'},{...nav,origin:'https://other.invalid'},{...nav,'sec-fetch-site':'cross-site'},{...nav,'sec-fetch-site':'same-site'},{...nav,'sec-fetch-mode':'cors'}])assert.equal((await formCheck(row)).status,403)
console.log('Form origin regression tests passed')
const response=await get('/partner/?setup')
const markup=await response.text()
const js=markup.match(/<script>(.*?)<\/script>/s)[1]
assert(response.headers.get('content-security-policy').includes(createHash('sha256').update(js).digest('base64')))
const elements={email:{},invite:{}}
const picker={form:{elements},files:[{size:300,text:async()=> 'Email\r\nowner@example.com\r\n\r\nPrivate activation code\r\n'+'A'.repeat(32)+'\r\n\r\nValid until tomorrow'}]}
new Function('document',js)({getElementById:id=>id==='activation-file'?picker:{}})
await picker.onchange()
assert.equal(elements.email.value,'owner@example.com')
assert.equal(elements.invite.value,'A'.repeat(32))
console.log('Setup file selection and script policy passed')
