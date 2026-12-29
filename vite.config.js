import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
export default ({mode})=>({
 server:{proxy:{'/api':'http://127.0.0.1:5000'}},
 plugins:mode!=='pages'?[]:[{
  name:'velocity-offline',
  writeBundle({dir},bundle){
   const files=[...Object.keys(bundle),...readdirSync('public').filter(f=>!['road.png','grass.png','clouds.png','gravel.png'].includes(f))]
   const template=readFileSync('worker.js','utf8')
   const hash=createHash('sha256').update(template)
   for(const file of files.sort())hash.update(file).update(readFileSync(join(dir,file)))
   const version=hash.digest('hex').slice(0,16)
   writeFileSync(join(dir,'sw.js'),template.replace('__VERSION__',version).replace('__FILES__',JSON.stringify(files)))
   writeFileSync(join(dir,'.nojekyll'),'')
  }
 }]
})
