import React, {useState, useEffect, useRef, useContext} from 'react'
import icons from './icons.js'

export const Context=React.createContext(null)
export const useApp=()=>useContext(Context)
export const labels={home:'Dashboard',library:'My library',chat:'AI chat',notes:'Study notes',quiz:'Quizzes',flashcards:'Flashcards',analytics:'Analytics',profile:'Settings'}
export const navIcons={home:'LayoutDashboard',library:'LibraryBig',chat:'MessageSquareText',notes:'NotebookPen',quiz:'ListChecks',flashcards:'Layers',analytics:'ChartColumnIncreasing',profile:'Settings'}
export const tools={
 summary:['Summarize','AlignLeft','mint','Get a short overview'],
 notes:['Create notes','NotebookPen','violet','Extract key points'],
 quiz:['Take a quiz','ListChecks','orange','Test your knowledge'],
 flashcards:['Flashcards','Layers','blue','Practice recall']
}
export const clean=name=>name?.replace(/\.[^.]+$/,'')
export const unit=(doc,n)=>doc?.kind==='pdf'?(n?'Page '+n:doc.pages+' page'+(doc.pages===1?'':'s')):(n?'Section '+n:doc.pages+' section'+(doc.pages===1?'':'s'))
export function ago(s){
 let minutes=Math.max(0,Math.floor((Date.now()-Date.parse(s))/60000))
 if(minutes<1)return 'Just now'
 if(minutes<60)return minutes+' min ago'
 if(minutes<1440)return Math.floor(minutes/60)+'h ago'
 if(minutes<2880)return 'Yesterday'
 return new Date(s).toLocaleDateString('en-IN',{day:'numeric',month:'short'})
}
export async function api(path,body,method){
 const res=await fetch('/api/'+path,{method:method||(body?'POST':'GET'),...(body instanceof FormData?{body}:body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{})})
 const out=await res.json().catch(()=>({}))
 if(!res.ok){
   if(res.status===401&&!['me','login'].includes(path))window.dispatchEvent(new Event('expired'))
   throw Error(typeof out.detail==='string'?out.detail:out.detail?.[0]?.msg||'Could not complete that request. Please try again.')
 }
 return out
}
export function I({name,size=19,...props}){
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
   {icons[name]?.map(([tag,attrs],i)=>React.createElement(tag,{...attrs,key:i}))}</svg>
}
export function IconBtn({name,label,size=18, ...props}){
 return <button type="button" title={label} aria-label={label} className="iconBtn" {...props}><I name={name} size={size}/></button>
}
export function Brand(){return <div className="brand"><img src="/mark.svg" alt=""/><span>CiteBodh <b>AI</b></span></div>}
export function Spin(){return <I name="LoaderCircle" className="spin"/>}
export function Empty({icon,title,children,action,button}){
 return <div className="empty"><span className="tile mint"><I name={icon} size={26}/></span><h3>{title}</h3><p>{children}</p>{action&&<button className="primary" onClick={action}>{button}</button>}</div>
}
export function Modal({title,children,wide=false,close}){
 const ref=useRef()
 useEffect(()=>{let dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[])
 return <dialog ref={ref} className={wide?'wide':''} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
  <div className="modalBody"><div className="row modalHead"><h2 className="truncate">{title}</h2><IconBtn label="Close" name="X" onClick={close}/></div>{children}</div>
 </dialog>
}
export function FileIcon({kind}){
 return <span className={'fileIcon '+kind}><svg width="26" height="30" viewBox="0 0 26 30" fill="none"><path d="M4 18V4Q4 2 6 2H16L23 9V26Q23 28 21 28H6Q4 28 4 26V24M16 2V8Q16 9 17 9H23" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg><b>{kind==='docx'?'DOC':kind.toUpperCase()}</b></span>
}
export function Source({doc,page,quote,short=false}){
 const {docs,modal}=useApp()
 const d=docs.find(x=>x.id===doc)
 if(!d)return null
 return <button type="button" className="src" title={quote||d.name} onClick={()=>modal({type:'view',doc:d,page,quote})}>
  <I name="BookOpen" size={14}/>{!short&&<span className="truncate">{clean(d.name)}</span>}{unit(d,page)}</button>
}
export function PageHead({title,sub,children}){return <div className="row pageHead flex-wrap gap-3"><div><h1>{title}</h1><p>{sub}</p></div>{children}</div>}
