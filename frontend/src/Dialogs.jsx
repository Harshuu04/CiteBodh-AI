import React, {useState,useRef,useEffect} from 'react'
import {useApp,api,Modal,FileIcon,I,IconBtn,tools,clean,ago,unit,Spin} from './common.jsx'

export default function Dialogs({config}){
 const {modal,history,refresh,go,docs,materials}=useApp()
 const {doc,type,kind}=config
 const [q,setQ]=useState(''),[title,change]=useState(clean(doc?.name)||''),[error,fail]=useState(''),[busy,wait]=useState(false)
 const close=()=>{if(!busy)modal(null)}
 const perform=async fn=>{if(busy)return;fail('');wait(true);try{await fn()}catch(e){fail(e.message)}finally{wait(false)}}
 const props={perform,busy,close}
 let name,body
 if(type==='upload'){name='Upload documents';body=<Upload {...props} fail={fail}/>}
 if(type==='view'){name=doc.name;body=<Viewer doc={doc} initial={config.page||1} quote={config.quote}/>}
 if(type==='make'){name={notes:'Create study notes',summary:'Summarize a document',quiz:'Create a quiz',flashcards:'Create flashcards'}[kind];body=<Make kind={kind} doc={doc} {...props}/>}
 if(type==='confirm'){name=config.title;body=<><p>{config.detail}</p><div className="foot"><button className="outline" onClick={close}>Cancel</button><button className="danger" disabled={busy} onClick={()=>perform(async()=>{await config.action();modal(null)})}>Delete</button></div></>}
 if(type==='rename'){name='Rename document';body=<form onSubmit={e=>{e.preventDefault();perform(async()=>{await api('documents/'+doc.id,{title},'PATCH');await refresh();modal(null)})}}>
   <label>Document name<input autoFocus maxLength={160} required value={title} onChange={e=>change(e.target.value)}/></label><div className="foot"><button className="primary" disabled={busy}>Save changes</button></div></form>}
 if(type==='actions'){
   name=doc.name
   body=<div className="optionList">
   <button onClick={()=>modal({type:'view',doc})}><I name="BookOpen"/>Open document</button>
   <button onClick={()=>go('chat',{docs:[doc.id]})}><I name="MessageSquareText"/>Ask a question</button>
   {Object.entries(tools).map(([k,[t,icon]])=><button key={k} onClick={()=>modal({type:'make',doc,kind:k})}><I name={icon}/>{t}</button>)}
   <hr/><button onClick={()=>modal({type:'rename',doc})}><I name="Pencil"/>Rename</button>
   <a href={'/api/documents/'+doc.id+'/file'} download><I name="Download"/>Download original</a>
   <button className="red" onClick={()=>modal({type:'confirm',title:'Delete document?',detail:'Deleting '+doc.name+' also removes its study sets, scores and conversations that use this source.',action:async()=>{await api('documents/'+doc.id,null,'DELETE');await refresh();go('library')}})}><I name="Trash2"/>Delete</button>
   </div>
 }
 if(type==='search'||type==='history'){
  name=type==='history'?'Chat history':'Search workspace'
  const match=txt=>txt.toLowerCase().includes(q.toLowerCase()),h=history.filter(t=>match(t.title)),d=type==='history'?[]:docs.filter(t=>match(t.name+' '+t.subject)),m=type==='history'?[]:materials.filter(t=>match(t.title+' '+t.kind))
  body=<><div className="textInput"><I name="Search" size={18}/><input placeholder={type==='history'?'Search conversations...':'Search documents, study sets and chats...'} aria-label="Search" autoFocus value={q} onChange={e=>setQ(e.target.value)}/></div>
  <div className="optionList searches">
   {d.length>0&&<h4>Documents</h4>}{d.map(item=><button key={item.id} onClick={()=>modal({type:'view',doc:item})}><I name="FileText"/><span className="truncate">{item.name}</span></button>)}
   {m.length>0&&<h4>Study sets</h4>}{m.map(item=><button key={item.id} onClick={()=>go(item.kind==='summary'?'notes':item.kind,{id:item.id})}><I name={tools[item.kind][1]}/><span className="truncate">{item.title}</span><small>{item.kind}</small></button>)}
   {h.length>0&&<h4>Conversations</h4>}{h.map(t=><div className="row" key={t.id}><button className="flex-1 min-w-0" onClick={()=>go('chat',{id:t.id})}><I name="MessageSquare"/><span className="truncate">{t.title}</span><small>{ago(t.updated)}</small></button>
   <IconBtn name="Trash2" label="Delete conversation" onClick={()=>modal({type:'confirm',title:'Delete conversation?',detail:'This will permanently delete this conversation and its citations.',action:async()=>{await api('history/'+t.id,null,'DELETE');await refresh();if(config.active===t.id)go('chat')}})}/></div>)}
   {!h.length&&!d.length&&!m.length&&<p>{q?'No results.':'Nothing here yet.'}</p>}
  </div></>
 }
 return <Modal title={name} close={close} wide={type==='view'}>{body}{error&&<p className="error" role="alert">{error}</p>}</Modal>
}

