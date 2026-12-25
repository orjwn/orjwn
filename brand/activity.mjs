import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import type from 'opentype.js'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const tokens=JSON.parse(fs.readFileSync('design-tokens.json'))
const {midnight,white,lavender,deepPurple}=tokens
const palette=tokens.activity.levels.map(key=>tokens[key])
assert(palette.every(c=>/^#[0-9a-f]{6}$/i.test(c)))
const levels=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE']
const query=`query($after:String){
 user(login:"orjwn"){
  contributionsCollection {contributionCalendar { totalContributions weeks {
   contributionDays {date contributionCount contributionLevel}
  }}}
  repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false){
   pageInfo{hasNextPage endCursor}
   nodes{name stargazerCount languages(first:100){totalSize pageInfo{hasNextPage} edges{size node{name}}}}
  }
 }
}`
let calendar,after
const projects=[]
do {
 const args=['api','graphql','-f','query='+query]
 if(after)args.push('-f','after='+after)
 const result=JSON.parse(execFileSync('gh',args,{encoding:'utf8'}))
 assert(!result.errors)
 const user=result.data.user
 calendar??=user.contributionsCollection.contributionCalendar
 const repos=user.repositories
 projects.push(...repos.nodes.filter(r=>r.name!=='orjwn'))
 after=repos.pageInfo.hasNextPage?repos.pageInfo.endCursor:null
}while(after)
const weeks=calendar.weeks.map(w=>w.contributionDays)
const days=weeks.flat()
assert(days.length>=365 && days.length<=378)
days.forEach((d,i)=>{
 assert(levels.includes(d.contributionLevel)&&Number.isInteger(d.contributionCount)&&d.contributionCount>=0)
 if(i)assert.equal(Date.parse(d.date)-Date.parse(days[i-1].date),86400000)
})
assert.equal(days.reduce((s,d)=>s+d.contributionCount,0),calendar.totalContributions)
const lang=new Map()
let total=0,stars=0
for(const r of projects){
 assert(!r.languages.pageInfo.hasNextPage)
 total+=r.languages.totalSize
 stars+=r.stargazerCount
 for(const {size,node} of r.languages.edges)lang.set(node.name,(lang.get(node.name)||0)+size)
}
assert(total>0&&total===[...lang.values()].reduce((a,b)=>a+b,0))
const langs=[...lang].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,4)
const font=n=>type.loadSync('fonts/'+n+'.woff')
const heading=font('space-grotesk'),body=font('inter'),mono=font('jetbrains-mono')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function text(x,y,size,s,color=lavender,f=body,max=1100){
 s=String(s)
 const path=f.getPath(s,x,y,Math.min(size,max/f.getAdvanceWidth(s,1))).toPathData(1)
 return `<path fill="${color}" d="${path}"/>`
}
const rect=(x,y,w,h,c,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
function save(name,w,h,title,content){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" role="img" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>${escape(title)}</title>
<rect x="1" y="1" width="${w-2}" height="${h-2}" rx="20" fill="${midnight}" stroke="${palette[1]}" stroke-width="2"/>
${content}
</svg>\n`
 fs.writeFileSync('activity/'+name+'.svg',svg)
}
const date=s=>new Date(s).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const range=date(days[0].date)+' – '+date(days.at(-1).date)
const count=calendar.totalContributions+' contributions'
const active=days.filter(d=>d.contributionCount>0).length
const pct=n=>(100*n/total).toFixed(1)+'%'
for(const mobile of [false,true]){
 const w=mobile?624:1120,cols=mobile?Math.ceil(weeks.length/2):weeks.length
 const step=Math.floor((w-98)/cols),suffix=mobile?'-mobile':''
 let graph=text(28,48,32,count,white,heading)+text(mobile?29:w-328,mobile?82:46,19,range,lavender,mono,300)
 const bottom=mobile?494:260
 for(let start=0;start<weeks.length;start+=cols){
  const y=(mobile?137:102)+(start?199:0)
  let last=-4
  weeks.slice(start,start+cols).forEach((week,j)=>{
   const x=76+j*step
   if(((!j&&!weeks.slice(start+1,start+3).flat().some(d=>d.date.endsWith('-01')))||week.some(d=>d.date.endsWith('-01')))&&j-last>=3&&x<w-51){
    graph+=text(x,y-13,17,date(week.at(-1).date).split(' ')[1].slice(0,3),lavender,mono)
    last=j
   }
   for(const d of week){
    const row=new Date(d.date).getUTCDay()
    graph+='<g><title>'+d.date+' · '+d.contributionCount+'</title>'+rect(x,y+row*step,step-3,step-3,palette[levels.indexOf(d.contributionLevel)])+'</g>\n'
   }
  })
  for(const [i,label] of [[1,'Mon'],[3,'Wed'],[5,'Fri']])graph+=text(27,y+i*step+14,16,label,lavender,mono)
 }
 graph+=text(28,bottom+21,19,active+' active days')+text(w-243,bottom+21,17,'Less')
 palette.forEach((c,i)=>graph+=rect(w-195+22*i,bottom+6,17,17,c))
 graph+=text(w-78,bottom+21,17,'More')
 save('calendar'+suffix,w,bottom+46,count+' · '+range+' · '+active+' active days',graph)
 const stats=projects.length+' public projects · '+stars+(stars===1?' star':' stars')
 let card=text(28,44,27,'Top languages',white,heading)+text(mobile?28:w-410,mobile?79:43,19,stats,lavender,mono,375)
 langs.forEach(([name,n],i)=>{
  const width=mobile?285:269,x=28+(i%(mobile?2:4))*width,y=(mobile?126:90)+(mobile?Math.floor(i/2)*72:0)
  card+=text(x,y,21,name,white,body,150)+text(x+width-106,y,18,pct(n),lavender,mono)+rect(x,y+14,width-28,8,deepPurple)+rect(x,y+14,(width-28)*n/total,8,lavender)
 })
 card+=text(28,mobile?261:154,17,'By code bytes · excludes forks and profile repository',lavender,body,w-56)
 save('languages'+suffix,w,mobile?286:179,stats+' · '+langs.map(([l,n])=>l+' '+pct(n)).join(', '),card)
}
console.log(count,range,active,'active days',projects.length,'projects',stars,'stars',langs.map(([l,n])=>l+' '+pct(n)))

