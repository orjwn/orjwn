import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import type from 'opentype.js'
import {chromium} from 'playwright-core'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8'), write=fs.writeFileSync
const tokens=JSON.parse(read('design-tokens.json'))
const [heading,body,label]=['space-grotesk','inter','jetbrains-mono'].map(n=>type.loadSync('fonts/'+n+'.woff'))
const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function line(font,t,x,y,size,max,color,tracking=0){
 if([...t].some(c=>!font.charToGlyphIndex(c)))throw Error('Unsupported glyph in '+t)
 const opts={letterSpacing:tracking}
 const sz=Math.min(size,max/font.getAdvanceWidth(t,1,opts))
 if(sz<size*.61)throw Error('Shorten '+t)
 return '<path fill="'+color+'" d="'+font.getPath(t,x,y,sz,opts).toPathData(2)+'"/>'
}
const args=process.argv.slice(2)
if(args[0]!=='--all' && (args.length!==3||!/^\d{1,4}$/.test(args[0])||args.slice(1).some(x=>!x.trim())))throw Error('Use node generate.mjs 07 "Title" "Subtitle"')
const jobs=args[0]==='--all'?JSON.parse(read('projects.json')):[args]
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
for(const [num,title,sub] of jobs){
 const id=num.padStart(2,'0')
 if(!/^(profile|\d+)$/.test(id))throw Error(id)
 const data={...tokens,OA:'data:image/jpeg;base64,'+fs.readFileSync('logos/oa.jpg').toString('base64'),ALT:xml(title+' — '+sub),
 TYPE:line(label,'ORJWN / '+(id==='profile'?'PROFILE':id),318,155,26,1090,tokens.lavender,.14)+line(heading,title,316,250,83,1100,tokens.white,-.045)+line(body,sub,320,309,32,1110,'#CBB6FA',.012)}
 for(const [kind,folder] of [['header','headers'],['social','social-previews'],['slide','demo']]){
 const [W,H]=tokens[kind],HEIGHT=1500*H/W
 const values={...data,W,H,HEIGHT,Y:(HEIGHT-500)/2}
 const svg=read('templates/'+(kind==='header'?'header':'cover')+'.svg').replace(/{{(\w+)}}/g,(_,k)=>values[k])
 const stem=folder+'/'+id
 if(kind!=='social')write(stem+'.svg',svg)
 if(kind==='slide')continue
 await page.setViewportSize({width:W,height:H})
 await page.setContent('<style>body{margin:0}</style>'+svg)
 await page.evaluate(()=>Promise.all([...document.querySelectorAll('image')].map(i=>{const a=new Image();a.src=i.href.baseVal;return a.decode()})))
 await page.screenshot({path:stem+'.png'})
 }
}
}finally{await browser.close()}
