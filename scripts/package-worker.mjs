import {cp,mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
const pages={}
for (const file of await readdir('dist/client',{recursive:true})){
 if(path.basename(file)==='index.html')pages['/'+file.split(path.sep).join('/').slice(0,-10)]=await readFile(path.join('dist/client',file),'utf8')
}
if(!pages['/contact/']||!pages['/'])throw new Error('Missing site pages')
await mkdir('dist/server',{recursive:true})
await cp('drizzle','dist/.openai/drizzle',{recursive:true})
await writeFile('dist/server/index.js','const missingPage='+JSON.stringify(await readFile('dist/client/404.html','utf8'))+';\nconst pages='+JSON.stringify(pages)+';\n'+await readFile('worker/index.js','utf8')+'\n'+await readFile('worker/vendor/bcrypt.js','utf8')+'\n'+await readFile('worker/vendor/qr.js','utf8')+'\n'+await readFile('worker/partners.js','utf8')+'\n'+await readFile('worker/admin.js','utf8')+'\n'+await readFile('worker/push.js','utf8')+ '\nconst adminStyle='+JSON.stringify(await readFile('worker/admin.css','utf8')))

async function optional(file,fallback){
 try{return await readFile(file)}catch(e){if(e.code==='ENOENT')return fallback;throw e}
}
const cfg=JSON.parse(await optional('worker/private/invoice.json',await readFile('worker/invoice.example.json')))
const {book,folder,gid,origin}=cfg
if(![book,folder].every(x=>/^[\w-]*$/.test(x))||!Number.isSafeInteger(gid)||gid<0||
 (origin&&(!origin.startsWith('https://')||new URL(origin).origin!==origin)))throw Error('Invalid invoice configuration')
const seal=await optional('worker/private/seal.webp',Buffer.alloc(0))
const cover=await optional('worker/private/cover.webp',Buffer.alloc(0))
const rows=cfg.footer.map(s=>'<span>'+s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</span>').join('\n')
const billingHTML=(await readFile('worker/bill.html','utf8')).replace('INVOICE_FOOTER_ROWS',()=>rows).replace('BILLING_BANNER',cover.length?'/admin/invoices/cover.webp':'/billing/banner.svg').replace('HAS_SEAL',seal.length?'yes':'no')
const registerScript=(await readFile('worker/register.gs','utf8')).replaceAll('SHEET_ID_VALUE',book).replaceAll('FOLDER_ID_VALUE',folder).replaceAll('SHEET_TAB_VALUE',String(gid)).replaceAll('SERVER_ORIGIN_VALUE',origin)
await cp('public/billing','dist/client/billing',{recursive:true})
for(const [key,value] of Object.entries({coverWebp:cover.toString('base64'),sealWebp:seal.toString('base64'),billingHTML,registerScript,invoiceConfig:{book,folder,gid}})){
 await writeFile('dist/server/index.js','\nconst '+key+'='+JSON.stringify(value)+';\n',{flag:'a'})
}
await writeFile('dist/server/index.js',await readFile('worker/billing.js','utf8'),{flag:'a'})
