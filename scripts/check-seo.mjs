import fs from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const root='dist/client'
const assetExists=p=>fs.existsSync(root+p)||fs.existsSync('public'+p)
const read=p=>fs.readFileSync(root+p,'utf8')
const urls=[...read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>new URL(x[1]))
const base=urls[0].origin
const paths=new Set(urls.map(u=>u.pathname))
const get=path=>worker.fetch(new Request(base+path),{})
const titles=new Set(),descriptions=new Set(),links=new Map()
assert.equal(paths.size,urls.length)
assert.equal(paths.size,fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('index.html')).length)
assert(read('/robots.txt').includes('Sitemap: '+base+'/sitemap.xml'))
for(const u of urls){
 const p=u.pathname
 assert.equal(u.origin,base)
 const res=await get(p)
 assert.equal(res.status,200)
 assert(!res.headers.has('x-robots-tag'))
 const html=await res.text()
 assert.equal(html,read(p+'index.html'))
 assert.equal((html.match(/<h1\b/g)||[]).length,1,p)
 for(const [re,values] of [[/<title>([^<]+)<\/title>/g,titles],[/<meta name="description" content="([^"]+)"/g,descriptions]]){
  const matches=[...html.matchAll(re)]
  assert.equal(matches.length,1,p)
  assert(!values.has(matches[0][1]),p)
  values.add(matches[0][1])
 }
 assert.equal((html.match(/rel="canonical"/g)||[]).length,1)
 assert(html.includes('rel="canonical" href="'+u.href+'"'))
 assert(html.includes('property="og:url" content="'+u.href+'"'))
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
 assert.equal(graph[2].url,u.href)
 assert(assetExists(decodeURIComponent(new URL(graph[2].image).pathname)))
 const targets=[...html.matchAll(/<a href="(\/[^"]*)"/g)].map(m=>m[1])
 links.set(p,targets)
 for(const href of targets)assert(paths.has(href),p+' -> '+href)
 for(const [_,path] of html.matchAll(/(?:src|href)="(\/(?:assets|images)\/[^"]+)"/g))assert(assetExists(decodeURIComponent(path)),path)
 const redirect=await get(p+'index.html')
 assert.equal(redirect.status,301)
 assert.equal(redirect.headers.get('location'),u.href)
}
const seen=new Set(['/'])
for(const p of seen)for(const to of links.get(p))seen.add(to)
assert.deepEqual(seen,paths)
assert.equal((await get('/missing-test/')).status,404)
for(const p of ['/admin/','/inbox/','/partner/?setup','/api/inquiries']){
 const r=await get(p)
 assert(r.headers.get('x-robots-tag')?.includes('noindex'))
 assert(!paths.has(p))
}
console.log(urls.length,'pages passed crawl, canonical, HTML, schema, asset, private route, redirect and sitemap checks.')
