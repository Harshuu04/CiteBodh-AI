import React, {useState} from 'react'
import Chart from './Chart.jsx'
import {useApp,I,IconBtn,Empty,FileIcon,PageHead,tools,clean,unit,ago,api} from './common.jsx'

export function DocRow({doc,compact=false}){
 const {modal,go,me,run,notify}=useApp()
 return <div className="docRow">
  <button className="docMain" onClick={()=>modal({type:'view',doc})}>
   <FileIcon kind={doc.kind}/><div className="min-w-0"><strong className="truncate">{doc.name}</strong>
   <small>{doc.subject} <span>·</span> {unit(doc)}{me.ai&&!compact&&<> · {doc.indexed?'Indexed':'Keywords only'}</>}</small></div>
  </button>
  <span className="ago">{ago(doc.created)}</span>
  {me.ai&&!doc.indexed&&!compact&&<IconBtn label="Retry indexing" name="RefreshCw" onClick={()=>run(async()=>{await api('documents/'+doc.id+'/index',{});notify('Indexing requested')})}/>}
  <IconBtn name="MessageSquare" label={'Chat with '+doc.name} onClick={()=>go('chat',{docs:[doc.id]})}/>
  <IconBtn name="Ellipsis" label={'Actions for '+doc.name} onClick={()=>modal({type:'actions',doc})}/>
 </div>
}
export function Library(){
 const {docs,modal}=useApp()
 const [q,query]=useState(''),[subject,filter]=useState(''),[order,sort]=useState('new')
 let filtered=docs.filter(d=>(!subject||subject===d.subject)&&d.name.toLowerCase().includes(q.toLowerCase()))
 if(order==='name') filtered.sort((a,b)=>a.name.localeCompare(b.name))
 if(order==='old')filtered.reverse()
 return <><PageHead title="My library" sub={docs.length+' document'+(docs.length===1?'':'s')+' in your workspace'}/>
 <div className="panel">
  <div className="filters"><div className="textInput flex-1"><I name="Search" size={17}/><input aria-label="Filter documents" placeholder="Find a document..." value={q} onChange={e=>query(e.target.value)}/></div>
   <select aria-label="Filter by subject" value={subject} onChange={e=>filter(e.target.value)}><option value="">All subjects</option>{[...new Set(docs.map(d=>d.subject))].map(s=><option key={s}>{s}</option>)}</select>
   <select aria-label="Sort documents" value={order} onChange={e=>sort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option><option value="name">Name A–Z</option></select></div>
  {filtered.map(d=><DocRow key={d.id} doc={d}/>)}
  {!filtered.length&&<Empty icon="LibraryBig" title={docs.length?'No matches':'Add your first document'} action={()=>modal({type:'upload'})} button="Upload material">{docs.length?'Try another name or subject.':'PDF, DOCX, TXT and Markdown are supported.'}</Empty>}
 </div></>
}

function Activity(){
 const {stats}=useApp()
 const [period,change]=useState('recent')
 const days=stats.days.slice(period==='recent'?7:0,period==='recent'?14:7).map(d=>({...d,label:new Date(d.date+'T12:00:00').toLocaleDateString('en',{weekday:'short'})}))
 const max=Math.max(4,Math.ceil(Math.max(...days.map(d=>d.count))/4)*4)
 return <div className="panel activity">
  <div className="row"><h2>Study activity</h2><label className="range"><select aria-label="Activity period" value={period} onChange={e=>change(e.target.value)}><option value="recent">Last 7 days</option><option value="older">Prior 7 days</option></select><I name="ChevronDown" size={14}/></label></div>
  <div className="chartCaption"><b>{days.reduce((s,r)=>s+r.count,0)}</b> study activities</div>
  <Chart days={days} max={max}/>
  <div className="streak"><span><I name="Flame" size={19} fill="#ffb453" stroke="#ef802d"/></span><b>{stats.streak}-day streak</b><span>{stats.streak?'Keep it up!':'Start today'}</span></div>
 </div>
}
function Recommendation(){
 const {go,stats,docs,modal}=useApp(), weakest=stats.subjects[0]
 const d=docs.find(x=>x.id===weakest?.doc)||docs[0]
 if(!d)return null
 const percent=weakest&&Math.round(weakest.score/weakest.total*100)
 return <div className="suggest row gap-3"><div className="flex items-center gap-3"><span className="tile mint"><I name="Lightbulb" size={22}/></span><div><strong>{weakest?'Review '+weakest.subject:'Practice '+clean(d.name)}</strong>
 <p>{weakest?'Your lowest subject score is '+percent+'%. Try a new quiz to reinforce this topic.':'Take a quiz to unlock personalized study recommendations.'}</p></div></div>
 <button className="link" onClick={()=>modal({type:'make',kind:'quiz',doc:d})}>Start quiz <I name="ArrowRight" size={16}/></button></div>
}
export function Dashboard(){
 const {go,modal,docs}=useApp()
 const [q,query]=useState('')
 return <div className="dash"><section className="hero">
   <div className="art"><img src="/books.png" alt=""/></div>
   <div className="heroCopy"><h1>What are we learning today?</h1>
    <p>Ask a question and get answers with citations from your documents.</p>
    <form className="ask" onSubmit={e=>{e.preventDefault();if(!docs.length)modal({type:'upload'});else go('chat',{question:q.trim()})}}>
     <I name="Sparkles" size={22}/><input maxLength={1600} value={q} onChange={e=>query(e.target.value)} aria-label="Ask your documents" placeholder="Ask anything about your materials..."/>
     <button aria-label="Ask CiteBodh AI" className="send"><I name="ArrowUp" size={21} strokeWidth={2.2}/></button>
    </form>
   </div>
  </section>
  <section className="quick"><h2>Quick actions</h2>
   <div className="actions">{Object.entries(tools).map(([id,[title,icon,color,subtitle]])=><button key={id} className="action" onClick={()=>modal(docs.length?{type:'make',kind:id}:{type:'upload'})}>
    <span className={'tile '+color}><I name={icon} size={22}/></span><div><strong>{title}</strong><small>{subtitle}</small></div><I name="ArrowUpRight" size={16}/></button>)}</div>
  </section>
  <div className="overview">
   <div className="panel recent"><div className="row"><h2>Recent documents</h2><button className="link" onClick={()=>go('library')}>View all <I name="ArrowRight" size={15}/></button></div>
    {docs.slice(0,4).map(doc=><DocRow key={doc.id} doc={doc} compact/>)}
    {!docs.length&&<Empty title="Your library is ready" icon="BookOpen" action={()=>modal({type:'upload'})} button="Upload a document">Add study material to start asking questions.</Empty>}
   </div>
   <Activity/>
  </div>
  <Recommendation/>
 </div>
}
export function Analytics(){
 const {stats,go,docs}=useApp()
 return <><PageHead title="Learning analytics" sub="Track practice results and choose what to review next."/>
 <div className="actions metrics">{[['Questions asked',stats.totals.chat||0],['Quizzes taken',stats.attempts],['Quiz accuracy',stats.average===null?'—':stats.average+'%'],['Cards learned',stats.cards.known+' / '+stats.cards.total]].map(([t,n])=><div className="panel" key={t}><small>{t}</small><h1>{n}</h1></div>)}</div>
 <div className="overview"><section className="panel"><h2>Scores by subject</h2>
 {stats.subjects.map(s=><div key={s.subject} className="subject"><div className="row"><b>{s.subject}</b><small>{s.score} of {s.total} correct</small></div><div className="track"><div style={{width:100*s.score/s.total+'%'}}/></div></div>)}
 {!stats.subjects.length&&<Empty icon="ListChecks" title="No quiz results yet" button="Go to quizzes" action={()=>go('quiz')}>Your scores will appear here.</Empty>}</section><Activity/></div>
 <Recommendation/>
 {stats.results.length>0&&<div className="panel"><h2>Recent attempts</h2>{stats.results.map((r,i)=><div className="resultLine" key={i}><button className="truncate" onClick={()=>go('quiz',{id:r.material})}>{clean(r.name)}</button><small>{ago(r.created)}</small><b>{r.score}/{r.total}</b></div>)}</div>}</>
}
