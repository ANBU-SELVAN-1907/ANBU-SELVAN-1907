// Public GitHub profile graphics. Node 22+, no runtime dependencies.
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const login = 'ANBU-SELVAN-1907'
const dayMs = 86400000
const json = path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
const fmt = d => new Date(d).toLocaleDateString('en-GB',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
const sum = xs => xs.reduce((a,b)=>a+b,0)
const xml = name => name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const api = 'https://api.github.com'
async function request(url, body) {
  const headers = {'User-Agent':'Anbu-profile-graphics'}
  if(url.startsWith(api+'/') && process.env.GH_TOKEN) headers.Authorization='Bearer '+process.env.GH_TOKEN
  for(let n=0;n<3;n++){
    try {
      const response = await fetch(url,{headers,signal:AbortSignal.timeout(20000),
        ...(body?{method:'POST',body:JSON.stringify(body)}:{})})
      if(!response.ok) throw new Error(url+' returned '+response.status)
      return url.startsWith(api+'/') ? await response.json() : await response.text()
    } catch(err) {
      if(n===2) throw err
      await new Promise(resolve=>setTimeout(resolve,1000*(n+1)))
    }
  }
}

// GitHub's public calendar is also the fallback if GraphQL is unavailable.
function calendarHTML(html) {
  const counts = new Map([...html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[0-9,]+) contributions? on /gi)]
    .map(([,key,value])=>[key,value==='No'?0:Number(value.replaceAll(',',''))]))
  const days=[]
  for (const [cell] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date=cell.match(/data-date="([^"]+)"/)[1]
    const count=counts.get(cell.match(/\bid="([^"]+)"/)[1])
    days.push({date,count})
  }
  return days.sort((a,b)=>a.date.localeCompare(b.date))
}
async function calendar(){
  if(process.env.GH_TOKEN) {
    try {
      const result = await request(api+'/graphql',{query:
        'query ($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date count:contributionCount}}}}}}',
        variables:{login}})
      const days=result.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
      if(days.length>=365) return days
    } catch { console.log('Using the public calendar fallback') }
  }
  return calendarHTML(await request('https://github.com/users/'+login+'/contributions'))
}
async function collect(){
  const profile = await request(api+'/users/'+login)
  const repos=[]
  for(let page=1;;page++){
    const batch=await request(api+'/users/'+login+'/repos?type=owner&per_page=100&page='+page)
    repos.push(...batch.filter(r=>r.private===false && r.visibility==='public'))
    if(batch.length<100) break
  }
  const languages=Object.create(null)
  for (const repo of repos) {
    if(repo.fork || !repo.language || repo.name===login) continue
    languages[repo.name]=await request(api+'/repos/'+login+'/'+encodeURIComponent(repo.name)+'/languages')
  }
  return {profile,repos,languages,days:await calendar()}
}
function streak(days) {
  let run=0, best=0, current=0
  days.forEach(({count},i)=>{
    run=count>0?run+1:0
    best=Math.max(run,best)
    // Today is still open. Yesterday's streak survives until the end of today.
    if(i<days.length-1 || count>0) current=run
  })
  return {current,best}
}
function metrics({profile,repos,languages,days}) {
  assert.equal(profile.login,login)
  assert.equal(profile.public_repos,repos.length)
  assert(days.length>=365 && days.length<=372)
  days.forEach(({count,date},i)=>{
    assert(Number.isSafeInteger(count)&&count>=0)
    if(i) assert.equal(Date.parse(date)-Date.parse(days[i-1].date),dayMs)
  })
  const bytes=new Map()
  Object.values(languages).forEach(row=>Object.entries(row).forEach(([k,v])=>bytes.set(k,(bytes.get(k)||0)+v)))
  const total=sum([...bytes.values()])
  assert(total>0)
  const langs=[...bytes.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,n])=>({name,part:n/total}))
  const year=days.slice(-365)
  const stars=sum(repos.filter(r=>!r.fork).map(r=>r.stargazers_count))
  return {date:year.at(-1).date,year,total:sum(year.map(d=>d.count)),active:year.filter(d=>d.count).length,
    followers:profile.followers,repos:repos.length,stars,langs,...streak(year)}
}