function Upload({busy,close,perform,fail}){
 const {refresh,modal,notify,go,docs,me}=useApp()
 const [files,load]=useState([]),[subject,change]=useState(''),[drag,over]=useState(false),[progress,status]=useState('')
 const input=useRef()
 function add(items){over(false);load(old=>[...old,...Array.from(items)]);fail('')}
 async function upload(){
  let left=[...files],skipped=0
  try{
   for(const file of files){
    if(file.size>25*1024*1024)throw Error(file.name+' is larger than 25 MB.')
    status('Reading '+file.name+'…')
    let data=new FormData();data.append('file',file);data.append('subject',subject.trim()||'General')
    const result=await api('upload',data)
    skipped+=result.blank_pages
    left=left.slice(1);load(left)
   }
  }finally{await refresh();status('')}
  modal(null);go('library');notify(skipped?skipped+' blank or unreadable pages skipped.':'Added to your library')
 }
 return <>
  <p>Upload a textbook, lecture slides or class notes.</p>
  <input ref={input} type="file" hidden multiple accept=".txt,.md,.pdf,.docx" onChange={e=>{add(e.target.files);e.target.value=''}}/>
  <button type="button" className={'drop '+(drag?'drag':'')} disabled={busy} onClick={()=>input.current.click()} onDragOver={e=>{e.preventDefault();over(true)}} onDragLeave={()=>over(false)} onDrop={e=>{e.preventDefault();if(!busy)add(e.dataTransfer.files)}}>
    <I name="CloudUpload" size={32}/><strong>Click to browse or drop files here</strong><small>PDF, DOCX, TXT or MD · 25 MB per file</small>
  </button>
  {files.map((file,i)=><div className="row gap-2" key={i}><span className="truncate">{file.name}</span><IconBtn label="Remove file" name="X" disabled={busy} onClick={()=>load(files.filter((_,j)=>i!==j))}/></div>)}
  <label>Subject<input list="subjects" placeholder="General" maxLength={60} value={subject} onChange={e=>change(e.target.value)}/><datalist id="subjects">{[...new Set(docs.map(d=>d.subject))].map(s=><option key={s}>{s}</option>)}</datalist></label>
  {me.demo===1&&<p className="hint">This demo is temporary. Create an account before uploading personal files.</p>}
  {progress&&<p className="hint">{progress}</p>}
  <div className="foot"><button className="outline" onClick={close}>Cancel</button><button className="primary" disabled={!files.length||busy} onClick={()=>perform(upload)}>{busy?<Spin/>:<I name="Upload" size={16}/>}Upload{files.length>1?' '+files.length+' files':''}</button></div>
 </>
}
function Make({doc,kind,perform,busy,close}){
 const {docs,go,refresh}=useApp(), [id,select]=useState(doc?.id||docs[0].id),[count,qty]=useState(5),[difficulty,level]=useState('Standard')
 const practice=['quiz','flashcards'].includes(kind)
 async function create(){
  const set=await api(kind==='notes'?'summary':kind,{document_id:id,detailed:kind==='notes',count,difficulty})
  await refresh();go(kind==='summary'?'notes':kind,{set})
 }
 return <form onSubmit={e=>{e.preventDefault();perform(create)}}>
  <label>Source document<select value={id} onChange={e=>select(e.target.value)}>{docs.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
  {practice&&<label>Number of {kind==='quiz'?'questions':'cards'}<select value={count} onChange={e=>qty(+e.target.value)}>{[3,5,10,15,20].map(n=><option key={n}>{n}</option>)}</select></label>}
  {kind==='quiz'&&<label>Difficulty<select value={difficulty} onChange={e=>level(e.target.value)}>{['Easy','Standard','Hard'].map(v=><option key={v}>{v}</option>)}</select></label>}
  <p className="hint">{practice?'Uses exact passages with missing terms. Short documents may produce fewer items.':'Extracts '+(kind==='summary'?'up to four central sentences':'up to twelve key points')+' with links to the source. You can edit and export the result.'}</p>
  <div className="foot"><button className="outline" type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy}>{busy?<Spin/>:<I name="Sparkles" size={16}/>}Generate</button></div>
 </form>
}
function Viewer({doc,initial,quote}){
 const {go}=useApp()
 const [page,jump]=useState(initial),[text,show]=useState(''),[reading,mode]=useState(doc.kind!=='pdf'),[bad,err]=useState(false)
 useEffect(()=>{let live=true;err(false);show('')
  if(reading)api('documents/'+doc.id+'/pages/'+page).then(r=>{if(live)show(r.text||'No text on this page.')}).catch(e=>{if(live)show(e.message)})
  return ()=>{live=false}
 },[page,reading])
 return <>
  <div className="row viewControls gap-2 flex-wrap">
   <div className="flex items-center gap-2"><IconBtn name="ChevronLeft" label="Previous page" disabled={page<=1} onClick={()=>jump(page-1)}/>{unit(doc,page)} of {doc.pages}<IconBtn name="ChevronRight" label="Next page" disabled={page>=doc.pages} onClick={()=>jump(page+1)}/></div>
   <div className="flex items-center gap-2">{doc.kind==='pdf'&&<button className="outline" onClick={()=>mode(!reading)}>{reading?'View PDF':'Read text'}</button>}
   <a className="iconBtn" title="Download original" href={'/api/documents/'+doc.id+'/file'} download><I name="Download"/></a>
   <button className="primary" onClick={()=>go('chat',{docs:[doc.id]})}>Ask AI</button></div>
  </div>
  {initial===page&&quote&&<blockquote>{quote}</blockquote>}
  <div className="paper" key={page}>{reading?<article>{text}</article>:bad?<p>This page could not be rendered. Choose Read text or download the original.</p>:<img alt={unit(doc,page)} onError={()=>err(true)} src={'/api/documents/'+doc.id+'/pages/'+page+'?image=true'}/>}</div>
 </>
}
