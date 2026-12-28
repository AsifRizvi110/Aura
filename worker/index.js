const headers = {'x-robots-tag':'noindex, nofollow','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'same-origin'}
function validFormPost(req,url){
  const h=req.headers, site=h.get('sec-fetch-site'), origin=h.get('origin')
  if(site && site!=='same-origin')return false
  if(h.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/x-www-form-urlencoded')return false
  if(origin===url.origin)return true
  // Older no-referrer pages submit a null Origin. Require browser confirmation.
  return origin==='null' && site==='same-origin' && h.get('sec-fetch-mode')==='navigate'
}
const json=(data,status=200)=>Response.json(data,{status,headers})
const escape = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const html=body=>new Response(body,{headers:{...headers,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",'x-robots-tag':'noindex, nofollow'}})

async function inbox(request,db,url){
  const page=Math.max(1,Math.min(100000,parseInt(url.searchParams.get('page'),10)||1))
  const {results}=await db.prepare('SELECT * FROM inquiries WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 26 OFFSET ?').bind((page-1)*25).all()
  const cards=results.slice(0,25).map(r=>{
    const id=r.id.slice(0,8).toUpperCase()
    const subject=encodeURIComponent('Aura Global Industries • '+id)
    return `<article><small>#${id} · ${new Date(r.created_at).toLocaleString('en-GB',{timeZone:'Asia/Karachi'})} PKT</small>
    <h2 dir="auto">${escape(r.name)}</h2><b>${escape(r.category)}</b>
    <p>${escape([r.quantity,r.customization].filter(s=>s&&s!=='-').join(' · '))}</p>
    <div dir="auto">${escape(r.message)}</div><footer><span>${escape(r.phone)}</span>
    <a href="mailto:${encodeURIComponent(r.email).replace('%40','@')}?subject=${subject}">Reply to ${escape(r.email)}</a><a href="/admin/?id=${encodeURIComponent(r.id)}">Manage message</a></footer></article>`
  }).join('')
  return html(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inquiries | Aura Global Industries</title>
  <style>*{box-sizing:border-box}body{margin:0 auto;max-width:840px;padding:48px 20px;background:#0b0b0b;color:#eee;font:16px/1.55 system-ui}a,b{color:#e3c068}header,footer,nav{display:flex;gap:15px;align-items:center;justify-content:space-between;flex-wrap:wrap}header{letter-spacing:.12em;font-size:13px}article{padding:22px;border:1px solid #39352a;border-radius:16px;background:#151515;margin:20px 0;overflow-wrap:anywhere}small,span,p{color:#bbb}h2,p{margin:6px 0}div{white-space:pre-wrap;margin:18px 0}footer{border-top:1px solid #333;padding-top:14px}h1{line-height:1.1}</style>
  <header><a href="/">AURA GLOBAL INDUSTRIES</a><a href="/admin/">Admin dashboard</a></header><h1>Customer inquiries</h1><nav><a href="/inbox/">Refresh inbox</a><a href="/admin/?bin=1">Recycle Bin</a><a href="/contact/">Contact form</a></nav>
  ${cards||'<article>No inquiries yet. New messages, sample requests and quotes will appear here.</article>'}
  <nav>${page>1?'<a href="?page='+(page-1)+'">Newer</a>':''}${results.length>25?'<a href="?page='+(page+1)+'">Older</a>':''}</nav></html>`)
}

// Only the public inquiry endpoint accepts requests from the storefront.
const storefronts=new Set(['https://auraglobalindustries.com','https://www.auraglobalindustries.com'])
async function submitFromStorefront(request,env,url,ctx){
  const origin=request.headers.get('origin')
  const external=storefronts.has(origin) && origin!==url.origin
  if(!external && ((origin && origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site'))
    return json({error:'Invalid origin'},403)
  const cors=external?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{}
  if(external && request.method==='OPTIONS'){
    if(request.headers.get('Access-Control-Request-Method')!=='POST')return json({error:'POST required'},405)
    return new Response(null,{status:204,headers:{...cors,'Access-Control-Allow-Methods':'POST',
      'Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'}})
  }
  const response=await receive(request,env.DB,env,ctx).catch(()=>json({error:'Inbox unavailable'},503))
  for(const [k,v] of Object.entries(cors))response.headers.set(k,v)
  return response
}
async function receive(request,db,env,ctx){
  if(request.method!=='POST')return json({error:'POST required'},405)
  if(!/^application\/json\b/i.test(request.headers.get('content-type')||''))return json({error:'JSON required'},415)
  if(Number(request.headers.get('content-length'))>65536)return json({error:'Request too long'},413)
  const body=await request.json().catch(()=>null)
  const fields={name:200,email:254,phone:60,category:300,customization:300,quantity:80,message:10000}
  if(!body || typeof body.id!=='string'||!(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i).test(body.id) ||
     Object.entries(fields).some(([k,max])=>typeof body[k]!=='string'||!body[k].trim()||body[k].length>max)||
     !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))return json({error:'Invalid inquiry'},422)
  const values=Object.keys(fields).map(k=>body[k].trim())
  const result=await db.prepare('INSERT INTO inquiries (id, created_at, name, email, phone, category, customization, quantity, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING').bind(body.id,Date.now(),...values).run()
  if(!result.success)throw new Error('Write failed')
  if(!result.meta.changes){
    const previous=await db.prepare('SELECT * FROM inquiries WHERE id=?').bind(body.id).first()
    if(!previous||Object.keys(fields).some((k,i)=>previous[k]!==values[i]))return json({error:'Conflict'},409)
  }
  if(result.meta.changes && env.AURA_PUSH_JWK){
    const work=pushOwners(env).catch(()=>{})
    if(ctx?.waitUntil)ctx.waitUntil(work)
    else await work
  }
  if(result.meta.changes && ready(env)){
    const task=notifyOwners(env,body.id).catch(()=>{})
    if(ctx?.waitUntil)ctx.waitUntil(task)
    else await task
  }
  return json({saved:true,id:body.id},result.meta.changes?201:200)
}

export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url)
  try{
    if(url.pathname==="/api/agi-register")return await registerRequest(request,env.DB)
    if(url.pathname.startsWith('/admin/invoices/'))return await billing(request,env,url,ctx)
    if(url.pathname==='/admin/push')return await pushSettings(request,env,url)
    if(request.method==='GET'&&url.pathname.startsWith('/admin/')){
      const asset=pushAssets(url.pathname)
      if(asset)return asset
    }
    if(url.pathname==='/api/inquiries')return await submitFromStorefront(request,env,url,ctx)
    if(/^\/(admin|inbox|partner)\/?$/.test(url.pathname)){
      const identity={}
      const gate=await partnerGate(request,env.DB,url,identity)
      if(gate && gate.status===403 && request.method==='GET' && url.pathname==='/admin/' && url.searchParams.has('alerts')){
        return html(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aura Inbox</title><style>${adminStyle}main{max-width:460px;margin:8vh auto}</style>
        <main><small>AURA GLOBAL INDUSTRIES</small><h1>Dashboard locked</h1><form action="/partner/" method="post">
        <label>Email<input type="email" name="email" autocomplete="username" required></label>
        <label>Admin password<input type="password" name="password" autocomplete="current-password" required></label>
        <label>Authenticator code<input name="code" inputmode="numeric" pattern="[0-9]{6}" required autocomplete="one-time-code"></label>
        <button>Sign in</button></form></main></html>`)
      }
      if(gate)return gate
      if(url.pathname.startsWith('/inbox'))return await inbox(request,env.DB,url)
      return await dashboard(request,env,url,identity)
    }
    if(!['GET','HEAD'].includes(request.method))return json({error:'Not found'},404)
    const file=url.pathname.replace(/\/index\.html$/,'/').replace(/\/?$/,'/')
    if(Object.hasOwn(pages,file)&&url.pathname!==file){
      url.pathname=file
      return Response.redirect(url.toString(),301)
    }
    if(Object.hasOwn(pages,file))return new Response(request.method==='HEAD'?null:pages[file],{headers:{'content-type':'text/html; charset=utf-8'}})
    if(url.pathname==='/404.html'||(!url.pathname.includes('.')&&!Object.hasOwn(pages,file)))return new Response(request.method==='HEAD'?null:missingPage,{status:404,headers:{'content-type':'text/html; charset=utf-8','x-robots-tag':'noindex'}})
    if(env.ASSETS)return env.ASSETS.fetch(request)
    return new Response('Not found',{status:404})
  }catch{return json({error:'Inbox unavailable'},503)}
 }
}