const bg='#12112d', ivory='#fff3d9',mint='#6affd8',orange='#ff9b70',pink='#ff83ae',muted='#c8c6e6'
const colors=[mint,orange,'#a7a1ff',pink,'#79ccff','#59597a']
const rect=(x,y,w,h,c,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+attrs+'/>'
const group=(data,attrs)=>'<g '+attrs+'>'+data+'</g>'
const text=(x,y,s,z,c=ivory,attrs='',weight=700)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-weight="'+weight+'" font-size="'+z+'" '+attrs+'>'+xml(String(s))+'</text>'
const mono='font-family="Consolas,monospace" letter-spacing="1"'
const right='text-anchor="end"'
function svg(title,h,style,body){
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="960" height="'+h+'" viewBox="0 0 960 '+h+'" font-family="Arial,Helvetica,sans-serif"><title>'+xml(title)+'</title>'+
    '<style>@media (prefers-reduced-motion:no-preference){'+style+'}</style>'+
    '<defs><linearGradient id="night" x2="1" y2=".35"><stop stop-color="#10102b"/><stop offset=".7" stop-color="#201b41"/><stop offset="1" stop-color="#30204a"/></linearGradient></defs>'+
    rect(0,0,960,h,'url(#night)')+body+'</svg>\n'
}
// Keep hand-written projects and other profile content outside the markers.
const begin = '<!-- newest-public:start -->'
const end = '<!-- newest-public:end -->'
function repositoryList(repos){
  const recent = repos.filter(r=>r.private===false && r.visibility==='public' && !r.fork &&
      r.name.toLowerCase()!==login.toLowerCase() && /^[a-zA-Z0-9_.-]+$/.test(r.name))
    .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at) || b.id-a.id)
    .slice(0,3)
  return recent.map(r=>{
    const name=r.name.length>49?r.name.slice(0,46)+'…':r.name
    const url='https://github.com/'+login+'/'+encodeURIComponent(r.name)
    const language=r.language?' · '+xml(r.language):''
    return '- [`'+name+'`]('+url+') · '+fmt(r.created_at)+language
  }).join('\n') || '[Browse all public repositories](https://github.com/'+login+'?tab=repositories)'
}
function withLatest(md,repos){
  const eol=md.includes('\r\n')?'\r\n':'\n'
  const a=md.indexOf(begin),b=md.indexOf(end)
  assert(a>=0 && b>a && a===md.lastIndexOf(begin) && b===md.lastIndexOf(end),'Check newest-public markers')
  return md.slice(0,a+begin.length)+eol+eol+repositoryList(repos).replaceAll('\n',eol)+eol+eol+md.slice(b)
}

