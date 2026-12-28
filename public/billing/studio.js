'use strict'
const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q))
const icons={file:'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6M9 17h5',box:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',people:'M3 20v-2a6 6 0 0112 0v2M9 4a3.5 3.5 0 100 7 3.5 3.5 0 000-7M16 5a3 3 0 010 6M17 14q5 1 4 6',grid:'M5 2h10l4 4v16H5zM8 10h8v8H8zM12 10v8M8 14h8',gear:'M3 6h5m4 0h9M8 3v6h4V3zM3 17h10m4 0h4M13 14v6h4v-6z',plus:'M5 12h14M12 5v14',save:'M3 3h15l3 3v15H3zM7 3v6h9V3M7 21v-8h10v8',print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',down:'M12 3v12M7 10l5 5 5-5M4 16v5h16v-5',services:'M3 5h3v3H3zM10 6h11M3 12h3v3H3zM10 13h11M3 19h3M10 19h11',pay:'M2 5h20v14H2zM2 10h20M6 15h3'}
all('[data-icon]').forEach(b=>b.innerHTML='<svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+icons[b.dataset.icon]+'"/></svg>')
const services=['Baseball Cap','5-Panel Cap','6-Panel Structured Cap','Snapback Cap','Trucker Cap','Dad Cap','Sports Cap','Tactical Cap','Beanie','Bucket Hat','Leather Jacket','Leather Wallet','Leather Belt','Leather Bag','Leather Card Holder','Leather Backpack','Leather Travel Bag','Custom Leather Goods','Sample','Embroidery / Printing','Packaging']
let inquiry=''
const currencies=['PKR','USD','EUR','GBP','AED','CAD','AUD','SAR','INR']
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const read=(k,d)=>JSON.parse(localStorage.getItem('agi7-'+k)||'null')??d
const put=(k,v)=>localStorage.setItem('agi7-'+k,JSON.stringify(v))
const form=$('#form'), f=k=>form.elements.namedItem(k)
const fields=['po','freight','num','currency','date','due','client','email','phone','address','discount','tax','paid','method','notes']
const today=(n=0)=>{let d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
let records=[],company=read('company',{name:'Aura Global Industries',contact:'Karachi, Pakistan • info@auraglobalindustries.com',terms:'Thank you for your business.',currency:'PKR'}),id,biz,tab='editor',dirty=false,clock,editing=false
let banner=new Image();banner.onload=()=>paint();banner.src=document.body.dataset.banner
// Read the blue ink from the photographed seal, leaving the ruled paper transparent.
function sealLayer(photo){
 const c=document.createElement('canvas');c.width=c.height=626
 const g=c.getContext('2d')
 g.drawImage(photo,95,587,626,626,0,0,626,626)
 const pixels=g.getImageData(0,0,626,626),d=pixels.data
 for(let i=0;i<d.length;i+=4){
  const x=(i/4)%626-313,y=Math.floor(i/2504)-313
  const ink=d[i+2]-Math.max(d[i],d[i+1])
  d[i+3]=x*x+y*y>307*307?0:(ink-7)*4.9
  d[i]=58;d[i+1]=43;d[i+2]=143
 }
 g.putImageData(pixels,0,0)
 return c
}
let seal
const sealPhoto=new Image()
sealPhoto.onload=()=>{seal=sealLayer(sealPhoto);paint()}
if(document.body.dataset.seal==='yes')sealPhoto.src='/admin/invoices/seal.webp'
const number=()=>{let n=Math.max(0,...records.map(r=>Number(/^AGI-(\d+)$/.exec(r.num)?.[1]||0)))+1;return 'AGI-'+String(n).padStart(4,'0')}
const money=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const cents=v=>Math.round((Number(v)||0)*100)
const dateLabel=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'—'
function calc(r){
 let sub=r.lines.reduce((s,l)=>s+Math.round(cents(l.rate)*cents(l.qty)/100),0),discount=cents(r.discount),tax=Math.round((sub-discount)*cents(r.tax)/10000),total=sub-discount+tax+cents(r.freight),paid=cents(r.paid),due=total-paid
 return {sub,discount,tax,total,paid,due,status:due===0&&total>0?'Paid':r.due&&r.due<today()?'Overdue':paid?'Partial':'Unpaid'}
}
let markedPaid=false
function snapshot(){
 return {markedPaid,inquiry,id,biz,updated:revision,...Object.fromEntries(fields.map(k=>[k,f(k).value.trim()])),lines:all('.line').map(row=>Object.fromEntries(Array.from(row.querySelectorAll('input')).map(i=>[i.dataset.key,i.value.trim()])))}
}
function notify(msg){clearTimeout(clock);$('#toast').textContent=msg;$('#toast').hidden=false;clock=setTimeout(()=>$('#toast').hidden=true,5200)}
function modal(title,content){$('#dlgTitle').textContent=title;$('#dlg').innerHTML=content;$('dialog').showModal()}
const closeDlg=()=>$('dialog').close()
$('#close').onclick=closeDlg
function line(v={}){
 const d=document.createElement('div');d.className='line'
 d.innerHTML='<label>Product<input data-key="name" maxlength="120" placeholder="Product name" required></label><label>Qty (pcs)<input data-key="qty" type="number" min="1" max="9999999" step="1" required></label><label>Unit price<input data-key="rate" type="number" min="0" max="99999999" step="0.01" placeholder="0.00" required></label><button type="button" aria-label="Remove product">×</button><label class="wide"><input data-key="detail" aria-label="Description" maxlength="300" placeholder="Material, colour, size, logo or finish"></label><small></small>'
 d.querySelectorAll('input').forEach(e=>e.value=v[e.dataset.key]??(e.dataset.key==='qty'?'1':''))
 d.querySelector('button').onclick=()=>{d.remove();if(!$('.line'))line();changed()}
 $('#lines').append(d);return d
}
function changed(){if(markedPaid&&calc(snapshot()).status!=='Paid')markedPaid=false;dirty=true;paint()}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
form.oninput=changed;form.onsubmit=e=>e.preventDefault()
$('#add').onclick=()=>{line().querySelector('input').focus();changed()}
$('#catalog').onclick=()=>{modal('Caps, leather & extras',services.map(s=>'<button class="pick">'+s+'</button>').join(''));all('#dlg button').forEach(b=>b.onclick=()=>{let el=all('[data-key=name]').find(i=>!i.value)||line().querySelector('input');el.value=b.textContent;closeDlg();el.closest('.line').querySelector('[data-key=rate]').focus();changed()})}
f('currency').innerHTML=currencies.map(x=>'<option>'+x+'</option>').join('')
function start(r={},draft=false){
 markedPaid=r.markedPaid===true
 inquiry=r.inquiry||"";revision=r.updated||"";id=r.id||crypto.randomUUID();biz={...(r.biz||company)}
 const defaults={date:today(),due:today(14),currency:biz.currency,method:'Bank transfer',num:number(),freight:0,tax:0,paid:0,discount:0,notes:biz.terms}
 fields.forEach(k=>f(k).value=r[k]??defaults[k]??'')
 $('#lines').replaceChildren();(r.lines||[{}]).forEach(line)
 editing=records.some(x=>x.id===id);dirty=draft
 
 $('#save').lastChild.textContent=editing?'Update invoice':'Save invoice';$('#title').textContent=editing?'Edit invoice':'New invoice';view('editor');paint()
}
const canReplace=()=>!dirty||confirm('Discard unsaved changes to this invoice?')
$('#reset').onclick=$('#create').onclick=()=>{if(canReplace())start()}
$('#settle').onclick=()=>{
 const total=calc(snapshot()).total
 if(!(total>0))return notify('Enter a positive invoice total first.')
 f('paid').value=(total/100).toFixed(2)
 markedPaid=true
 changed()
}
function hasStamp(r){return document.body.dataset.seal==='yes'&&r.markedPaid===true&&calc(r).status==='Paid'}
function valid(){
 if(!form.reportValidity())return false
 const r=snapshot(),v=calc(r)
 let err=!r.num||!r.client||r.lines.some(l=>!l.name)?'Enter an invoice number, client and product.':r.due<r.date?'Due date cannot be before issue date.':v.discount>v.sub?'Discount exceeds subtotal.':v.paid>v.total?'Amount received exceeds total.':v.total<=0?"Enter a positive invoice total.":v.total>999999999999?'Total exceeds the invoice limit.':records.some(x=>x.id!==r.id&&x.num.toLowerCase()===r.num.toLowerCase())?'Invoice number already exists. Choose a different number.':JSON.stringify(r).length>43000?'Split this invoice into smaller invoices.':''
 if(err)notify(err);return !err
}
$('#settings').onclick=()=>{
 modal('Business settings','<form id="company" class="fields"><label class="wide">Business name<input name="name" maxlength="65" required></label><label class="wide">Contact information<textarea name="contact" rows="3" maxlength="180" placeholder="Email, phone, address"></textarea></label><label class="wide">Default currency<select name="currency">'+f('currency').innerHTML+'</select></label><label class="wide">Default payment notes<textarea name="terms" rows="3" maxlength="600"></textarea></label><button class="primary wide">Save settings</button></form>')
 const b=$('#company');Object.keys(company).forEach(k=>b.elements.namedItem(k).value=company[k])
 b.onsubmit=e=>{e.preventDefault();let old=company;company=Object.fromEntries(new FormData(b));put('company',company);if(!editing){biz={...company};if(f('notes').value===old.terms)f('notes').value=company.terms;if(!dirty)f('currency').value=company.currency;changed()}closeDlg();notify('Settings saved for new invoices.')}
}
function clients(){return [...new Map([...records].reverse().map(r=>[(r.email||r.client).toLowerCase(),r])).values()]}
function useClient(r){for(let k of ['client','address','email','phone'])f(k).value=r[k];changed()}
$('#choose').onclick=()=>{let list=clients();modal('Saved clients',list.length?list.map(r=>'<button class="pick">'+esc(r.client)+' · '+esc(r.email||r.phone)+'</button>').join(''):'Save your first invoice to add a client.');all('#dlg .pick').forEach((b,i)=>b.onclick=()=>{useClient(list[i]);closeDlg()})}
function view(t){
 tab=t;all('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));$('#editor').hidden=t!=='editor';$('#directory').hidden=t==='editor'
 if(t!=='editor'){$('#directorytitle').textContent=t==='records'?'Invoice records':'Clients';$('#filter').hidden=t==='clients';$('#filter').selectedIndex=0;$('#search').value='';listing()}
 window.scrollTo(0,0)
}
all('[data-tab]').forEach(b=>b.onclick=()=>{view(b.dataset.tab);if(tab!=='editor')refreshRecords().catch(e=>notify(e.message))})
function listing(){
 let client=tab==='clients',q=$('#search').value.trim().toLowerCase(),filter=$('#filter').value
 let rows=(client?clients():records).filter(r=>[r.client,r.num,r.email,r.phone].join(' ').toLowerCase().includes(q)&&(client||filter==='All statuses'||calc(r).status===filter))
 $('#stats').textContent=rows.length+(client?' clients':' invoices')+'  ·  '+records.filter(r=>!r.synced).length+' invoices pending sync'
 $('#results').innerHTML=rows.map(r=>{let v=calc(r);return '<div class="record"><div><strong>'+esc(client?r.client:r.num+' · '+r.client)+'</strong><small>'+esc(client?[r.email,r.phone].filter(Boolean).join(' · '):dateLabel(r.date)+' · '+(r.synced?'Google Sheets':'Private · sync pending'))+'</small></div>'+(client?'':'<span class="badge '+v.status+'">'+v.status+'</span><strong>'+esc(r.currency)+' '+money(v.total)+'</strong><button data-act="open">Open</button>'+(r.driveFile?'<a target="_blank" rel="noopener" href="https://drive.google.com/file/d/'+encodeURIComponent(r.driveFile)+'/view">PDF ↗</a>':'')+'')+(client?'<button data-act="copy">New invoice</button>':'')+'</div>'}).join('')||'<div class="empty">No '+(client?'clients':'invoices')+' found. Create and save an invoice to get started.</div>'
 all('.record').forEach((d,i)=>d.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(!canReplace())return;let r=rows[i];if(client){start();useClient(r)}else start(r)}))
}
$('#search').oninput=$('#filter').onchange=listing
const columns=["Invoice","Issue date","Due date","Client","Email","Phone","Address","Products & specifications","Currency","Subtotal","Discount","Tax %","Tax amount","Total","Received","Balance","Status","Method","Notes","PO / Reference","Freight","Inquiry","Updated","Record ID","Invoice data"]
function values(r){let v=calc(r);return [r.num,r.date,r.due,r.client,r.email,r.phone,r.address,r.lines.map(l=>l.name+' × '+l.qty+' @ '+l.rate+(l.detail?' — '+l.detail:'')).join('\n'),r.currency,v.sub/100,v.discount/100,+r.tax,v.tax/100,v.total/100,v.paid/100,v.due/100,v.status,r.method,r.notes,r.po,cents(r.freight)/100,r.inquiry,r.updated,r.id,JSON.stringify({...r,synced:true})]}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
$('#backup').onclick=()=>{let data=[columns,...records.map(values)].map(row=>row.slice(0,-1).map(x=>'"'+String(x).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n');download(new Blob(['\ufeff',data],{type:'text/csv'}),'Aura-invoices.csv')}
function paint(){
 if(!id)return
 const r=snapshot(),v=calc(r),paper=$('#pages'),navy='#101e32',gold='#936419',grey='#54657c',scale=2.4,fmt=n=>r.currency+' '+money(n)
 $('#balance').textContent=fmt(v.due)
 const saved=records.find(x=>x.id===id)
 $('#savestate').textContent=dirty?'Draft · changes not saved to records':saved?(saved.synced?'Saved to Google Sheets':'Saved privately · sync pending'):'A4  /  Ready for your details'
 all('.line small').forEach((el,i)=>el.textContent=fmt(Math.round(cents(r.lines[i].qty)*cents(r.lines[i].rate)/100)))
 const contentBottom=990
 let pages=[],ctx,y=0
 function text(s,x,t,size=13,bold=false,color=navy,align='left',max=706){
  ctx.font=(bold?'700 ':'400 ')+size+'px DM,Arial';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(String(s),x,t,max)
 }
 function box(x,t,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,t,w,h)}
 function wrap(s,width,size,bold=false){
  ctx.font=(bold?'700 ':'400 ')+size+'px DM,Arial';let lines=[]
  for(let raw of s.split('\n')){let a=''
   for(let word of raw.split(/\s+/)){if(a&&ctx.measureText(a+' '+word).width>width){lines.push(a);a=''}
    if(ctx.measureText(word).width>width){for(let ch of word){if(ctx.measureText(a+ch).width>width){lines.push(a);a=''}a+=ch}}else a+=(a?' ':'')+word
   }lines.push(a)
  }return lines
 }
 function page(first=false){
  let c=document.createElement('canvas');pages.push(c);c.width=Math.round(794*scale);c.height=Math.round(1123*scale);ctx=c.getContext('2d');ctx.scale(scale,scale);box(0,0,794,1123,'white')
  if(first&&banner.naturalWidth){ctx.drawImage(banner,0,0,794,331);y=385}else y=59
  text(first?'INVOICE':'INVOICE  /  CONTINUED',44,y,first?37:20,true)
  text(r.num||'—',750,y-3,19,true,navy,'right',330);y+=18
  if(first&&r.po){y+=12;text('PO / REF   '+r.po,750,y-6,13,true,grey,'right',440);y+=9}
  box(44,y,706,2,'#d9b370');y+=29
  if(first){
   text('FROM',44,y,11,true,gold);text('BILL TO',285,y,11,true,gold);text('ISSUED',586,y,11,true,gold)
   text(dateLabel(r.date),586,y+23,15,true);text('DUE DATE',586,y+50,11,true,gold);text(dateLabel(r.due),586,y+73,15,true)
   function block(title,detail,x,w){
    let z=y+23
    wrap(title,w,17,true).forEach(l=>{text(l,x,z,17,true,navy,'left',w);z+=20})
    if(detail)wrap(detail,w,13).forEach(l=>{text(l,x,z,13,false,grey,'left',w);z+=17})
    return z
   }
   y=Math.max(block(r.biz.name,r.biz.contact,44,222),block(r.client||'Client name',[r.email,r.phone,r.address].filter(Boolean).join('\n'),285,278),y+92)+16
  }
 }
 function table(){box(44,y,706,36,navy);for(const [s,x] of [['PRODUCT / SPECIFICATIONS',59],['PCS',463],['UNIT PRICE',585],['AMOUNT ('+r.currency+')',734]])text(s,x,y+23,11,true,'white',x===59?'left':'right');y+=36}
 page(true);if(y+36+47>contentBottom)page();table()
 for(let l of r.lines){
  let name=wrap(l.name||'Product name',327,15,true),desc=l.detail?wrap(l.detail,325,13):[],height=28+name.length*19+desc.length*17
  if(y+height>contentBottom){page();table()}
  let z=y+27
  text(l.qty,463,z,14,false,navy,'right',64);text(money(cents(l.rate)),585,z,14,false,navy,'right',114);text(money(Math.round(cents(l.rate)*cents(l.qty)/100)),734,z,14,true,navy,'right',140)
  name.forEach(a=>{text(a,59,z,15,true);z+=19});desc.forEach(a=>{text(a,59,z,13,false,grey);z+=17})
  y+=height;box(44,y,706,1,'#dfe3e9')
 }
 if(y+242>contentBottom)page()
 y+=31;let at=y
 for(let [label,n] of [['Subtotal',v.sub],['Discount',-v.discount],['Tax ('+(r.tax||0)+'%)',v.tax],['Freight',cents(r.freight)],['Total',v.total],['Received',v.paid]]){
  text(label,437,y,14,label==='Total',grey);text(money(n),735,y,15,true,navy,'right',185);y+=26
 }
 box(425,y-12,325,47,'#f6eddc');text('Balance due',438,y+17,15,true);text(fmt(v.due),735,y+17,17,true,navy,'right',195)
 const stamped=hasStamp(r)
 text('PAYMENT STATUS',44,at,11,true,gold)
 text(v.status.toUpperCase(),44,at+27,21,true,v.status==='Paid'?'#06704d':gold)
 text(r.method,44,at+48,14,false,grey,'left',190)
 if(stamped&&seal){
  ctx.save();ctx.translate(320,at+64);ctx.rotate(-70*Math.PI/180)
  ctx.drawImage(seal,-59,-59,118,118);ctx.restore()
 }
 let lines=r.notes?wrap(r.notes,345,13):[]
 if(lines.length){let t=at+(stamped?148:82);text('NOTES & PAYMENT DETAILS',44,t,11,true,gold)
  for(let s of lines){t+=18;if(t>contentBottom){page();text('NOTES CONTINUED',44,y,11,true,gold);t=y+24}text(s,44,t,13,false,grey)}
 }
 const footer=$('#invoiceFooter').content.querySelectorAll('span')
 pages.forEach((c,i)=>{
  ctx=c.getContext('2d')
  box(44,1010,706,90,'#f5f6f8')
  box(44,1010,706,1.5,'#d8b778')
  footer.forEach((row,j)=>text(row.textContent,397,1032+18*j,14,true,navy,'center',682))
  text('PAGE '+(i+1)+' / '+pages.length,738,1086,11,true,grey,'right',115)
 })
 paper.replaceChildren(...pages)
}
async function ready(){if(!valid())return false;await document.fonts.ready;try{await banner.decode()}catch{notify('Banner unavailable. Reload the page.');return false}
 if(hasStamp(snapshot())&&!seal){
  try{await sealPhoto.decode();seal=sealLayer(sealPhoto)}
  catch{notify('Company stamp unavailable. Reload the dashboard before saving or printing.');return false}
 }
 paint();return true}
$('#print').onclick=async()=>{if(await ready())window.print()}
$('#pdf').onclick=async()=>{
 if(!await ready())return
 try{const pdf=await PDFLib.PDFDocument.create()
 for(let c of all('canvas')){let jpg=await pdf.embedJpg(c.toDataURL('image/jpeg',.95));pdf.addPage([595.28,841.89]).drawImage(jpg,{x:0,y:0,width:595.28,height:841.89})}
 download(new Blob([await pdf.save()],{type:'application/pdf'}),f('num').value.replace(/[^a-zA-Z0-9_-]/g,'-')+'.pdf')
 }catch{notify('Could not generate PDF. Use Print and select Save as PDF.')}
}
$('#sheets').onclick=()=>settingsSheet();$('#refresh').onclick=()=>refreshRecords().catch(e=>notify(e.message))
start();document.fonts.ready.then(paint)
async function pdfForDrive(){
 const pages=all('canvas')
 for(const factor of [1,.8,.58,.42,.28]){
  const pdf=await PDFLib.PDFDocument.create()
  for(const page of pages){
   let c=page
   if(factor!==1){
    c=document.createElement('canvas');c.width=Math.round(page.width*factor);c.height=Math.round(page.height*factor)
    c.getContext('2d').drawImage(page,0,0,c.width,c.height)
   }
   const jpg=await pdf.embedJpg(c.toDataURL('image/jpeg',factor===1?.92:.83))
   pdf.addPage([595.28,841.89]).drawImage(jpg,{x:0,y:0,width:595.28,height:841.89})
  }
  const encoded=await pdf.saveAsBase64()
  if(encoded.length<=1650000)return encoded
 }
 throw Error('PDF too large. Split this invoice before saving.')
}
$('#save').onclick=async()=>{if(!busy&&await ready())await perform('save',{record:snapshot(),previous:revision})}
const sourceId=new URLSearchParams(location.search).get('from')
refreshRecords(sourceId).then(r=>{
 if(dirty||tab!=='editor')return
 if(r?.id){start(r);history.replaceState(null,'','/admin/invoices/');notify('Opened the shared invoice for this order.')}
 else if(r){start({...r,num:number()});history.replaceState(null,'','/admin/invoices/');changed();notify('Customer details loaded. Review quantity and enter your unit price.')}
 else start()
}).catch(e=>notify(e.message))
