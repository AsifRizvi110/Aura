const destinations=(process.env.WHATSAPP_TO||'').split(',').filter(n=>/^[0-9]{8,15}$/.test(n))
const ready=e=>!!(destinations.length && e.WHATSAPP_TOKEN && /^\d+$/.test(e.WHATSAPP_PHONE_ID) && e.WHATSAPP_TEMPLATE)
async function notifyOwners(env,id){
  const outcomes=await Promise.all(destinations.map(async to=>{
    let status='Failed'
    try{
      const res=await fetch('https://graph.facebook.com/v23.0/'+env.WHATSAPP_PHONE_ID+'/messages',{
        method:'POST',redirect:'error',headers:{Authorization:'Bearer '+env.WHATSAPP_TOKEN,'Content-Type':'application/json'},
        body:JSON.stringify({messaging_product:'whatsapp',to,type:'template',template:{
          name:env.WHATSAPP_TEMPLATE,language:{code:env.WHATSAPP_LANGUAGE||'en_US'},
          components:[{type:'body',parameters:[{type:'text',text:id.slice(0,8).toUpperCase()}]}]
        }})
      })
      if(res.ok && (await res.json()).messages?.[0]?.id)status='Accepted by Meta'
    }catch{status='Unconfirmed'}
    return '+'+to+' · '+status
  }))
  await env.DB.prepare('UPDATE inquiries SET alerts=? WHERE id=?').bind(outcomes.join('\n'),id).run()
}
const stages=['new','replied','quoted','closed','confirmed','production','shipped','delivered','cancelled']
const option=(s,v)=>`<option ${v===s?'selected':''} value="${s}">${s[0].toUpperCase()+s.slice(1)}</option>`
const stamp=t=>new Date(t).toLocaleString('en-GB',{timeZone:'Asia/Karachi'})+' PKT'
const pickInquiry=r=>escape(r.id+':'+r.revision)
const messageActions=bin=>bin?
  '<button name="action" value="restore">Restore</button><button class="danger" name="action" value="purge">Delete permanently</button>':
  '<button class="danger" name="action" value="trash">Delete selected</button>'

