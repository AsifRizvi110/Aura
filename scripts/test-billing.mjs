delete process.env.AURA_OWNERS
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
const root='/admin/invoices/'
const ticket=crypto.randomUUID(),cookie='__Host-aura-lock='+ticket
db.prepare("insert into partner_locks(email,uid,secret,ticket,expires) values(?,?,?,?,?)").run('owner1@example.test','aura:v2:test','test',createHash('sha256').update(ticket).digest('base64'),Date.now()+100000)
assert.equal((await get(root)).status,403)
assert.equal((await get(root+'seal.webp')).status,403)
if(fs.existsSync('worker/private/seal.webp')){
const stampResponse=await get(root+'seal.webp',{cookie})
assert.equal(stampResponse.headers.get('content-type'),'image/webp')
assert.match(stampResponse.headers.get('cache-control'),/no-store/)
assert.deepEqual(Buffer.from(await stampResponse.arrayBuffer()),fs.readFileSync('worker/private/seal.webp'))
}else assert.equal((await get(root+'seal.webp',{cookie})).status,404)
assert.match(await (await get(root,{cookie})).text(),/Buyer PO/)
assert.match(await (await get('/admin/',{cookie})).text(),/Invoices/)
await send({...sample,category:'Snapback',quantity:'500 pcs'})
const post=(action,data={},origin=base,drive=null)=>worker.fetch(new Request(base+root+action,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({...data,pdf:'JVBERi0xLjQ='})}),{DB},{props:{CONNECTORS:drive}})
assert.equal((await post('records',{},'https://other.test')).status,403)
const {prefill}=await (await post('records',{from:sample.id})).json()
assert.equal(prefill.lines[0].qty,'500')
const record={...prefill,id:crypto.randomUUID(),biz:{name:'Aura Global Industries'},date:'2026-12-28',due:'2027-01-11',num:'AGI-0001',paid:2000,discount:100,tax:10,freight:250}
record.lines[0].rate=100
assert.equal((await (await post('save',{record},base,null)).json()).saved,true)
const {script}=await (await post('install')).json()
new Function(script)
const token=script.match(/const token = '([^']+)'/)[1],book=script.match(/const bookId = '([^']*)'/)[1]
const key=crypto.randomUUID()+crypto.randomUUID()
const bridge=(op,data={})=>worker.fetch(new Request(base+'/api/agi-register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,book,key,...data})}),{DB})
assert.equal((await bridge('pull')).status,403)
assert.equal((await bridge('pair',{token})).status,200)
assert.equal((await bridge('pair',{token})).status,403)
const {rows}=await (await bridge('pull')).json()
assert.equal(rows[0].pdf,'JVBERi0xLjQ='); rows[0].file='sample_file_id_1';assert.equal(rows[0].values[15],53140)
assert.equal(rows[0].values[23],record.id)
assert.equal((await post('save',{record:{...record,num:'AGI-0002',id:crypto.randomUUID()}})).status,409)
const old=(await (await post('records',{from:sample.id})).json()).prefill
assert.equal(old.id,record.id)
assert.equal((await post('save',{record:{...record,paid:53140},previous:old.updated})).status,200)
assert.equal((await post('save',{record,previous:old.updated})).status,409)
await bridge('confirm',{done:rows})
const updated=(await (await bridge('pull')).json()).rows
assert.equal(updated.length,1)
await bridge('confirm',{done:updated})
assert.equal((await (await bridge('pull')).json()).rows.length,0)
await post('disconnect')
assert.equal((await bridge('pull')).status,403)
console.log('Passed invoice isolation, pairing, shared edits, duplicate prevention, sync confirmation and disconnect')
