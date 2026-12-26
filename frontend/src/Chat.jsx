import React, {useState,useEffect,useRef} from 'react'
import {useApp,api,I,IconBtn,Source,clean,Empty,Spin} from './common.jsx'

export default function Chat(){
 const {route,me,docs,history,go,modal,refresh,run,notify}=useApp()
 const [thread,setThread]=useState(null),[q,query]=useState(''),[scope,select]=useState(route.docs||[])
 const [style,format]=useState('Standard'),[language,translate]=useState(me.language)
 const [pending,send]=useState(''),[error,fail]=useState(''),[choosing,choose]=useState(false)
 const end=useRef(),init=useRef(false),input=useRef()
 const selected=docs.filter(d=>scope.includes(d.id)),active=thread?.id||route.id
 const load=async id=>{const t=await api('history/'+id);setThread(t);select(t.scope)}
 async function ask(question){
   if(!question||pending)return
   fail('');query('');send(question)
   try{
    const out=await api('chat',{question,documents:scope,thread:active,style,language})
    await load(out.thread);await refresh()
   }catch(e){fail(e.message);query(question)}finally{send('')}
 }
 useEffect(()=>{
  if(init.current)return
  init.current=true
  if(route.id)run(()=>load(route.id))
  else if(route.question)ask(route.question)
  else input.current?.focus()
 },[])
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[thread,pending])
 if(!docs.length)return <div className="panel"><Empty title="Start a conversation" icon="MessageSquareText" button="Upload material" action={()=>modal({type:'upload'})}>Add a source so CiteBodh can answer with evidence.</Empty></div>
 function historyDialog(){
  modal({type:'history',active})
 }
 return <div className="chat">
  <div className="row chatHead gap-2">
   <h2 className="truncate">{thread?.title||'New conversation'}</h2>
   <div className="flex gap-2"><button className="outline" onClick={historyDialog}><I name="History" size={16}/>History</button><button className="primary" onClick={()=>go('chat')}><I name="Plus" size={17}/>New chat</button></div>
  </div>
  <div className="chatOptions">
   <button className="chip" disabled={!!active||!!pending} onClick={()=>choose(!choosing)} title={active?'Start a new chat to change documents':'Choose sources'}><I name="LibraryBig" size={16}/><span className="truncate">{selected.length===1?clean(selected[0].name):scope.length?scope.length+' documents':'All documents'}</span>{!active&&<I name="ChevronDown" size={15}/>}</button>
   <select aria-label="Answer style" value={style} onChange={e=>format(e.target.value)}><option value="Standard">Standard answer</option><option value="Concise">Concise answer</option><option value="Exam">Exam answer</option></select>
   {me.ai&&<select aria-label="Answer language" value={language} onChange={e=>translate(e.target.value)}>{me.languages.map(l=><option key={l}>{l}</option>)}</select>}
  </div>
  {choosing&&<div className="sources panel">
   <label><input type="checkbox" checked={!scope.length} onChange={()=>select([])}/>All documents</label>
   {docs.map(d=><label key={d.id}><input type="checkbox" checked={scope.includes(d.id)} onChange={e=>select(e.target.checked?[...scope,d.id]:scope.filter(id=>d.id!==id))}/>{d.name}</label>)}
   <button className="primary" onClick={()=>choose(false)}>Done</button>
  </div>}
  <div className="thread">
   {!active&&!pending&&<div className="intro"><span className="tile mint"><I name="Sparkles" size={25}/></span><h1>Ask your study materials</h1>
   <p>Each citation opens the supporting passage in its source.</p>
   <div className="suggestions">{[...(me.demo&&!scope.length&&docs.some(d=>d.name.startsWith('Machine Learning'))?['What is overfitting?','How does gradient descent work?']:[]),'Summarize the key points'].map(t=><button className="outline" key={t} onClick={()=>ask(t)}>{t}<I name="ArrowUpRight" size={16}/></button>)}</div></div>}
   {thread?.messages.map(m=>m.role==='user'?<div key={m.id} className="bubble">{m.body}</div>:<article className="answer" key={m.id}>
    <div className="byline"><img src="/mark.svg" width="24" alt=""/> CiteBodh AI <small>{m.engine}</small>
      <IconBtn label="Copy answer" name="Copy" size={15} onClick={()=>run(async()=>{await navigator.clipboard.writeText(m.body);notify('Copied answer')})}/></div>
    {m.body.split('\n\n').map((line,i)=><p key={i}>{line} {m.citations[i]&&<Source {...m.citations[i]}/>}</p>)}
   </article>)}
   {pending&&<><div className="bubble">{pending}</div><div className="byline"><Spin/> Reading selected sources…</div></>}
   {error&&<p className="error">{error}</p>}<div ref={end}/>
  </div>
  <form className="composer" onSubmit={e=>{e.preventDefault();ask(q.trim())}}>
   <div className="ask"><I name="Sparkles" size={21}/><input ref={input} maxLength={1600} placeholder="Ask a question..." aria-label="Your question" value={q} onChange={e=>query(e.target.value)}/><button className="send" disabled={!!pending||!q.trim()} aria-label="Send question"><I name="ArrowUp" size={20}/></button></div>
   <small>{me.ai?'Check claims against the linked sources. If the model is unavailable, source excerpts appear instead.':'Local mode returns excerpts in the original language. Enable Ollama for generated and translated answers.'}</small>
  </form>
 </div>
}