// Twelve consecutive seven-day buckets, ending on the last calendar date.
function weekly(year){
  const last=year.slice(-84)
  return Array.from({length:12},(_,i)=>sum(last.slice(i*7,i*7+7).map(d=>d.count)))
}
function stats(m) {
  const weeks=weekly(m.year), peak=Math.max(1,...weeks)
  const style='@keyframes rise{from{transform:scaleY(0)}to{transform:scaleY(1)}}.bar{transform-box:fill-box;transform-origin:bottom;animation:rise .65s steps(10) both}'
  let body=rect(29,29,228,228,'#0d1028')
  body+=text(45,60,'LAST 12 WEEKS',17,mint,mono)
  body+=text(45,101,sum(weeks),35,ivory)+text(45,123,'contributions',18,muted,'',500)
  for(let j=0;j<4;j++)body+=rect(45,143+23*j,196,1,'#302958')
  weeks.forEach((value,i)=>{
    const x=46+16.5*i
    const n=value?Math.max(1,Math.round(13*value/peak)):0
    let column=rect(x,218,13,3,'#484169')
    for(let j=0;j<n;j++)column+=rect(x,215-j*6,13,5,j>10?ivory:j>7?orange:j>3?pink:'#9789ff')
    if(value)column+=rect(x,215-(n-1)*6,13,5,mint)
    body+=group(column,'class="bar" style="animation-delay:'+i*50+'ms"')
  })
  body+=text(45,243,fmt(m.year.at(-84).date).slice(0,-5),14,muted)+text(241,243,fmt(m.date).slice(0,-5),14,mint,right)
  for(let x of [26,258])for(let y of [26,258]){
    const c=x===y?mint:orange
    body+=rect(x===26?x:x-16,y,20,4,c)+rect(x,y===26?y:y-16,4,20,c)
  }
  body+=text(292,53,'GITHUB ACTIVITY',23,mint,mono)+text(928,53,fmt(m.date).toUpperCase(),18,muted,right+' '+mono)
  body+=rect(292,68,636,2,'#4e4068')
  const stats=[[m.total,'Contributions',ivory],[m.current,'Current streak',orange],[m.best,'Best streak',pink],[m.repos,'Public repos',ivory],[m.stars,'Stars earned',ivory],[m.followers,'Followers',ivory]]
  stats.forEach(([v,label,color],i)=>{
    const x=292+i%3*220,y=i<3?122:219
    const value=v.toLocaleString('en-US')
    body+=text(x,y,value,46,color)
    if(i===1||i===2)body+=text(x+value.length*26+8,y-2,v===1?'day':'days',21,color)
    body+=text(x,y+27,label,20,muted,'',500)
  })
  body+=rect(32,282,896,2,'#494066')+text(32,319,'TOP LANGUAGES',22,mint,mono)+text(928,319,'BY CODE SIZE',17,muted,right+' '+mono)
  let start=0
  m.langs.forEach(({part},i)=>{
    const end=start+part
    body+=rect(32+Math.round(start*896),338,Math.max(1,Math.round(end*896)-Math.round(start*896)-3),14,colors[i])
    start=end
  })
  body+=rect(32+Math.round(start*896),338,Math.round((1-start)*896),14,colors[5])
  const rows=[...m.langs,{name:'Other',part:1-start}]
  rows.forEach(({name,part},i)=>{
    const x=32+i%3*306,y=i<3?388:425
    const z=name.length>16?15:18
    body+=rect(x,y-13,12,12,colors[i])+text(x+22,y,name,z,ivory,name.length>19?'textLength="170" lengthAdjust="spacingAndGlyphs"':'')+
      text(x+274,y,(part*100).toFixed(1)+'%',18,muted,right)
  })
  return svg('Anbu Selvan T • '+m.total+' contributions in 365 days • '+m.current+' day streak • '+m.langs.map(l=>l.name).join(', '),452,style,body)
}
function snake(m){
  const start=new Date(m.year[0].date).getUTCDay()
  const palette=['#363454','#316c78','#31ad9d','#6affd8','#fff1a4']
  const peak=Math.max(1,...m.year.map(d=>d.count))
  const points=m.year.map(({date,count},i)=>({x:Math.floor((i+start)/7),y:(i+start)%7,date,count}))
  // Traverse every date exactly once in adjacent steps.
  const path=[],steps=new Map()
  for(let x=-14;x<0;x++) path.push([x,0])
  const bands=[7,9,7,8,8,7,7]
  let left=0
  for(const [b,width] of bands.entries()){
    for(let j=0;j<7;j++)for(let i=0;i<width;i++){
      const row=b%2?6-j:j,x=left+(j%2?width-1-i:i)
      steps.set(x+','+row,path.length)
      path.push([x,row])
    }
    left+=width
  }
  assert.equal(steps.size,371)
  for(let i=1;i<path.length;i++){
    assert.equal(Math.abs(path[i][0]-path[i-1][0])+Math.abs(path[i][1]-path[i-1][1]),1)
  }
  for(let x=53;x<69;x++) path.push([x,6])
  const pct=i=>(100*i/(path.length+50)).toFixed(4)+'%'
  const pos=([x,y])=>[31+17*x,93+17*y]
  const translate=p=>'translate('+pos(p)[0]+'px,'+pos(p)[1]+'px)'
  let css='@keyframes hunt{'+path.map((p,i)=>pct(i)+'{transform:'+translate(p)+'}').join('')+'100%{transform:'+translate(path.at(-1))+'}}'
  let body=text(30,38,'CONTRIBUTION SNAKE',23,mint,mono)+text(930,38,m.active+' ACTIVE DAYS',18,muted,right+' '+mono)
  let month=-1
  for(const p of points){
    const [x,y]=pos([p.x,p.y]),d=new Date(p.date)
    if(d.getUTCMonth()!==month){
      if(p.x<51&&(p.x>2||d.getUTCDate()<=10))body+=text(x,75,d.toLocaleString('en-US',{month:'short',timeZone:'UTC'}),16,muted)
      month=d.getUTCMonth()
    }
    body+=rect(x,y,13,13,palette[0])
    if(!p.count)continue
    const k=steps.get(p.x+','+p.y)
    const level=1+Math.round(3*Math.sqrt(p.count/peak))
    css+='@keyframes bite'+k+'{0%,'+pct(k-1)+'{opacity:1}'+pct(k)+',93%{opacity:0}99%,100%{opacity:1}}.d'+k+'{animation:bite'+k+' 24s linear infinite}'
    body+=rect(x,y,13,13,palette[level],'class="d'+k+'"')
  }
  body+='<defs><clipPath id="board"><rect x="24" y="84" width="912" height="135"/></clipPath></defs>'
  let segments=''
  for(let i=11;i>=0;i--){
    let size=i===0?19:i>9?9:i>6?11:15
    let off=(13-size)/2
    const color=i===0?ivory:i<5?orange:i<9?pink:'#b983ff'
    let dot=rect(off,off,size,size,color)
    if(i===0)dot+=rect(0,1,4,5,bg)+rect(9,1,4,5,bg)+rect(4,9,5,2,bg)
    else if(i<8)dot+=rect(off+3,off+2,size-6,2,'#ffd7a4')
    css+='.s'+i+'{animation:hunt 24s steps(1) '+((i-92)*24/(path.length+50)).toFixed(5)+'s infinite}'
    segments+=group(dot,'class="s'+i+'" transform="translate('+pos(path[92-i]).join(' ')+')"')
  }
  // Synchronize the food and body, starting with a visible snake in the first frame.
  css+='.food rect[class]{animation-delay:'+(-92*24/(path.length+50)).toFixed(5)+'s}'
  body=group(body,'class="food"')+group(segments,'clip-path="url(#board)"')
  body+=text(31,249,fmt(m.year[0].date)+'  –  '+fmt(m.date),17,muted,'',500)+text(728,249,'Less',16,muted)
  palette.forEach((c,i)=>body+=rect(774+i*21,235,14,14,c))
  body+=text(930,249,'More',16,muted,right)
  return svg('Contribution snake • '+m.active+' active days over the last 365 days',273,css,body)
}
if (process.argv.includes('--test')) {
  for (const [xs,current,best] of [[[1,2,0],2,2],[[1,0,0],0,1],[[1,0,3],1,1],[[0],0,0],[[1,2,3],3,3]]) {
    assert.deepEqual(streak(xs.map(count=>({count}))),{current,best})
  }
  const sample=(name,n)=>({name,created_at:'2026-01-0'+n+'T00:00:00Z',private:false,visibility:'public',id:n})
  const examples=[sample('old',1),sample('two',2),sample('three',3),sample('newest',4),
    {...sample('forked',5),fork:true},{...sample('hidden',6),private:true},sample(login,7)]
  const template='Welcome\n'+begin+'\n'+end+'\nMy projects'
  const md=withLatest(template,examples)
  assert.deepEqual([...md.matchAll(/\[`([^`]+)`\]/g)].map(m=>m[1]),['newest','three','two'])
  assert.equal(withLatest(md,examples),md)
  assert(md.startsWith('Welcome\n') && md.endsWith('\nMy projects'))
  const updated=withLatest(md,examples.concat(sample('new-release',8)))
  assert(updated.includes('new-release') && !updated.includes('`two`'))
  assert.throws(()=>withLatest('Missing markers',examples))
  assert.deepEqual(weekly(Array(100).fill({count:1})),Array(12).fill(7))
  console.log('Streak, date buckets, public repository filtering, creation and README checks passed')
} else {
  const local=process.argv[2]
  const data=local?{profile:json(local+'/profile-public.json'),repos:json(local+'/public-repos.json'),
    languages:json(local+'/lang.json'),days:calendarHTML(readFileSync(local+'/calendar.html','utf8'))}:await collect()
  const result=metrics(data)
  if(!local) assert(Math.abs(Date.parse(result.date)-Date.now())<2*dayMs,'Stale calendar')
  const {year,...summary}=result
  console.log(JSON.stringify(summary))
  const md=readFileSync('README.md','utf8')
  const next=withLatest(md,data.repos)
  if(md!==next) writeFileSync('README.md',next)
  writeFileSync('stats.svg',stats(result))
  writeFileSync('snake.svg',snake(result))
}
