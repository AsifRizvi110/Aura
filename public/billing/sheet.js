let revision='',fileId='',busy=false
async function apiCall(action,data={}){
 const res=await fetch('/admin/invoices/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const out=await res.json().catch(()=>({error:'Session unavailable. Reload this page.'}))
 if(!res.ok||out.error)throw Error(out.error||'Unable to confirm save. Check Records.')
 return out
}
let reg={},seq=0
function theme(mode){
 document.documentElement.dataset.theme=mode
 document.querySelector('#lighting').textContent=mode==='dark'?'Light':'Dark'
}
theme(localStorage.getItem('agi-theme')||'dark')
document.querySelector('#lighting').onclick=()=>{
 const mode=document.documentElement.dataset.theme==='dark'?'light':'dark'
 theme(mode);localStorage.setItem('agi-theme',mode)
}
async function refreshRecords(from){
 const n=++seq,x=await apiCall('records',{from})
 if(n<seq)return x.prefill
 records=x.items;fileId=x.file;reg=x.reg
 if(tab!=='editor')listing()
 paint();return x.prefill
}
async function perform(action,data){
 if(busy)return
 busy=true
 $('main').inert=true
 try{
  notify('Preparing invoice and PDF…')
  data.pdf=await pdfForDrive()
  await apiCall(action,data)
  await refreshRecords()
  const r=records.find(r=>r.id===data.record.id)
  if(r)start(r)
  notify('Shared invoice saved. '+(r?.synced?'Saved to Sheets and Drive.':reg.paired?'Waiting for Sheets and Drive.':'Open Google Sheets to finish setup.'))
 }catch(e){notify(e.message)}
 finally{busy=false;$('main').inert=false}
}
setInterval(()=>{if(!document.hidden&&!busy&&!$('dialog').open&&(tab!=='editor'||records.some(r=>r.id===id&&!r.synced)))refreshRecords().catch(()=>{})},30000)
async function settingsSheet(){
 try{await refreshRecords()}catch(e){return notify(e.message)}
 if(!fileId||!reg.folder)return modal('Google Sheets','Set the Google Sheet and folder in worker/private/invoice.json and rebuild the server.')
 const paired=reg.paired,active=Date.now()-reg.last_seen<240000
 const status=paired?(reg.problem||(active?'Connected • checking every minute':'Waiting for Google Apps Script')):'One-time setup required'
 modal('Google Sheets','<p><strong>'+esc(status)+'</strong></p><p>'+records.filter(r=>!r.synced).length+' invoices pending · Shared by both partners</p><a href="https://docs.google.com/spreadsheets/d/'+encodeURIComponent(fileId)+'/edit#gid='+encodeURIComponent(reg.gid)+'" target="_blank" rel="noopener">Open Aura Global Industries ↗</a><p class="hint">PDFs are stored in <a href="https://drive.google.com/drive/folders/'+encodeURIComponent(reg.folder)+'" target="_blank" rel="noopener">Google Drive ↗</a>. Edit invoices in this dashboard. Each invoice updates a single row in Caps &amp; Leather.</p><details '+(paired?'':'open')+'><summary>'+(paired?'Reconnect or disconnect':'Connect once for both partners')+'</summary><ol><li>Open the Sheet as its owner. Choose Extensions → Apps Script.</li><li>Generate the setup script below and copy it into a new blank script file. Keep it private.</li><li>Select setupAura, click Run and approve Google access once. Only run setup once.</li></ol><button id="generate">Generate setup script</button><div id="codebox"></div>'+(paired?'<button id="unlink">Disconnect</button>':'')+'</details><br><button id="recheck">Refresh status</button>')
 $('#generate').onclick=async()=>{
  try{
   const x=await apiCall('install')
   $('#codebox').innerHTML='<p>Private setup script · use within 20 minutes</p><textarea readonly rows="5" aria-label="Setup script"></textarea><button id="copyCode">Copy script</button>'
   const code=$('#codebox textarea');code.value=x.script
   $('#copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(code.value);$('#copyCode').textContent='Copied'}catch{code.select();$('#copyCode').textContent='Press Ctrl+C'}}
  }catch(e){$('#codebox').textContent=e.message}
 }
 $('#recheck').onclick=()=>{closeDlg();settingsSheet()}
 if($('#unlink'))$('#unlink').onclick=async()=>{if(confirm('Disconnect Google Sheets for both partners?')){await apiCall('disconnect');closeDlg();settingsSheet()}}
}