async function changeMessages(db,form,view,url){
  const action=form.get('action')
  if(!['trash','restore','purge'].includes(action))return json({error:'Unknown action'},400)
  const bin=action!=='trash'
  const back=bin?'/admin/?bin=1':'/admin/'
  const notice=(title,body)=>view(`<h1>${title}</h1><p>${body}</p><a href="${back}">← ${bin?'Recycle Bin':'All inquiries'}</a>`)
  const items=form.getAll('item')
  if(!items.length)return notice('No messages selected','Tick the boxes next to the messages you want to manage.')
  if(items.length>20||items.some(s=>!/^([a-f0-9-]{36}):[0-9]{1,12}$/i.test(s)))return json({error:'Invalid selection'},422)
  const params=items.flatMap(s=>{const [id,rev]=s.split(':');return [id,Number(rev)]})
  const where='deleted_at IS '+(bin?'NOT ':'')+'NULL AND (id,revision) IN (VALUES '+items.map(()=>'(?,?)').join(',')+')'
  const stale=()=>notice('Selection changed','A message was updated or moved. No changes were made. Check your selection again.')
  if(action!=='restore'&&form.get('confirm')!==action){
    const rows=(await db.prepare('SELECT id,revision,name,category,status,created_at FROM inquiries WHERE '+where).bind(...params).all()).results
    if(rows.length!==items.length)return stale()
    const title=bin?'Delete permanently':'Move to Recycle Bin'
    return view(`<small>REVIEW SELECTION · ${rows.length}</small><h1>${title}?</h1>
      <p>${bin?'This permanently deletes these messages, order details and notes for both partners. You cannot undo this.':'Both partners will see these messages in the Recycle Bin. You can restore them there.'}</p>
      <form class="review" action="/admin/" method="post">
      ${rows.map(r=>`<div><input type="hidden" name="item" value="${pickInquiry(r)}"><small>#${escape(r.id.slice(0,8))} · ${stamp(r.created_at)}</small><h2 dir="auto">${escape(r.name)}</h2>${escape(r.category)} · <strong>${escape(r.status)}</strong></div>`).join('')}
      <input type="hidden" name="action" value="${action}">
      ${bin?'<label class="ack"><input type="checkbox" name="permanent" value="yes" required>I understand these records cannot be restored.</label>':''}
      <div class="tools"><a href="${back}">Cancel</a><button class="danger" name="confirm" value="${action}">${title} (${items.length})</button></div>
      </form>`)
  }
  if(action==='purge'&&form.get('permanent')!=='yes')return notice('Confirmation required','Review the selected messages before deleting permanently.')
  // One guarded statement avoids a partial batch if another owner changed a row.
  const statement=action==='purge'?'DELETE FROM inquiries':'UPDATE inquiries SET revision=revision+1, deleted_at='+(bin?'NULL':'?')
  const args=action==='trash'?[Date.now()]:[]
  const result=await db.prepare(statement+' WHERE '+where+' AND (SELECT COUNT(*) FROM inquiries WHERE '+where+')=?')
    .bind(...args,...params,...params,items.length).run()
  if(result.meta.changes!==items.length)return stale()
  const target=new URL('/admin/',url.origin)
  if(action==='purge')target.searchParams.set('bin','1')
  target.searchParams.set('done',action)
  target.searchParams.set('n',String(items.length))
  return Response.redirect(target.href,303)
}

async function dashboard(req,env,url,identity){
  const db=env.DB,p=url.searchParams,id=p.get('id')
  const view=body=>{
    const response=html(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aura | Private dashboard</title><link rel="manifest" href="/admin/manifest.webmanifest"><link rel="apple-touch-icon" href="/admin/aura.png"><script defer src="/admin/alerts.js"></script><style>${adminStyle}</style>
  <header><a href="/">AURA GLOBAL INDUSTRIES</a><nav><a href="/admin/invoices/">Invoices</a><a href="/admin/">Dashboard</a><a href="/inbox/">Inbox</a><a href="/admin/?bin=1">Recycle Bin</a><a href="/partner/?history">Login history</a><form style="padding:0" method="post" action="/partner/?lock"><button>Lock dashboard</button></form></nav></header><main>${body}</main></html>`)
    response.headers.set('content-security-policy',response.headers.get('content-security-policy')+"; script-src 'self'; worker-src 'self'; connect-src 'self'; manifest-src 'self'; img-src 'self'")
    return response
  }
  if(req.method==='POST'){
    if(!validFormPost(req,url))return json({error:'Invalid request'},403)
    const form=new URLSearchParams(await req.text())
    if(!id)return changeMessages(db,form,view,url)
    const [status,notes,product,units,deadline,tracking,revision]=['status','notes','product','units','deadline','tracking','revision'].map(k=>(form.get(k)||'').trim())
    if(!stages.includes(status)||! /^\d+$/.test(revision)||notes.length>5000||product.length>200||tracking.length>200||
       (deadline&&!/^\d{4}-\d{2}-\d{2}$/.test(deadline))||(units&&!/^[1-9]\d{0,8}$/.test(units))||
       (stages.slice(4,8).includes(status)&&(!units||!product)))return json({error:'Check fields. Active orders need a product and positive quantity. Go back to edit.'},422)
    const result=await db.prepare('UPDATE inquiries SET status=?, notes=?, order_product=?, units=?, deadline=?, tracking=?, updated_at=?, revision=revision+1 WHERE deleted_at IS NULL AND id=? AND revision=?')
      .bind(status,notes,product,units?Number(units):null,deadline,tracking,Date.now(),id,Number(revision)).run()
    if(!result.meta.changes)return json({error:'Record changed. Reload before editing.'},409)
    return Response.redirect(url.origin+'/admin/?id='+encodeURIComponent(id)+'&saved=1',303)
  }
  if(req.method!=='GET')return json({error:'Method not allowed'},405)
  if(id){
    const r=await db.prepare('SELECT * FROM inquiries WHERE id=?').bind(id).first()
    if(!r)return json({error:'Not found'},404)
    if(r.deleted_at!=null)return view(`<a href="/admin/?bin=1">← Recycle Bin</a><h1 dir="auto">${escape(r.name)}</h1>
      <article><small>Deleted ${stamp(r.deleted_at)} · #${escape(id.slice(0,8))}</small>
      <h2>${escape(r.category)}</h2><strong>${escape(r.status)}</strong><p dir="auto">${escape(r.message)}</p></article>
      <form class="tools selection" method="post" action="/admin/"><input type="hidden" name="item" value="${pickInquiry(r)}">${messageActions(true)}</form>`)
    const field=(title,key,val,type='text')=>`<label>${title}<input type="${type}" name="${key}" maxlength="200" ${type==='number'?'min="1" max="999999999"':''} value="${escape(val??'')}"></label>`
    return view(`<a href="/admin/">← All inquiries</a><h1 dir="auto">${escape(r.name)}</h1>
    <div class="split"><article><small>#${escape(id.slice(0,8))} · ${stamp(r.created_at)}</small>
    <h2>${escape(r.category)}</h2>${escape([r.quantity,r.customization].filter(x=>x!=='-').join(' · '))}
    <p dir="auto">${escape(r.message)}</p><hr>${escape(r.phone)}<br><a href="mailto:${encodeURIComponent(r.email)}">${escape(r.email)}</a>
    <hr><a href="/admin/invoices/?from=${encodeURIComponent(r.id)}">Create invoice →</a><hr><small>WhatsApp alerts</small><p>${escape(r.alerts||'No send recorded')}</p>
    <form class="selection" action="/admin/" method="post"><input type="hidden" name="item" value="${pickInquiry(r)}"><button class="danger" name="action" value="trash">Delete message</button></form></article>
    <form method="post" action="?id=${encodeURIComponent(id)}"><h2>Manage order</h2>${p.has('saved')?'<strong>Changes saved</strong>':''}
    <input type="hidden" name="revision" value="${r.revision}"><label>Status<select name="status">${stages.map(s=>option(s,r.status)).join('')}</select></label>
    <small>To confirm an order, select Confirmed and enter product and units.</small>
    ${field('Product','product',r.order_product)}<div class="pair">${field('Units','units',r.units,'number')}${field('Due date','deadline',r.deadline,'date')}</div>
    ${field('Tracking reference','tracking',r.tracking)}<label>Private notes<textarea rows="4" maxlength="5000" name="notes">${escape(r.notes)}</textarea></label>
    <button>Save changes</button></form></div>`)
  }
  const bin=p.has('bin')
  const counts=(await db.prepare('SELECT status,count(*) AS n FROM inquiries WHERE deleted_at IS NULL GROUP BY status').all()).results
  const binCount=(await db.prepare('SELECT count(*) AS n FROM inquiries WHERE deleted_at IS NOT NULL').all()).results[0].n
  const total=keys=>counts.reduce((n,r)=>n+(keys.includes(r.status)?r.n:0),0)
  const q=(p.get('q')||'').slice(0,100),status=p.get('status'),page=Math.min(100000,Math.max(1,parseInt(p.get('page'))||1))
  const active=stages.slice(4,7)
  const filter=status==='orders'?active:stages.includes(status)?[status]:stages
  const rows=(await db.prepare(`SELECT * FROM inquiries WHERE deleted_at IS ${bin?'NOT ':''}NULL AND status IN (${filter.map(()=>'?').join(',')}) AND instr(lower(name||' '||email||' '||phone||' '||id||' '||order_product),lower(?))>0 ORDER BY ${bin?'deleted_at':'created_at'} DESC,id DESC LIMIT 21 OFFSET ?`).bind(...filter,q,(page-1)*20).all()).results
  const link=n=>'?'+escape(new URLSearchParams({...(bin?{bin:'1'}:{}),status:status||'',q,page:n}).toString())
  const done=new Map([['trash','Moved to Recycle Bin'],['restore','Restored'],['purge','Permanently deleted']]).get(p.get('done'))
  return view(`<small>DASHBOARD OWNER · ${escape(identity.email)}</small>
  <div class="tools"><h1>${bin?'Recycle Bin':'Inquiries & orders'}</h1>${bin?'<a href="/admin/">← All inquiries</a>':`<a href="?bin=1">Recycle Bin (${binCount})</a>`}</div>
  ${done?`<p role="status" class="result">${done} · ${escape(p.get('n')||'')}</p>`:''}
  ${bin?'<p>Restore messages with their order details or permanently delete them for both partners.</p>':`
  <section>${[['All inquiries','',stages],['New','new',['new']],['Active orders','orders',active],['Delivered','delivered',['delivered']]].map(([title,value,keys])=>`<a href="?status=${value}">${title}<b>${total(keys)}</b></a>`).join('')}</section>
  ${alertPanel(env)}`}
  <form class="filters">${bin?'<input type="hidden" name="bin" value="1">':''}<input name="q" aria-label="Search" placeholder="Search customer, reference or product" value="${escape(q)}"><select name="status" aria-label="Filter by status"><option value="">All statuses</option>${['orders',...stages].map(s=>option(s,status)).join('')}</select><button>Filter</button></form>
  ${rows.length?`<form class="selection" action="/admin/" method="post">
    <div class="tools"><small>Select one or more messages on this page</small>${messageActions(bin)}</div>
    ${rows.slice(0,20).map(r=>`<div class="pick"><label><input type="checkbox" name="item" aria-label="Select ${escape(r.name)} #${escape(r.id.slice(0,8))}" value="${pickInquiry(r)}"></label>
    <a class="row" href="?id=${encodeURIComponent(r.id)}"><div><small>${bin?'Deleted ':''}${stamp(bin?r.deleted_at:r.created_at)} · #${escape(r.id.slice(0,8))}</small><h2 dir="auto">${escape(r.name)}</h2>${escape(r.order_product||r.category)}</div><strong>${escape(r.status)} →</strong></a></div>`).join('')}
  </form>`:`<p>${bin&&!binCount?'Recycle Bin is empty.':'No matching inquiries.'}</p>`}
  <nav>${page>1?`<a href="${link(page-1)}">← Previous</a>`:''}${rows.length>20?`<a href="${link(page+1)}">Next →</a>`:''}</nav>
  <details><summary>WhatsApp alerts · ${ready(env)?'Configured':'Off — setup required'}</summary><p>+${destinations.join('  ·  +')}</p>
  Use a separate Meta Cloud API sender. Set WHATSAPP_PHONE_ID, WHATSAPP_TOKEN and WHATSAPP_TEMPLATE in server settings. WHATSAPP_LANGUAGE defaults to en_US. Use an approved template with one reference field.<p>New Aura website inquiry #{{1}}. Open your private dashboard to review it.</p>Only new submissions trigger alerts. Check each inquiry for API acceptance.</details>`)
}
