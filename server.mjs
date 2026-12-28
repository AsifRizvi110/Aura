import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import {readFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import worker from './dist/server/index.js'
process.umask(0o077)
const data=process.env.DATA_DIR||'./data'
mkdirSync(data,{recursive:true})
const db=new DatabaseSync(path.join(data,'aura.sqlite'))
db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS migrations(file TEXT PRIMARY KEY)')
for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
 if(db.prepare('SELECT file FROM migrations WHERE file=?').get(file))continue
 db.exec('BEGIN IMMEDIATE')
 db.exec(readFileSync('drizzle/'+file,'utf8'))
 db.prepare('INSERT INTO migrations VALUES(?)').run(file)
 db.exec('COMMIT')
}
db.exec('CREATE TABLE IF NOT EXISTS invites (email TEXT PRIMARY KEY, digest TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL)')
const DB={
 checkInvite(email,digest,now){return Boolean(db.prepare('SELECT 1 FROM invites WHERE email=? AND digest=? AND expires>?').get(email,digest,now))},
 prepare(sql){const s=db.prepare(sql)
 const bind=(...params)=>({run:()=>({success:true,meta:s.run(...params)}),first:()=>s.get(...params),all:()=>({results:s.all(...params)})})
 return {bind,...bind()}
}}
if(process.argv[2]==='invite'){
 const email=(process.env.AURA_OWNERS||'owner1@example.test,owner2@example.test').toLowerCase().split(',').map(s=>s.trim())[Number(process.argv[3])-1]
 if(!email||!process.stdout.isTTY)throw Error('Use a private terminal. Run node server.mjs invite 1 or 2')
 if(db.prepare('SELECT password_hash FROM partner_locks WHERE email=?').get(email)?.password_hash)throw Error('Already activated')
 const key=randomBytes(24).toString('base64url')
 db.prepare('DELETE FROM partner_locks WHERE email=? AND password_hash IS NULL').run(email)
 db.prepare('INSERT OR REPLACE INTO invites VALUES(?,?,?)').run(email,createHash('sha256').update(key).digest('base64'),Date.now()+1800000)
 console.log(email,'Private activation code for 30 minutes',key)
 process.exit(0)
}
const port=Number(process.env.PORT||3000)
const base=process.env.PUBLIC_ORIGIN||'http://localhost:'+port
if(new URL(base).origin!==base||(!base.startsWith('https://')&&base!=='http://localhost:'+port))throw Error('Set PUBLIC_ORIGIN to your HTTPS origin without a trailing slash')
const root=path.resolve('public'), built=path.resolve('dist/client')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.mp4':'video/mp4','.woff2':'font/woff2','.ico':'image/x-icon','.txt':'text/plain','.xml':'application/xml','.json':'application/json'}
const ASSETS={async fetch(req){
 const relative='.'+decodeURIComponent(new URL(req.url).pathname)
 const asset=path.resolve(root,relative), output=path.resolve(built,relative)
 if(!asset.startsWith(root+path.sep)||!output.startsWith(built+path.sep))return new Response('Not found',{status:404})
 const file=existsSync(output)?output:asset
 const type=types[path.extname(file).toLowerCase()]
 if(!type||!existsSync(file))return new Response('Not found',{status:404})
 return new Response(await readFile(file),{headers:{'Content-Type':type}})
}}
createServer(async(req,res)=>{
 try{
  if(!['GET','HEAD','POST'].includes(req.method)||!req.url.startsWith('/')){res.writeHead(405);return res.end()}
  const chunks=[]
  const limit=new URL(req.url,base).pathname==='/admin/invoices/save'?2000000:65536
  let size=0
  for await(const c of req){size+=c.length;if(size>limit){res.writeHead(413);return res.end()}chunks.push(c)}
  const input=new Request(base+req.url,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(chunks):undefined})
  const result=await worker.fetch(input,{...process.env,DB,ASSETS},{waitUntil(task){task.catch(()=>{})}})
  res.writeHead(result.status,{'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',...Object.fromEntries(result.headers)})
  res.end(Buffer.from(await result.arrayBuffer()))
 }catch{res.writeHead(400);res.end('Invalid request')}
}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Aura running at',base))
