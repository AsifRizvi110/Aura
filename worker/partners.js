const enrollmentHashes=[]
const dashboardOwners=(process.env.AURA_OWNERS||'owner1@example.test,owner2@example.test').toLowerCase().split(',').map(s=>s.trim())
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const bytes=s=>new TextEncoder().encode(s)
const fingerprint=async s=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s)))))
async function verifyCode(secret,code,step,last){
  const bits=[...secret].map(x=>alphabet.indexOf(x).toString(2).padStart(5,'0')).join('')
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(bits.match(/.{8}/g),x=>parseInt(x,2)),{name:'HMAC',hash:'SHA-1'},false,['sign'])
  for(const n of [step,step-1,step+1]){
    if(n<=last)continue
    const msg=new DataView(new ArrayBuffer(8))
    msg.setBigUint64(0,BigInt(n))
    const mac=new DataView(await crypto.subtle.sign('HMAC',key,msg))
    const value=(mac.getUint32(mac.getUint8(19)&15)&0x7fffffff)%1000000
    if(String(value).padStart(6,'0')===code)return n
  }
  return 0
}
function authenticatorQR(email,secret){
  const qr=new AuraQR(5,0)
  const name=email===dashboardOwners[0]?'Hashim':'Masoom'
  qr.addData(`otpauth://totp/Aura:${name}?secret=${secret}&issuer=Aura`)
  qr.make()
  const n=qr.getModuleCount()
  let path=''
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+=`M${x+4} ${y+4}h1v1h-1z`
  return `<svg role="img" aria-label="Private Authenticator QR code" style="display:block;margin:16px auto;width:270px;max-width:100%;height:auto" viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${path}" fill="black"/></svg>`
}
const enrollmentPrefix=email=>email===dashboardOwners[0]?'aura:v2:':'aura:'
function fillActivation(){
  const picker=document.getElementById('activation-file')
  const note=document.getElementById('file-status')
  const form=picker.form
  picker.onchange=async()=>{
    const file=picker.files[0]
    form.elements.email.value=''
    form.elements.invite.value=''
    note.textContent='Apni original Aura setup .txt file select karein.'
    if(!file||file.size>8192)return
    const contents=await file.text()
    if(file!==picker.files[0])return
    const email=contents.match(/^Email\s+([^\s@]+@[^\s@]+)\s*$/mi)
    const code=contents.match(/^Private activation code\s+([a-zA-Z0-9_-]{32})\s*$/mi)
    if(!email||!code)return
    form.elements.email.value=email[1]
    form.elements.invite.value=code[1]
    note.textContent='Email aur code bhar gaye hain. Ab Continue dabayein.'
  }
}
async function partnerGate(req,db,url,identity){
  const isPartner=url.pathname.startsWith('/partner'),p=url.searchParams
  const page=(title,body)=>html(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aura | Partner access</title><style>${adminStyle}main{max-width:490px;margin:8vh auto}code{display:block;color:#f7d580;letter-spacing:.08em;padding:14px;background:#080808}</style><main><a href="/">AURA GLOBAL INDUSTRIES</a><h1>${title}</h1>${body}<p><a href="/">Home</a></p></main></html>`)
  const now=Date.now(),post=req.method==='POST'
  if(post&&(!validFormPost(req,url)))return json({error:'Invalid origin'},403)
  if(!post&&req.method!=='GET')return json({error:'Method not allowed'},405)
  const redirect=(path,cookie='',age=0)=>new Response(null,{status:303,headers:{...headers,location:path,'set-cookie':`__Host-aura-lock=${cookie}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`}})

  const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-aura-lock=([^;]+)/)?.[1]
  if(!isPartner||p.has('history')||p.has('lock')){
    const r=token&&await db.prepare('SELECT * FROM partner_locks WHERE ticket=? AND expires>?').bind(await fingerprint(token),now).first()
    if(!r||!dashboardOwners.includes(r.email)||!r.uid.startsWith(enrollmentPrefix(r.email)))return new Response('Dashboard locked. Double-click the home page logo to sign in.',{status:403,headers})
    const {uid,email}=r
    identity.email=email
    if(!isPartner)return null
    if(post&&p.has('lock')){
      await db.prepare('UPDATE partner_locks SET ticket=NULL,expires=0 WHERE uid=?').bind(uid).run()
      return redirect('/')
    }
    const records=await db.prepare('SELECT * FROM partner_events WHERE email=? ORDER BY occurred DESC LIMIT 30').bind(email).all()
    return page('Your login history','<a href="/admin/">Dashboard</a>'+records.results.map(x=>`<p>${stamp(x.occurred)} · ${escape(x.event)}</p>`).join(''))
  }
  const setup=p.has('setup'),reset=p.has('reset')
  const fail=()=>page('Access unavailable','<p>First login ke liye original setup file select karein. Agar pehle se account hai, home page par logo ko do baar dabayein.</p><a href="/partner/?setup">Choose setup file</a>')
  if(setup&&!post){
    const script='('+fillActivation.toString()+')()'
    const res=page('Activate account',`<form method="post" action="/partner/?setup" autocomplete="off">
      <label>Apni Aura setup file chunein (.txt)<input id="activation-file" type="file" accept=".txt,text/plain"></label>
      <p id="file-status" role="status">File aapke device par hi parhi jayegi. Ya email aur activation code khud likhein.</p>
      <label>Email<input type="email" required name="email" spellcheck="false"></label>
      <label>Private activation code<input type="password" required name="invite" autocomplete="off"></label>
      <button>Continue</button></form><script>${script}</script>`)
    res.headers.set('content-security-policy',res.headers.get('content-security-policy')+"; script-src 'sha256-"+await fingerprint(script)+"'")
    return res
  }
  if(!post)return page(setup?'Activate account':'Reset password',`<form method="post" action="/partner/?${setup?'setup':'reset'}">
    <label>Email<input type="email" required name="email"></label>
    ${setup?'<label>Private activation code<input type="password" required name="invite" autocomplete="off"></label>':'<label>Private recovery code<input required name="recovery" type="password" autocomplete="off"></label><label>New password (minimum 15 characters)<input type="password" required name="password" autocomplete="new-password"></label><label>Confirm password<input type="password" required name="confirm" autocomplete="new-password"></label><label>Authenticator code<input required name="code" inputmode="numeric"></label>'}
    <button>Continue</button></form>`)
  if(Number(req.headers.get('content-length'))>8192)return json({error:'Too long'},413)
  const data=new URLSearchParams(await req.text()),pw=data.get('password')||''
  const email=data.get('email')?.trim().toLowerCase()
  if(!dashboardOwners.includes(email))return fail()
  const get=()=>db.prepare('SELECT * FROM partner_locks WHERE email=?').bind(email).first()
  let r=await get()
  if(setup){
    const invite=data.get('invite')?.trim()||''
    const digest=await fingerprint(invite)
    // Only the standalone Node adapter supplies a local invite store.
    if(db.checkInvite){
      if(!db.checkInvite(email,digest,now))return fail()
    }else if(digest!==enrollmentHashes[dashboardOwners.indexOf(email)])return fail()
    if(r?.password_hash)return page('Account already active','Home page par logo ko do baar dabayein aur Sign in karein.')
    if(!db.checkInvite&&now>=Date.parse('2026-12-30T00:00:00+05:00'))return page('Activation expired','Request a new setup file.')
    if(r&&!r.password_hash&&!r.uid.startsWith(enrollmentPrefix(email))){
      await db.prepare('DELETE FROM partner_locks WHERE email=? AND uid=? AND password_hash IS NULL').bind(email,r.uid).run()
      r=await get()
    }
    if(!r){
      const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>alphabet[x&31]).join('')
      await db.prepare('INSERT OR IGNORE INTO partner_locks(email,uid,secret) VALUES(?,?,?)').bind(email,enrollmentPrefix(email)+crypto.randomUUID(),secret).run()
      r=await get()
    }
    if(r.password_hash)return fail()
    if(!data.has('password'))return page('Set up admin access',`<form method="post" action="/partner/?setup">${escape(email)}
    <input type="hidden" name="invite" value="${escape(invite)}">
    <input type="hidden" name="email" value="${email}">
    <h2>1. Scan with your phone</h2>
    <p>Google Authenticator kholein. <strong>+</strong> dabayein, phir <strong>Scan a QR code</strong> chunein.</p>
    ${authenticatorQR(email,r.secret)}
    <p>QR code private hai. Screenshot share na karein.</p>
    <details><summary>Scan nahi ho raha?</summary><p>App mein Enter a setup key chunein. Naam Aura aur type Time based rakhein. Yeh key sirf phone ki app mein daalein.</p><code>${r.secret}</code></details>
    <h2>2. Set a password</h2>
    <label>New password (at least 15 characters)<input type="password" required name="password" minlength="15" autocomplete="new-password"></label>
    <label>Confirm password<input type="password" required name="confirm" autocomplete="new-password"></label>
    <h2>3. Enter 6 digits</h2>
    <label>Phone ki app mein Aura ke neeche jo 6 numbers hain woh likhein.<input name="code" required inputmode="numeric" placeholder="000000" maxlength="6" pattern="[0-9]{6}" title="Enter the six digits from your Authenticator app" autocomplete="one-time-code" style="text-align:center;letter-spacing:.35em;font-size:22px"></label>
    <button>Save and open dashboard</button></form>`)
  }
  if(!r||!r.uid.startsWith(enrollmentPrefix(email))||setup!==!r.password_hash)return fail()
  const uid=r.uid
  const log=event=>db.prepare('INSERT INTO partner_events VALUES(?,?,?)').bind(email,now,event).run()
  if(r.blocked_until>now&&r.attempts>=5)return page('Temporarily locked','Try again after '+stamp(r.blocked_until))
  if((setup||reset)&&(pw!==data.get('confirm')||[...pw].length<15||bytes(pw).length>72))return page('Check password','Go back and enter matching passwords of at least 15 characters and at most 72 bytes.')
  const reservation=await db.prepare('UPDATE partner_locks SET attempts=CASE WHEN blocked_until<=? THEN 1 ELSE attempts+1 END, blocked_until=CASE WHEN blocked_until<=? OR attempts=4 THEN ? ELSE blocked_until END WHERE uid=? AND (attempts<5 OR blocked_until<=?) AND last_step=?').bind(now,now,now+900000,uid,now,r.last_step).run()
  if(!reservation.meta.changes)return page('Try again later','Wait for a fresh code or the lock to expire.')
  const step=await verifyCode(r.secret,(data.get('code')||'').trim(),Math.floor(now/30000),r.last_step)
  const recoveryOK=!reset||(r.recovery_hash&&r.recovery_hash===await fingerprint((data.get('recovery')||'').trim()))
  if(!recoveryOK||!step||data.get('email')?.trim().toLowerCase()!==email||bytes(pw).length>72||(!setup&&!reset&&!bcrypt.compareSync(pw,r.password_hash))){
    await log('Failed attempt')
    if(setup)return page('Check the 6-digit code','<p>Phone ki date aur time Automatic rakhein. Naye QR se banay hue Aura account ka agla 6-digit code use karein.</p><form method="post" action="/partner/?setup"><input type="hidden" name="email" value="'+escape(email)+'"><input type="hidden" name="invite" value="'+escape(data.get("invite"))+'"><button>Back to QR code</button></form>')
    return page('Sign-in failed','Check your details and try again with a fresh code. <a href="/partner/?'+(setup?'setup':'reset')+'">'+(setup?'Retry setup':'Reset password')+'</a>')
  }
  const hash=setup||reset?bcrypt.hashSync(pw,11):r.password_hash
  const recovery=reset||!r.recovery_hash?crypto.randomUUID():''
  const recoveryHash=recovery?await fingerprint(recovery):r.recovery_hash
  const value=crypto.randomUUID()+crypto.randomUUID()
  const result=await db.prepare('UPDATE partner_locks SET recovery_hash=?,password_hash=?,last_step=?,ticket=?,expires=?,attempts=0,blocked_until=0 WHERE uid=? AND last_step=?').bind(recoveryHash,hash,step,await fingerprint(value),now+1800000,uid,r.last_step).run()
  if(!result.meta.changes)return page('Code expired','Try again with a fresh code.')
  await log(setup?'Access activated':reset?'Password reset':'Signed in')
  const success=redirect('/admin/',value,1800)
  if(!recovery)return success
  const saved=page('Save your recovery code',`<article>Yeh code sirf ek baar dikhega. Isay apne password manager mein save karein. Password bhoolne par is code aur Authenticator app ki zaroorat hogi.<code style="margin:16px 0;user-select:all">${recovery}</code><a href="/admin/">Open dashboard →</a></article>`)
  saved.headers.set('set-cookie',success.headers.get('set-cookie'))
  return saved
}
