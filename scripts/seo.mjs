import fs from 'node:fs'
import {PRODUCTS_CATALOG,MANUFACTURING_STEPS} from '../src/data/companyData.ts'
import {leather} from '../src/data/leather.ts'
import {guides} from '../src/data/guides.ts'
import {BLOG_POSTS} from '../src/data/blogData.ts'
import {markets} from '../src/data/markets.ts'
const base=new URL(process.env.SITE_ORIGIN||'https://auraglobalindustries.com').origin
if(!base.startsWith('https://'))throw Error('SITE_ORIGIN must use HTTPS')
const brand='Aura Global Industries',caps='/images/aura-caps.webp',hide='/images/aura-leather.webp'
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const routes=new Map()
function add(path,title,desc,body=[],image=caps,type='WebPage',date){
 if(routes.has(path)||!title||!desc||!fs.existsSync('public'+image))throw Error('Check '+path+' '+image)
 routes.set(path,{title,desc,body,image,type,date})
}
add('/','Custom Caps & Private Label Leather Goods','Karachi manufacturer for US, Canadian and European brands. Order custom embroidered caps from 500 pieces or leather goods from 100. Ask for a sample.',[
 ['Custom headwear','Compare cotton baseball caps, snapbacks, trucker caps and uniform styles. Choose a fabric, closure and logo treatment.'],
 ['Leather goods','Explore leather jackets, bags, wallets and accessories. Send your design, colour and quantity for a sample quotation.']
])
add('/products/','Custom Cap Manufacturer for Bulk Orders','Compare baseball, snapback, trucker and dad caps for private labels. Choose embroidery, fabric and closures for wholesale orders from 500 pieces.',PRODUCTS_CATALOG.map(p=>[p.name,p.description]),caps,'CollectionPage')
add('/leather/','Private Label Leather Goods Manufacturer','Source custom leather jackets, travel bags, wallets and gifts. Explore 35 designs, request material samples and quote orders from 100 pieces.',leather.map(x=>[x.name,x.description+' '+x.options+'.']),hide,'CollectionPage')
add('/tactical-headwear/','Custom Tactical Caps & Uniform Headwear','Explore patch caps, drill caps, boonie hats and uniform headwear. Compare closures, fabrics and badge placement for your organisation.',[
 ['Uniform programmes','Share your fabric specification, unit colours and badge dimensions. Confirm the fit and patch position on a physical sample.'],
 ['Cap options','Review operator patch caps, security headwear and formal drill designs. Request a quote by style and quantity.']
])
add('/manufacturing/','Cap & Leather Manufacturing in Karachi','See how Aura plans samples, cuts panels, adds branding and inspects custom headwear and leather goods before packing for export.',MANUFACTURING_STEPS.map(s=>[s.title,s.shortDesc]))
add('/about/','About Our Karachi Cap & Leather Factory','Meet Aura Global Industries in Nazimabad, Karachi. Learn about our cap production, leather development, sampling and quality checks for bulk buyers.',[
 ['Working with our team','Start with an artwork file, material reference, target quantity and delivery city. Review a sample and agree on changes before approving the order.']
],hide,'AboutPage')
add('/contact/','Request a Wholesale Quote or Sample','Contact Aura Global Industries in Karachi for custom caps or leather goods. Share your artwork, order quantity and destination for a quotation.',[
 ['Factory inquiries','Email auraglobalindustries@gmail.com with your style, quantity per colour and expected delivery date.']
],caps,'ContactPage')
add('/sampling-ordering/','Custom Samples & Bulk Order Minimums','Plan a private label sample, review artwork and confirm production details. Bulk orders start at 500 caps or 100 leather pieces.',[
 ['Prepare your brief','Include a design reference, logo size, material, colour breakdown and delivery address.'],
 ['Approve the sample','Confirm sample charges and revisions. Retain the approved specifications and packing plan before bulk production.']
],hide)
add('/shipping-export/','Shipping Caps & Leather Goods from Pakistan','Plan a shipment from Karachi to the USA, Canada or Europe. Compare freight quotes, packing details, delivery responsibilities and arrival schedules.',[
 ['Destination details','Share a receiving address, postcode and date for your order. Ask how transit and production times are estimated.'],
 ['Compare quotations','Check the named delivery place and agree in writing who arranges freight, clearance and taxes.']
])
add('/blog/','Cap & Leather Buying Guides','Compare cap fabrics, logo techniques, leather samples and wholesale quotes. Read sourcing guides for buyers in the USA, Canada and Europe.',[],caps,'CollectionPage')
for(const p of BLOG_POSTS){
 const desc=p.excerpt.length<=161?p.excerpt:p.excerpt.slice(0,156).replace(/\s+\S*$/,'')+'…'
 add('/blog/'+p.id+'/',p.title,desc,p.sections.map(s=>[s.heading,...s.paragraphs]),p.image||caps,'Article',p.date)
}
const descriptions={
 'custom-caps-usa':'Ordering embroidered caps for a US event? Plan your sample, check logo placement, split cartons between venues and request a quote for 500 caps.',
 'private-label-canada':'A Canadian retail buying guide to custom caps and leather accessories. Prepare bilingual artwork, store allocations and a freight quote by postal code.',
 'wholesale-leather-europe':'Sourcing leather jackets or caps for European stores? Check measurements, finishes and logo samples, then compare regional packing and delivery options.',
 'private-label-cap-order-brief':'Write a private label cap brief with quantities by colour, artwork dimensions and a sample approval process for your next collection.',
 'compare-wholesale-cap-quotes':'Compare wholesale cap prices on equal terms. Separate sample fees, logo setup, packing and freight from the unit cost before ordering.'
}
for(const [id,g] of Object.entries(guides))add('/blog/'+id+'/',g.title,descriptions[id],g.body,id.includes('leather')?hide:caps,'Article')
const org={'@id':base+'/#organization'},site={'@id':base+'/#website'}
const anchor=(path,title=routes.get(path).title)=>`<a href="${path}">${esc(title)}</a>`
const articles=[...routes.keys()].filter(p=>p.startsWith('/blog/')&&p!='/blog/')
const regionLinks=Object.keys(markets).map(k=>'/blog/'+k+'/')
const gallery=(paths)=>paths.map(k=>anchor(k)).join(' · ')
const routeHeads={}
for(const [path,p] of routes){
 const url=base+path,img=base+encodeURI(p.image),article=p.type==='Article'
 const title=p.title+(p.title.length<=48?' | '+brand:' | Aura')
 const graph=[
 {...org,'@type':'Organization',name:brand,url:base+'/',logo:base+'/images/logo.png',email:'auraglobalindustries@gmail.com',address:{'@type':'PostalAddress',addressLocality:'Karachi',addressCountry:'PK'},areaServed:['United States','Canada','Europe','Australia']},
 {...site,'@type':'WebSite',name:brand,url:base+'/',publisher:org},
 {'@type':p.type,'@id':url+'#page',url,name:p.title,description:p.desc,image:img,inLanguage:'en',isPartOf:site,publisher:org,...article?{headline:p.title,author:org,mainEntityOfPage:url,datePublished:p.date}:{}}
 ]
 if(path!=='/'){
  const chain=['/',...article?['/blog/']:[],path]
  graph.push({'@type':'BreadcrumbList',itemListElement:chain.map((k,i)=>({'@type':'ListItem',position:i+1,name:i?routes.get(k).title:'Home',item:base+k}))})
 }
 if(['/products/','/leather/','/blog/'].includes(path)){
  const list=path==='/blog/'?articles.map(k=>({name:routes.get(k).title,url:base+k})):p.body.map(([name])=>({name}))
  graph.push({'@type':'ItemList',itemListElement:list.map((item,i)=>({'@type':'ListItem',position:i+1,...item}))})
 }
 const preload=path==='/'?[caps,hide]:article&&p.date&&BLOG_POSTS.find(b=>path==='/blog/'+b.id+'/'&&b.image)?[p.image]:[]
 const meta={'description':p.desc,'robots':'index,follow,max-image-preview:large','og:title':title,'og:description':p.desc,'og:site_name':brand,'og:image':img,'og:image:alt':p.title,'og:url':url,'og:type':article?'article':'website','twitter:card':'summary_large_image','twitter:title':title,'twitter:description':p.desc,'twitter:image':img}
 routeHeads[path]={title,meta,graph}
 const html=`<!doctype html>
<html lang="en" class="scroll-smooth"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="canonical" href="${url}">
${Object.entries(meta).map(([k,v])=>`<meta ${k.startsWith('og:')?'property':'name'}="${k}" content="${esc(v)}">`).join('\n')}
<link rel="icon" href="/images/logo.png">
<meta name="theme-color" content="#0a0a0a">
${preload.map(x=>`<link rel="preload" as="image" href="${encodeURI(x)}" fetchpriority="high">`).join('\n')}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800;900&amp;family=Outfit:wght@300;400;500;600;700;800&amp;family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&amp;display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>
<script src="https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js" defer></script>
<script type="module" src="/src/main.tsx"></script>
</head><body class="bg-[#0A0A0A] text-[#E5E5E5] antialiased selection:bg-[#F27D26] selection:text-white">
<div id="root"><main style="max-width:960px;margin:auto;padding:32px 5%;color:#eee;background:#0a0a0a;font:17px/1.6 system-ui">
<nav style="color:#dfbf69">${anchor('/','Aura Global Industries')} · ${anchor('/products/','Caps')} · ${anchor('/leather/','Leather')} · ${anchor('/blog/','Blog')} · ${anchor('/contact/','Contact')}</nav>
<h1 style="font:2rem Georgia">${esc(p.title)}</h1><p>${esc(p.desc)}</p>
${path==='/'?`<div style="display:flex"><a href="/products/"><img width="100%" src="${caps}" alt="Custom embroidered caps"></a><a href="/leather/"><img width="100%" src="${hide}" alt="Leather jacket, travel bag and wallet"></a></div>`:''}
${p.body.map(([heading,...paras])=>`<section><h2 style="font-size:1.25rem;margin-top:18px">${esc(heading)}</h2>${paras.map(t=>`<p>${esc(t)}</p>`).join('')}</section>`).join('\n')}
${path==='/blog/'?articles.map(k=>`<article><h2>${anchor(k)}</h2><p>${esc(routes.get(k).desc)}</p></article>`).join('\n'):''}
${['/','/shipping-export/','/sampling-ordering/'].includes(path)?`<h2>International buying guides</h2>${gallery(regionLinks)}`:''}
<p>${anchor('/contact/','Request a sample or quote')}</p>
<nav style="color:#dfbf69">${gallery(['/tactical-headwear/','/manufacturing/','/sampling-ordering/','/shipping-export/','/about/'])}</nav>
</main></div></body></html>
`
 fs.mkdirSync('.'+path,{recursive:true})
 fs.writeFileSync('.'+path+'index.html',html)
}
fs.writeFileSync('src/data/routeHeads.json',JSON.stringify(routeHeads,null,1)+'\n')
fs.writeFileSync('public/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...routes.keys()].map(p=>'<url><loc>'+base+p+'</loc></url>').join('\n')}
</urlset>\n`)
fs.writeFileSync('public/robots.txt',`User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /partner
Disallow: /inbox

Sitemap: ${base}/sitemap.xml
`)
console.log('SEO pages:',routes.size,base)
