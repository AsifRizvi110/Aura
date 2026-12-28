async function billing(req,env,url,ctx){
 const root='/admin/invoices/'
 const gate=await partnerGate(new Request(url,{headers:req.headers}),env.DB,url,{})
 if(gate)return gate
 if(req.method==='GET'&&[root+'seal.webp',root+'cover.webp'].includes(url.pathname)){
   const picture=url.pathname===root+'seal.webp'?sealWebp:coverWebp
   if(!picture)return new Response(null,{status:404})
   return new Response(Uint8Array.from(atob(picture),ch=>ch.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin'}})
 }
 if(req.method==='GET'&&url.pathname===root){
   const res=html(billingHTML)
   res.headers.set('content-security-policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
   return res
 }
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return json({error:'Invalid request'},403)

 return api('/api/'+url.pathname.slice(root.length),env.DB,'shared',await req.json())
}
async function api(path,db,owner,data){
 const run=(sql,...a)=>db.prepare(sql).bind(owner,...a)
 if(path==='/api/install'){
  const ticket=crypto.randomUUID()+crypto.randomUUID()
  await db.prepare('UPDATE sheet_bridge SET invitation=?,expires=? WHERE id=1').bind(await fingerprint(ticket),Date.now()+1200000).run()
  return json({script:registerScript.replaceAll('INVOICE_COLUMNS',JSON.stringify(columns)).replace('ONE_TIME_TICKET',ticket)})
 }
 if(path==='/api/disconnect'){
  await db.prepare('UPDATE sheet_bridge SET invitation=NULL,credential=NULL,last_seen=NULL,problem=NULL WHERE id=?').bind(1).run()
  return json({ok:true})
 }
 if(path==='/api/records'){
  const items=(await run('SELECT body,synced,drive_file FROM invoice_data WHERE owner=? ORDER BY updated DESC LIMIT 1000').all()).results
  const reg=await db.prepare('SELECT credential IS NOT NULL AS paired,last_seen,problem FROM sheet_bridge WHERE id=?').bind(1).first()
  let prefill=null
  if(data.from){
   const old=await run("SELECT body FROM invoice_data WHERE owner=? AND json_extract(body,'$.inquiry')=? LIMIT 1",data.from).first()
   if(old)prefill=JSON.parse(old.body)
   else{
   const q=await db.prepare('SELECT name,email,phone,category,quantity,customization,order_product,units FROM inquiries WHERE id=? AND deleted_at IS NULL').bind(data.from).first()
   if(!q)return json({error:'Inquiry no longer available.'},404)
   const qty=q.units||String(q.quantity||'').replaceAll(',','').match(/^\s*(\d+)\s*(?:pcs|pieces|units)?\s*$/i)?.[1]||''
   prefill={client:q.name,email:q.email,phone:q.phone,inquiry:data.from,lines:[{name:(q.order_product||q.category||'').slice(0,120),qty,detail:q.customization==='-'?'':(q.customization||'').slice(0,300)}]}
   }
  }
  return json({reg:{...reg,folder:invoiceConfig.folder,gid:invoiceConfig.gid},prefill,items:items.map(x=>({...JSON.parse(x.body),synced:!!x.synced,driveFile:x.synced?x.drive_file:null})),file:registerFile})
 }
 if(!['/api/save','/api/sync'].includes(path))return json({error:'Unknown request'},404)
 if(path==='/api/save'){
  const r=data.record
  if(!r||!/^[-a-f0-9]{36}$/.test(r.id)||!r.num?.trim()||r.num.length>38||!r.client?.trim()||!Array.isArray(r.lines)||!r.lines.length||JSON.stringify(r).length>44500||!r.biz?.name||!r.lines.every(l=>typeof l.name==='string'&&l.name.trim()&&Number.isInteger(+l.qty)&&+l.qty>0&&Number(l.rate)>=0))return json({error:'Review your invoice details.'},422)
  const v=calc(r);if(!Number.isSafeInteger(v.total)||!(+r.freight>=0)||v.total<=0||v.total>999999999999||v.paid<0||v.due<0||v.discount<0||v.discount>v.sub||!r.date||r.due<r.date||!(+r.tax>=0&&+r.tax<=100))return json({error:'Invalid dates or amounts.'},422)
  const prev=await run('SELECT body,updated FROM invoice_data WHERE owner=? AND id=?',r.id).first()
  if((prev?.updated||'')!==(data.previous||''))return json({error:'Record changed. Reload the latest invoice before editing.'},409)
  if(prev&&(JSON.parse(prev.body).inquiry||'')!==(r.inquiry||''))return json({error:'Order reference changed. Reopen the invoice.'},409)
  if(r.inquiry&&!prev){
    const linked=await run("SELECT number FROM invoice_data WHERE owner=? AND json_extract(body,'$.inquiry')=?",r.inquiry).first()
    if(linked)return json({error:'Already invoiced as '+linked.number+'. Open it from Records.'},409)
  }
  if(typeof data.pdf!=='string'||data.pdf.length>1650000||!data.pdf.startsWith('JVBERi0')||!/^([A-Za-z0-9+/]+)={0,2}$/.test(data.pdf))return json({error:'PDF required. Reload the editor and save again.'},422)
  r.markedPaid=r.markedPaid===true&&v.due===0
  delete r.driveFile
  const stamp=new Date().toISOString()
  r.updated=stamp
  const result=await run('INSERT INTO invoice_data(owner,id,number,body,updated,pdf_data) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING',r.id,r.num,JSON.stringify(r),stamp,data.pdf).run()
  if(!result.meta.changes){
   if(!prev)return json({error:'This order or number is already saved. Open the invoice from Records.'},409)
   const update=await db.prepare('UPDATE OR IGNORE invoice_data SET number=?,body=?,updated=?,pdf_data=?,synced=0 WHERE owner=? AND id=? AND updated=?').bind(r.num,JSON.stringify(r),stamp,data.pdf,owner,r.id,prev.updated).run()
   if(!update.meta.changes)return json({error:'Number already used or changed invoice. Check Records.'},409)
  }
 }
 return json({saved:true})
}
const today=(n=0)=>{let d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const cents=v=>Math.round((Number(v)||0)*100)
function calc(r){
 let sub=r.lines.reduce((s,l)=>s+Math.round(cents(l.rate)*cents(l.qty)/100),0),discount=cents(r.discount),tax=Math.round((sub-discount)*cents(r.tax)/10000),total=sub-discount+tax+cents(r.freight),paid=cents(r.paid),due=total-paid
 return {sub,discount,tax,total,paid,due,status:due===0&&total>0?'Paid':r.due&&r.due<today()?'Overdue':paid?'Partial':'Unpaid'}
}
const columns=["Invoice","Issue date","Due date","Client","Email","Phone","Address","Products & specifications","Currency","Subtotal","Discount","Tax %","Tax amount","Total","Received","Balance","Status","Method","Notes","PO / Reference","Freight","Inquiry","Updated","Record ID","Invoice data"]
function values(r){let v=calc(r);return [r.num,r.date,r.due,r.client,r.email,r.phone,r.address,r.lines.map(l=>l.name+' × '+l.qty+' @ '+l.rate+(l.detail?' — '+l.detail:'')).join('\n'),r.currency,v.sub/100,v.discount/100,+r.tax,v.tax/100,v.total/100,v.paid/100,v.due/100,v.status,r.method,r.notes,r.po,cents(r.freight)/100,r.inquiry,r.updated,r.id,JSON.stringify({...r,synced:true})]}
const registerFile=invoiceConfig.book
async function registerRequest(req,db){
 const deny=()=>json({error:'Not authorized'},403)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return deny()
 const {key,token,op,book,done}=await req.json()
 if(book!==registerFile||typeof key!=='string'||!/^[-a-f\d]{72}$/i.test(key))return deny()
 const hash=await fingerprint(key)
 if(op==='pair'){
  if(typeof token!=='string'||token.length!==72)return deny()
  const paired=await db.prepare('UPDATE sheet_bridge SET credential=?,invitation=NULL,last_seen=NULL,problem=NULL WHERE id=1 AND invitation=? AND expires>?').bind(hash,await fingerprint(token),Date.now()).run()
  return paired.meta.changes?json({ok:true}):deny()
 }
 const verified=await db.prepare('SELECT id FROM sheet_bridge WHERE id=1 AND credential=?').bind(hash).first()
 if(!verified)return deny()
 if(op==='pull'){
  const pending=(await db.prepare('SELECT id,body,updated,pdf_data,drive_file FROM invoice_data WHERE owner=? AND synced=0 ORDER BY updated LIMIT 1').bind('shared').all()).results
  await db.prepare('UPDATE sheet_bridge SET last_seen=? WHERE credential=?').bind(Date.now(),hash).run()
  return json({columns,rows:pending.map(r=>({id:r.id,updated:r.updated,pdf:r.pdf_data,file:r.drive_file,values:values(JSON.parse(r.body))}))})
 }
 if(op==='confirm'&&Array.isArray(done)&&done.length<=10){
  for(const row of done){
   if(!/^[A-Za-z0-9_-]{12,150}$/.test(row.file||''))return deny()
   await db.prepare('UPDATE invoice_data SET drive_file=?, synced=CASE WHEN updated=? THEN 1 ELSE synced END,pdf_data=CASE WHEN updated=? THEN NULL ELSE pdf_data END WHERE owner=? AND id=?').bind(row.file,row.updated,row.updated,'shared',row.id).run()
  }
  await db.prepare('UPDATE sheet_bridge SET last_seen=?,problem=NULL WHERE credential=?').bind(Date.now(),hash).run()
  return json({ok:true})
 }
 if(op==='error'){
  await db.prepare('UPDATE sheet_bridge SET problem=? WHERE credential=?').bind('Check Apps Script executions and the register headings.',hash).run()
  return json({ok:true})
 }
 return deny()
}
