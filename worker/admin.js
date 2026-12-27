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
async function dashboard(req,env,url,identity){
  const db=env.DB,p=url.searchParams,id=p.get('id')
  const view=body=>{
    const response=html(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aura | Private dashboard</title><link rel="manifest" href="/admin/manifest.webmanifest"><link rel="apple-touch-icon" href="/admin/aura.png"><script defer src="/admin/alerts.js"></script><style>${adminStyle}</style>
  <header><a href="/">AURA GLOBAL INDUSTRIES</a><nav><a href="/admin/">Dashboard</a><a href="/inbox/">Inbox</a><a href="/partner/?history">Login history</a><form style="padding:0" method="post" action="/partner/?lock"><button>Lock dashboard</button></form></nav></header><main>${body}</main></html>`)
    response.headers.set('content-security-policy',response.headers.get('content-security-policy')+"; script-src 'self'; worker-src 'self'; connect-src 'self'; manifest-src 'self'; img-src 'self'")
    return response
  }
  if(req.method==='POST'){
    if(!id||!validFormPost(req,url))return json({error:'Invalid request'},403)
    const form=new URLSearchParams(await req.text())
    const [status,notes,product,units,deadline,tracking,revision]=['status','notes','product','units','deadline','tracking','revision'].map(k=>(form.get(k)||'').trim())
    if(!stages.includes(status)||! /^\d+$/.test(revision)||notes.length>5000||product.length>200||tracking.length>200||
       (deadline&&!/^\d{4}-\d{2}-\d{2}$/.test(deadline))||(units&&!/^[1-9]\d{0,8}$/.test(units))||
       (stages.slice(4,8).includes(status)&&(!units||!product)))return json({error:'Check fields. Active orders need a product and positive quantity. Go back to edit.'},422)
    const result=await db.prepare('UPDATE inquiries SET status=?, notes=?, order_product=?, units=?, deadline=?, tracking=?, updated_at=?, revision=revision+1 WHERE id=? AND revision=?')
      .bind(status,notes,product,units?Number(units):null,deadline,tracking,Date.now(),id,Number(revision)).run()
    if(!result.meta.changes)return json({error:'Record changed. Reload before editing.'},409)
    return Response.redirect(url.origin+'/admin/?id='+encodeURIComponent(id)+'&saved=1',303)
  }
  if(req.method!=='GET')return json({error:'Method not allowed'},405)
  if(id){
    const r=await db.prepare('SELECT * FROM inquiries WHERE id=?').bind(id).first()
    if(!r)return json({error:'Not found'},404)
    const field=(title,key,val,type='text')=>`<label>${title}<input type="${type}" name="${key}" maxlength="200" ${type==='number'?'min="1" max="999999999"':''} value="${escape(val??'')}"></label>`
    return view(`<a href="/admin/">← All inquiries</a><h1 dir="auto">${escape(r.name)}</h1>
    <div class="split"><article><small>#${escape(id.slice(0,8))} · ${stamp(r.created_at)}</small>
    <h2>${escape(r.category)}</h2>${escape([r.quantity,r.customization].filter(x=>x!=='-').join(' · '))}
    <p dir="auto">${escape(r.message)}</p><hr>${escape(r.phone)}<br><a href="mailto:${encodeURIComponent(r.email)}">${escape(r.email)}</a>
    <hr><small>WhatsApp alerts</small><p>${escape(r.alerts||'No send recorded')}</p></article>
    <form method="post" action="?id=${encodeURIComponent(id)}"><h2>Manage order</h2>${p.has('saved')?'<strong>Changes saved</strong>':''}
    <input type="hidden" name="revision" value="${r.revision}"><label>Status<select name="status">${stages.map(s=>option(s,r.status)).join('')}</select></label>
    <small>To confirm an order, select Confirmed and enter product and units.</small>
    ${field('Product','product',r.order_product)}<div class="pair">${field('Units','units',r.units,'number')}${field('Due date','deadline',r.deadline,'date')}</div>
    ${field('Tracking reference','tracking',r.tracking)}<label>Private notes<textarea rows="4" maxlength="5000" name="notes">${escape(r.notes)}</textarea></label>
    <button>Save changes</button></form></div>`)
  }
  const counts=(await db.prepare('SELECT status,count(*) AS n FROM inquiries GROUP BY status').all()).results
  const total=keys=>counts.reduce((n,r)=>n+(keys.includes(r.status)?r.n:0),0)
  const q=(p.get('q')||'').slice(0,100),status=p.get('status'),page=Math.min(100000,Math.max(1,parseInt(p.get('page'))||1))
  const active=stages.slice(4,7)
  const filter=status==='orders'?active:stages.includes(status)?[status]:stages
  const rows=(await db.prepare(`SELECT * FROM inquiries WHERE status IN (${filter.map(()=>'?').join(',')}) AND instr(lower(name||' '||email||' '||phone||' '||id||' '||order_product),lower(?))>0 ORDER BY created_at DESC,id DESC LIMIT 21 OFFSET ?`).bind(...filter,q,(page-1)*20).all()).results
  const link=n=>'?'+escape(new URLSearchParams({status:status||'',q,page:n}).toString())
  return view(`<small>DASHBOARD OWNER · ${escape(identity.email)}</small><h1>Inquiries & orders</h1>
  <section>${[['All inquiries','',stages],['New','new',['new']],['Active orders','orders',active],['Delivered','delivered',['delivered']]].map(([title,value,keys])=>`<a href="?status=${value}">${title}<b>${total(keys)}</b></a>`).join('')}</section>
  ${alertPanel(env)}
  <form class="filters"><input name="q" aria-label="Search" placeholder="Search customer, reference or product" value="${escape(q)}"><select name="status" aria-label="Filter by status"><option value="">All statuses</option>${['orders',...stages].map(s=>option(s,status)).join('')}</select><button>Filter</button></form>
  ${rows.slice(0,20).map(r=>`<a class="row" href="?id=${encodeURIComponent(r.id)}"><div><small>${stamp(r.created_at)} · #${escape(r.id.slice(0,8))}</small><h2 dir="auto">${escape(r.name)}</h2>${escape(r.order_product||r.category)}</div><strong>${escape(r.status)} →</strong></a>`).join('')||'<p>No matching inquiries.</p>'}
  <nav>${page>1?`<a href="${link(page-1)}">← Previous</a>`:''}${rows.length>20?`<a href="${link(page+1)}">Next →</a>`:''}</nav>
  <details><summary>WhatsApp alerts · ${ready(env)?'Configured':'Off — setup required'}</summary><p>+${destinations.join('  ·  +')}</p>
  Use a separate Meta Cloud API sender. Set WHATSAPP_PHONE_ID, WHATSAPP_TOKEN and WHATSAPP_TEMPLATE in server settings. WHATSAPP_LANGUAGE defaults to en_US. Use an approved template with one reference field.<p>New Aura website inquiry #{{1}}. Open your private dashboard to review it.</p>Only new submissions trigger alerts. Check each inquiry for API acceptance.</details>`)
}
