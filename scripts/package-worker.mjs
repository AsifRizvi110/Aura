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
