// Empty Web Push messages keep inquiry data and login credentials off push servers.
const push64 = data => btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const pushDecode = s => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))
function pushPublic(key){
  const {x,y}=JSON.parse(key)
  return push64([4,...pushDecode(x),...pushDecode(y)])
}
function allowedPush(endpoint){
  try {
    const u=new URL(endpoint)
    return endpoint.length<2048 && endpoint===u.href && !u.username && !u.password && !u.hash && !u.port &&
      u.protocol==='https:' && u.pathname.length>1 &&
      ['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname)
  } catch { return false }
}
async function deliverPush(env,endpoint){
  if(!allowedPush(endpoint))return false
  const enc=o=>push64(bytes(JSON.stringify(o)))
  const jwt=enc({typ:'JWT',alg:'ES256'})+'.'+enc({aud:new URL(endpoint).origin,
    exp:Math.floor(Date.now()/1000)+3600,sub:'mailto:auraglobalindustries@gmail.com'})
  const key=await crypto.subtle.importKey('jwk',JSON.parse(env.AURA_PUSH_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,bytes(jwt))
  const result=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
    headers:{TTL:'86400',Urgency:'high',Authorization:'vapid t='+jwt+'.'+push64(sig)+', k='+pushPublic(env.AURA_PUSH_JWK)},body:new Uint8Array(0)})
  if([404,410].includes(result.status))await env.DB.prepare('DELETE FROM aura_push WHERE endpoint=?').bind(endpoint).run()
  return result.ok
}
async function pushOwners(env){
  const {results}=await env.DB.prepare('SELECT owner,endpoint FROM aura_push ORDER BY updated DESC LIMIT 20').all()
  await Promise.allSettled(results.filter(r=>dashboardOwners.includes(r.owner)).map(r=>deliverPush(env,r.endpoint)))
}
async function pushSettings(req,env,url){
  if(req.method!=='POST'||!validFormPost(req,url))return json({error:'Forbidden'},403)
  const identity={}
  const gate=await partnerGate(req,env.DB,url,identity)
  if(gate)return gate
  if(!env.AURA_PUSH_JWK)return json({error:'Unavailable'},503)
  const params=new URLSearchParams(await req.text()),endpoint=params.get('endpoint'),action=params.get('action')
  if(!allowedPush(endpoint))return json({error:'Unsupported push provider'},422)
  const db=env.DB,owner=identity.email
  if(action==='enable'){
    await db.prepare('INSERT INTO aura_push(endpoint,owner,updated) VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET owner=excluded.owner,updated=excluded.updated').bind(endpoint,owner,Date.now()).run()
    await db.prepare('DELETE FROM aura_push WHERE owner=? AND endpoint NOT IN (SELECT endpoint FROM aura_push WHERE owner=? ORDER BY updated DESC LIMIT 10)').bind(owner,owner).run()
    return json({enabled:true})
  }
  if(action==='disable'){
    await db.prepare('DELETE FROM aura_push WHERE endpoint=? AND owner=?').bind(endpoint,owner).run()
    return json({enabled:false})
  }
  const enabled=!!await db.prepare('SELECT 1 FROM aura_push WHERE endpoint=? AND owner=?').bind(endpoint,owner).first()
  if(action==='test'&&enabled)return json({accepted:await deliverPush(env,endpoint)})
  return json({enabled})
}
function auraServiceWorker(){
  self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
  self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
  self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('Aura Global Industries',{
    body:'New inquiry alert. Tap to open your dashboard.',icon:'/admin/aura.png'
  })))
  self.addEventListener('notificationclick',e=>{
    e.notification.close()
    e.waitUntil(self.clients.openWindow('/admin/?alerts'))
  })
}
function pushAssets(path){
  if(path==='/admin/aura.png')return new Response(pushDecode('iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAMAAADDpiTIAAAAWlBMVEUREREzIiJVRDN3ZkSqiFXdqmbuu3dEMyK7qmaZiFUzMyKId0SZd0QiIiIiIhHdu2a7mVVmVTNERCJ3VTPMqmaIZkTuu2ZVVTNERDOZiEQiERF3ZjOqmVW7qlXmYCPVAAAVOElEQVR42u2d62LbqhaEG8tOYscXOU56Sbvf_zXPcRskE9nIEgNrLZjvd-tIMIIBBvj2jRBCCCGEEEIIIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCCGEEEK-8rBolqtHEma1bBYP0lUF56l5li5YYzw3T9KVhmKxli5Ms6wX0pUXy-ZFugzN87KRrsT5tb-VLrxC2FrUwI7fPpKXnXSFTmNBt49mZccP7JvAexzabXNcLF6fiM_rYnFstu0hUHbNXrpq72F3q-dfnooZ2CTm6bS8UYZb9T3B7uqYrz1ZtDGybE7ttaJcq5bA_srXf2hY-XPZNFd6hK3ejmDY978dpZ_JPMe3oReQfqbrLAYPetSrVUvsj4OSVTgi2H0V6potP47NV2v1ps0KfG39T9IPVBwnzf3Aw0F9C1UAX_rYg55F4yOrPw9fJKDEYe9bjU9VKP631mpw2U96e6Yi8d2W_OSqJ8lWmzctkV2rqcH1hifs_PPgWYG15JPsV1qepDIuv7uVnBF44OcvhdcISI0HL-2fCj9aE97YS8YKvtL8i3I5HHgV-PsL4b9PXkU74Mv65-BPhp2gAi7qv5Uuh4pppRRw0fpspQuharYy_fCF_6f9k-XCCuYbC1yM_7nuL81FTiDXfMBez0w08VZjMk3GrFj_qugVsMry99Zs_5XR9wI51mN6vdH_aaHJ2Cb3AwCO__TQjwZTDwV6A9hKvzS5oJ8RSmwE-z8k_crEI9OH2RsAzv_rYpfFBvQzQFz_00Y_O59wPqjb_8EBgD66ocAh_Z9opV-WXKFN_Xn23QzzXxrZpzZo3f5f5j910oU03tL-PPPfWlkn_UQ5A6CflHXUsAPQzyKdD-wcRiv9kiRANxKA-_RuuYFTgJrpRmropbpduraFIGkSfahrOkAjpBmrdQ0AQ2DaOSZpArZsAMyQwgV0QwAOAfXTDQWBA4GGDYAhEvh1NgCWWMA_V_wvkpTAv1e3E4T7AGzg9gmg9ons2AAYAzwSdPd_cRnYCm7a7gXzc05PPP_dChtom439NZID6DfrZgE5C2wHNx8MmQ1kEtQee2Cr7XqANEFDkoY3XB_wzh7AIK4PeI__KfYAFsH1Ae6X0u03Iik4oL5btw7AKJgt3AJu9HrAGucmSEacd4-evuUskFFAFecsQCv9PmQiLcYEuDOhuBJsDbcmHHlqVEMLYJQNxr0_0wJY5bPmniG_QgHYA1N1nz-ylH4bMpklQgAbekCznBD2bYGxkkQAN4CLmgt0gwDuCbfHDjEMgPQj8jw1Eyhm9wvCv63KEEB3vtk9FJN8-XyfqN0BZawFP02p_3I2wLkV4ZjfKGMlYD1NAKWMeVucAGzfDbE_TBPA90Is7zZeAG4t0HYapJlW_7ANNdK4945YD3QjCduB0EkW8Ixxy-NwwdCIBs3dD2DaFr1Orf_Hxx_SzwzBzeJF3B-wKUEAy-kCaKWfGYITQMRcsBs_Wb4fZPd9ugDKiD-4pi9iHv8p_ifEmWwBz9ge9nwCqL0SBLCaI4AibCAFcGYxp_6tj3v-QQGcaecJoIQFAQrg2-VFdxOx-8odFMC3_nyjyRRwIBIF8O3ipsOpfLe_G5oCuLzqdjK21z_OUACzLeAZ-zaQAugPOJvDT-mnj4UC6K85mIP5XAgFMN8CnjGfC6EAIizgGcABS6JQAJOTID7WFwSqF8DEMPAQ0zEICmBqGHhIK_0GcdQugP33WAHEhKkUULsAZiVBfGzHg2sXQKQFPGPbBlYugJlJEB_TuZDKBTAjDDyklX6LGOoWwKww8BCDb95RtwDe51a5zy_p94igbgFELQP0HD6kX2Q-VQsAYgHP_JZ-k_lULYCIJIiP4VxIzQKYHQYeYndbXM0CmB0GHmI3F1KzAEAW8IzdeHDFAohMgviYjQdXLACYBTyDuoQ9O_UKIDoJ4mM1F1KvAH5hBfBH-n1mUq8AgBbwL0ZzIdUK4De4_q3mQqoVACAJ4mM0F1KrAGYcCzeGzVxIrQKAJEF8Wul3mkWlAgCEgYeYPDauUgEAwsBDTB4bV6kA4BbwjEkbWKcAYEkQH4s2sE4B_EkjAIu5kCoFAAoDD7FTBB1VCgCYBPExeGxclQJALwN0GMyF1CgAaBLEx14upEYBQJMgPvZsYIUCiDoWbgxzuZAKBRB1LNwY5uLBFQogmQU8Y-7YuPoEkNACnrF2bFx9AkiyDNBjbUGgOgGAw8BDjF0nWJ0Aoo-FG6OVfsNp1CaAqXdEz8BWLqQ2ASRJgvjYigfXJoDEFvCMLRtYmQAShIGHmMqFVCaABGHgIaYWBOoSQLIkiI-BkuioSwABC4gMiVjKhdQlgNt3RL8h7eHBUC6kKgEEwsANdLeooWPjqhLA7STI9z10isiQDaxJAIFj4c69NnKS2M6xcTUJIODznr5hl4ns5EJqEsDtNv5fkw20gXZyIRUJIJAE-Td3dwI2AWbiwRUJ4LYFdLP3QBto5ti4egQQCAO7fd3Ig8OsxIPrEUAgDOxW8JE2sJV-3zupRwCHO-oKuVhs5Ni4agQwagFH_tFkjORCqhHA7Y_7MsABtIFGciG1CCDQvV9-qshdQzZyIbUIIDDPe9lZ12cDKxFA4Fi41vuHSBtoIh5ciQACSRB_wI60gSaOjatEAPdZwDO12cA6BBBIgnzdzIm0gSfp976DOgRwOww8WLZDHh9hIRdShQACYeDhwj3yABkDuZAqBBC4I3q4ZoO0gQZyIVUIYCwJcu-_noyBY-NqEEAwDDwEaQP150JqEEAwDDykLhtYgQACFXq9j0baQPW5kAoEEAgDX3fpSBuo_jrBCgQwzQKG_8dk1MeDyxdA4Hu-tYMLuVFUey6kfAEEwsAfN_4L0gZqXxAoXgCBFf5fN_8T0gYqz4UUL4BA1Pv2AyNtYCtdAmFKF8DHdAt4BnmYnO5cSOkCCOz6D7XNSBuoOxdSugDuT4J4PIxW6_3otoGFCyBwLFx4fFaNDSxcAIFj4cJd8w-gAFQvCJQtgLvDwEOQNlBhyXSULYBAGHisXa7l2LiyBXD7WLhRZ4a0gZpzIUULIJAEGZ-iR9pAxbmQogUQuCN6fPM28oZxxTawZAEEwsD3LNMjbaDeXEjJAniJq5D3sVqdgN54cMkCuP0J33WEE_Jocb25kIIFEFjSu8-U_Rmr1gmovU6wYAFMDAMPQdpAtQsC5Qpgchh4yGqsWieg1QaWK4DA_o57t-whbWArXR43KFcA85IgHtAbZpTmQooVQLQFPIO8Y0ppPLhYAdxOgkyYma_ABpYqgEAYeMraHNIG6syFlCqAwLFwU54TedPsf9JlcpVCBbAHWMAzUBuoqYA6ChVARBLEB2kDf036y5koVAAzw8BDoDbwY9rfzkKZAvh5uxampvSRR4dqvE6wTAHMDgMPQdpAjbmQIgUQsG7t1N8KBIuno_DYuCIFALOAZ5A2UGEupEgBRISBh7yOVuv9KIwHlyiAqDDwEKQN1BcPLlEAgUD3nJuckDZQ33WCBQogsKWjnfN7UBuoLhdSoAAiw8BDkDZQ3bFxBQrg9jLAzBVZpA1Ud51geQIIJEHmRnORNlBbLqQ8AQTCwHPD-UgbqC0XUpwAAGHgAVAbqCwXUpwAAmHg-Q58PVarE2ilS8inOAGAkiDXXxGCrnhwaQKAhIGHIG2grmPjShMAJAw85Pdotd6PLhtYmAACbXXUStwH8rAAVTawMAGAwsCTfngyqnIhZQkgMF6LLHWoDVRQUoMXK0MAgRmb2GtckTZQUy6kLAHAwsBDkCfIa8qFFCWAQBIkfuyFtIGKciFFCSCwbhv_cL_GanUCimxgSQJAhoFvvyYEPbmQkgQQONADMfQu0waWJAB4EsQHagPVHBtXkAACR_xjUhhIG6gmF1KQAAJhYMwCHPJacTULAuUIIJAEaZP_hen8kC2tjnIE8JK-sJEnyLeypdVRjgASW8AzSBuoJRdSjAAClYMzXEgbqCQXUowAEoSBhxRoA0sRQGCeDrgZB2oDdeRCShFAYKYeOe2KtIE6FgQKEcBH5OUQ9wK1gdITJ38pRACB0CZ26RVpA1VcJ1iIABKFgYcg75NUkQspQwCB_bvgdTeoDdSQCylDAIEkCPpgrtJsYBECSBcGHgK1gT_FiqyjCAEEwsD4wzmRNlBBLqQIAQSOhcP7LKgNlM-FlCCAQBg4wUgLea24gusESxBA4ILHFM-EtIHyCwIFCCDwSSax2T_GanUK4vHgAgQQ6JTTrLcgbWArVGgdBQggQxLEB2kDxY-Nsy-AwMD8sEwC0gSIx4PtCwBaHfmRtoHmBQCdnJdAOBdiXgDIlJYIrUixIWtPVgBISy6DbC7EugCgazMyyF4naF0AyC27QsheJ2hcANBN-1KIXidoXADI09vEEM2F2BYA9BhvOSSvE7QtAORB_oJI5kJsC6AAC3hGMh5sWgA_55a4NgTjwaYFgLzOSxTB6wQtCyBwLJw15HIhlgXwPre49SF3naBlAazmFrdCxHIhhgWwmFvYGhHLhRgWgPEkiI9YLsSuAKD5fHmkciF2BQCNZsrT5i09ZO0JCcB-EsRH6Ng4swIoIAniI3RsnFkBBCxgvsU15FqEkA20KoBAGDjj8jq0GZKxgVYFEAgD5wzYII2ITC7EqgAC-8Fyrq1CQ-kioUqjAgi0vVkPX4NmEkWOjTMqgID7yvsdIW2gSC7EpgACH17mnhRqAyVyITYFEEiC5PbS1m2gSQEEwsDZR9NQGyiQCzEpgEAYOPuyKnR3skA82KQAAs4r_4w6clVa4Ng4iwIIJEHaXM_QA7WB-Y-NsyiAgAWUuIwNaQPzLwgYFEAgDCyyoAINJmRXsEEBBMLAIsk6qA1scz-9QQHcbnKFjt6FhhNzu1h7Aggc1Cm0yRJqA3M3YvYEEPjepPbXWLaB5gSgIwniA7WBmeeyzQkgUNhie2yhCfXMMjYngIAFlNtlD7WBedezrQkgYLgEz9mAniCfNxdiTQD_aflyfKA2MGtLZkwAepIgPlAbmPXYOGMCCNwRLXrosl0baEsAH9kvh7gXqA3MeWycLQEE7ogW2lnlgB5WkNPO2hKAqiSID9IG5lzTMCWAwB3Rbb4iuw70wKKMU1qmBKAoDDwAemRZxmPjLAlAUxh4yJ-xWp1CvmUtSwLQFAYeArWBbbbHtiSAwLFw0rfvjTzedLK9kCEB6AoDD4EeXZ6tSTMkgEAnK34D7xmoDcxmauwIIDDbKnjW8iXQs6tzDWvsCEBjEsTHpA20IwB1YeAh0PsrMk1tmhGAziSID9QGZlrcMCMAFcfCjQC9wyqTDbQiAI1h4CFQG3jK8shWBKDkWLgRXscqdQp5hG1FAEqOhRsDagOzdG1GBKDlWLgxoDYwi7k1IgA1x8KNALWBWTY62BCA1jDwEKgNzDHBZUMAgTuixZMgPuZsoAkB6E6C-EBtYIZFLhMC0J0E8fk9VqlTyHCdoAkBKA4DD8DawPSrHBYEoD0J4rMeq9UppG_gLAhA2bFwdxYHhPQWx4AAtB0LNwbUBiYf5BgQgLZj4cY4IQXQpn5aAwK4nbZVkwTxgd5omNrl6hdAwAKqSYL4_Bqr1CmkzoXoF4DCY-HuLBAIqW2OIgEsrxMonD_LERIq5CnwZ78jFdDe_juQ99AjAGSpfZIwKwKNAM8E8R4UwEwoAORP_IUCoAAoAAqAAqAAKAAKgAKgACgACoACoAAoAAqAAqAAKAAKgAKgACgACoACoAAoAAqAAqAAKAAKgAJAvAcFMBMKAPkTf6EAKAAKoGYBEAkogMoBCkDNia1kAq_xAnCnuCrdqEWCOC8TsQn1gQIwjBNAxCVFu8-fUHZgG7kLdwZrxE77_edPKLm3g0zCncAWcyrp508IX99MZuGOYY_5jc-faKXfhcygxQlA5YlNZIQDQAArwG8QIT7rLurmvSUFYJfPuos6bcQZSZ1ndpEQbgwfNYRzcwlcDLCHm8ePmsVzc8F5rrkiSNyplnHHESL6ESICxr8hAwokK5iqe6YArPJZc89xv9JAOhKSnw1iENBbSbpAazgPGDmAc-uBrfT7kIm4lYDYGwrpAo2Cqrg1TYBJnAWIvn53gfESJDPOvUen-ZwJ4IqwLQ4gC9D3JZqucidj7HHe7YXBUIO4QOh7_E85N6HsLm8S5A3o3dkH2APYA_ThUvYBdnA9ACTOvUGqiWThEdgDoH-NpAf8zbpxQPSkEsmEm74F3b-7Yx9gDFdhqCyv2x3ANWEbuJXgqB0BlyzYBJjCVRduVz_-F0k6EnyvDZsAQ7jKAi7g7tkE2KFrAJBTt1s2AWZwVQU91KEbCXI-WDtuFhi8n3PNJsAIrqLA03a7BM6CJKBJ0wBcuADuFNfMLokDONMNBFrpdyQB3G6ABOmNrm3hUFAvi5Q99SN9oHqS1lGnLi4La2WdtpV-Yyegm-4TTRTg7Rwm86Eq6Xx6spFa5wNb6XclV2hTOsB_HNL_CTKX7vNMuIvvoWtkeIeINl67uom4H2CUY_JuhsyjN2hp1-u6foazAbp4zOTP9rn-EJlE_2GmHqE9dX-Jt0jooVuqy3Cob28DOBTQQpPJAPyjm2_kPgElnLoayTNLv8qqNzJG3ybDdoKE6Y0gFaCAvv6zTdH380HsBcTp2_-kM0A-_VCATlCY3v9lvdWjn3fkaFCUfvyXeXZ-0f_hVroQKqaf_8ke0rhQANcFhNg9ytW_rwCuDUrwKlr__t-nFcxPI_4FXowFHlumxPKyv-j-xW71u5gPYFI0L5cdcMbx_1f2q4vHYFo8H-uLcl-JNr5rNgL58T5_6e_uePkwLQeE6dld9v4KVmMurSCHA-lpvPLWcKmz50c1SLJkvAZXzdjLfypagWQsHpV-aw8HSiA9X6r_IDf6u4LfMzEngOf0pYS1ua3d25cHXPN0eRyb9ZfSfVM43vrSQp37KCUexTj746BklfaxzeBB344f0g9lnePboFS1tf49--3gYR8PDfuCuWyaw7BAt6rb1d368QrtiSKYyubUXivKtcLO3-daK_CX5UnDtJUFnk7LG2W4VV_9Z_bN420O7bY5LhavT8TndbE4Ntv2ECi7RnXj77FYPRIsK6XO_xa7l_h3Jh0vJtr-L2y28S9O_s_WroXevEsXnnle7Nb-P_aLdXwpVMraWL9_m6fmWbowjfHclDdo3i-aJUcHY6yWzULVQm8iHqTH3cqQrg9CCCGEEEIIIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCCGE2OB_Iv9rffRwJCEAAAAASUVORK5CYII'),{headers:{'content-type':'image/png'}})
  const js=fn=>new Response('('+fn.toString()+')()',{headers:{...headers,'content-type':'text/javascript; charset=utf-8'}})
  if(path==='/admin/sw.js')return js(auraServiceWorker)
  if(path==='/admin/alerts.js')return js(auraAlerts)
  if(path==='/admin/manifest.webmanifest')return new Response(JSON.stringify({
    id:'/admin/',name:'Aura Global Industries',short_name:'Aura Inbox',start_url:'/admin/?alerts',scope:'/admin/',display:'standalone',
    background_color:'#0d0e10',theme_color:'#0d0e10',icons:[{src:'/admin/aura.png',sizes:'512x512',type:'image/png'}]
  }),{headers:{...headers,'content-type':'application/manifest+json'}})
}
function alertPanel(env){
  if(!env.AURA_PUSH_JWK)return ''
  return `<article class="push-panel" data-key="${pushPublic(env.AURA_PUSH_JWK)}"><div><h2>Mobile notifications</h2>
  <div id="push-state" role="status">Checking this device…</div>
  <small>Alerts stay on after locking. Turn off on shared devices.</small></div>
  <div><button id="push-on" hidden>Enable notifications</button><button id="push-test" hidden>Send test alert</button>
  <button id="push-off" hidden>Turn off</button></div></article>`
}
function auraAlerts(){
  const panel=document.querySelector('.push-panel')
  if(!panel)return
  const el=id=>document.getElementById('push-'+id)
  const say=s=>el('state').textContent=s
  const home='On iPhone or iPad, open this dashboard in Safari, tap Share → Add to Home Screen, then open Aura Inbox from there and sign in.'
  if((/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches)return say(home)
  if(!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window))return say('Use Chrome on Android or a supported browser. '+home)
  let reg,sub
  const api=async action=>{
    const r=await fetch('/admin/push',{method:'POST',body:new URLSearchParams({action,endpoint:sub.endpoint})})
    if(!r.ok)throw Error(r.status===403?'Sign in again.':r.status===422?'Try Chrome, Firefox or Safari.':'Please retry later.')
    return r.json()
  }
  const display=on=>{
    el('on').hidden=on
    el('test').hidden=el('off').hidden=!on
    say(on?'On for this device.':'Off for this device.')
  }
  const run=async fn=>{
    const buttons=panel.querySelectorAll('button')
    buttons.forEach(b=>b.disabled=true)
    try{await fn()}catch(e){
      say(Notification.permission==='denied'?'Allow notifications in your browser settings, then reload.':e.message||'Reload and try again.')
    }finally{buttons.forEach(b=>b.disabled=false)}
  }
  el('on').onclick=()=>run(async()=>{
    if(await Notification.requestPermission()!=='granted')return say('Allow notifications in your browser settings, then retry.')
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(panel.dataset.key.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0))})
    display((await api('enable')).enabled)
  })
  el('off').onclick=()=>run(async()=>{
    await api('disable')
    await sub.unsubscribe()
    sub=null
    display(false)
  })
  el('test').onclick=()=>run(async()=>{
    say((await api('test')).accepted?'Test accepted. Check your notifications.':'Test failed. Turn off and enable again.')
  })
  run(async()=>{
    await navigator.serviceWorker.register('/admin/sw.js',{scope:'/admin/'})
    reg=await navigator.serviceWorker.ready
    sub=await reg.pushManager.getSubscription()
    display(!!sub&&(await api('status')).enabled)
  })
}
