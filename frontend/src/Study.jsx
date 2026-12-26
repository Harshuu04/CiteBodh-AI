import React, {useState,useEffect} from 'react'
import {useApp,api,I,IconBtn,Source,ago,labels,tools,Empty,Spin,PageHead} from './common.jsx'

export default function Study(){
 const {route,go,materials,docs,modal,run,refresh}=useApp()
 const kind=route.page
 const [set,open]=useState(route.set)
 const list=materials.filter(m=>m.kind===kind||(kind==='notes'&&m.kind==='summary'))
 useEffect(()=>{if(!set&&route.id)run(async()=>open(await api('materials/'+route.id)))},[])
 const create=k=>modal(docs.length?{type:'make',kind:k}:{type:'upload'})
 if(!set&&route.id)return <Spin/>
 if(!set)return <>
   <PageHead title={labels[kind]} sub={{notes:'Save key points and short summaries from your reading.',quiz:'Practice with multiple-choice questions from your documents.',flashcards:'Flip a card and mark what you remember.'}[kind]}>
    <div className="flex gap-2 flex-wrap">{kind==='notes'&&<button className="outline" onClick={()=>create('summary')}>Summarize</button>}
    <button className="primary" onClick={()=>create(kind)}><I name="Plus" size={17}/>{kind==='quiz'?'New quiz':kind==='notes'?'Create notes':'New deck'}</button></div>
   </PageHead>
   <div className="panel">
    {!list.length&&<Empty icon={tools[kind][1]} title={'No '+labels[kind].toLowerCase()+' yet'} button={docs.length?'Choose a document':'Upload material'} action={()=>create(kind)}>Start with a document from your library.</Empty>}
    {list.map(m=><div className="docRow" key={m.id}><button className="docMain" onClick={()=>go(kind,{id:m.id})}><span className={'tile '+tools[m.kind][2]}><I name={tools[m.kind][1]}/></span><div className="min-w-0"><strong className="truncate">{m.title}</strong><small>{m.kind==='summary'?'Summary':m.kind==='quiz'?'Practice quiz':labels[kind]} · {ago(m.created)}</small></div></button>
     <IconBtn label="Delete study set" name="Trash2" onClick={()=>modal({type:'confirm',title:'Delete this study set?',detail:'This also removes its saved results and reviews.',action:async()=>{await api('materials/'+m.id,null,'DELETE');await refresh()}})}/>
     <IconBtn label="Open study set" name="ChevronRight" onClick={()=>go(kind,{id:m.id})}/></div>)}
   </div></>
 return <div className="study"><button className="link" onClick={()=>go(kind)}><I name="ArrowLeft" size={16}/>{labels[kind]}</button>
  <PageHead title={set.title} sub={set.subject+' · '+(set.kind==='summary'?'Summary':kind==='quiz'?set.difficulty+' quiz':labels[kind])}/>
  {kind==='notes'?<Notes set={set} open={open}/>:kind==='quiz'?<Quiz set={set}/>:<Cards set={set}/>}</div>
}

function Notes({set,open}){
 const {run,notify}=useApp()
 const [editing,edit]=useState(false),[texts,change]=useState(set.items.map(i=>i.text))
 function download(){
  const blob=new Blob(['# '+set.title+'\n\n'+set.items.map(i=>'- '+i.text+' ('+set.name+', p./sec. '+i.page+')').join('\n\n')],{type:'text/markdown'})
  const a=document.createElement('a');a.download=set.title+'.md';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 function save(){run(async()=>{open(await api('materials/'+set.id,{texts},'PATCH'));edit(false);notify('Changes saved')})}
 return <section className="panel"><div className="row flex-wrap gap-2"><h2>{set.kind==='summary'?'Overview':'Key points'}{set.edited&&<small> · Edited</small>}</h2>
  <div className="flex gap-2">{editing?<><button className="outline" onClick={()=>{edit(false);change(set.items.map(i=>i.text))}}>Cancel</button><button className="primary" onClick={save}>Save</button></>:<>
   <button className="outline" onClick={()=>edit(true)}><I name="Pencil" size={15}/>Edit</button><button className="outline" onClick={download}><I name="Download" size={15}/>Export</button></>}</div></div>
  {set.items.map((item,i)=><div className="note" key={i}><b>{i+1}</b><div className="flex-1 min-w-0">{editing?<textarea aria-label={'Note '+(i+1)} maxLength={5000} value={texts[i]} onChange={e=>change(texts.map((t,j)=>i===j?e.target.value:t))}/>:item.text} <Source doc={set.doc} page={item.page} short/></div></div>)}
 </section>
}

function Quiz({set}){
 const {go,run,refresh}=useApp()
 const [at,jump]=useState(0),[choices,choose]=useState(set.items.map(()=>-1)),[result,score]=useState(null),[busy,wait]=useState(false)
 const n=set.items.length, q=set.items[at]
 function submit(){wait(true);run(async()=>{try{score(await api('quiz/'+set.id+'/submit',{choices}));await refresh()}finally{wait(false)}})}
 if(result)return <section className="panel">
  <div className="row flex-wrap gap-3"><h2>Score · {result.score}/{n} ({Math.round(result.score/n*100)}%)</h2><div className="flex gap-2"><button className="outline" onClick={()=>go('quiz',{id:set.id})}>Try again</button><button className="primary" onClick={()=>go('analytics')}>View analytics</button></div></div>
  {result.items.map((item,i)=><div className="note" key={i}><I name={choices[i]===item.correct?'CircleCheck':'CircleX'} color={choices[i]===item.correct?'green':'#c24d42'}/><div>
   <strong>{item.prompt}</strong><p>Your answer <b>{item.options[choices[i]]}</b> · Correct answer <b>{item.answer}</b></p><div>{item.explanation} <Source doc={set.doc} page={item.page} short/></div></div></div>)}</section>
 return <section className="panel exercise"><small>Question {at+1} of {n} · Complete the passage</small><div className="track"><div style={{width:(at+1)/n*100+'%'}}/></div>
   <h2>{q.prompt}</h2>{q.options.map((o,i)=><button key={o} aria-pressed={choices[at]===i} className={'option '+(choices[at]===i?'picked':'')} onClick={()=>choose(choices.map((a,j)=>j===at?i:a))}><b>{'ABCD'[i]}</b>{o}</button>)}
   <div className="row"><button className="outline" disabled={!at||busy} onClick={()=>jump(at-1)}>Previous</button>
   {at<n-1?<button className="primary" disabled={choices[at]===-1} onClick={()=>jump(at+1)}>Next question</button>:<button className="primary" disabled={busy||choices.includes(-1)} onClick={submit}>Submit quiz</button>}</div>
 </section>
}

function Cards({set}){
 const {run,refresh}=useApp()
 const [at,index]=useState(0),[flipped,flip]=useState(false),[known,mark]=useState(set.known||{}),[busy,wait]=useState(false)
 const n=set.items.length,item=set.items[at], learned=Object.values(known).filter(Boolean).length
 function jump(i){index(i);flip(false)}
 function review(value){
   wait(true);run(async()=>{try{
    await api('flashcards/'+set.id+'/review',{pos:at,known:value});mark({...known,[at]:Number(value)});jump(at+1);await refresh()
   }finally{wait(false)}})
 }
 if(at>=n)return <div className="panel"><Empty icon="Trophy" title={learned+' of '+n+' cards learned'} button="Review again" action={()=>jump(0)}>Review the deck again any time.</Empty></div>
 return <div className="panel exercise"><div className="row"><span>Card {at+1} of {n}</span><small>{learned} learned</small></div>
  <button className={'flip '+(flipped?'back':'')} onClick={()=>flip(!flipped)}><small>{flipped?'Answer':'Fill in the blank'}</small><h2>{flipped?item.answer:item.prompt}</h2>{flipped&&<p>{item.explanation}</p>}<small>Click to flip</small></button>
  <div className="row flex-wrap gap-2"><button className="outline" disabled={!at||busy} onClick={()=>jump(at-1)}>Previous</button>
  {flipped?<><Source doc={set.doc} page={item.page} short/><div className="flex gap-2"><button className="outline" disabled={busy} onClick={()=>review(false)}>Review again</button><button className="primary" disabled={busy} onClick={()=>review(true)}>Got it</button></div></>:<button className="primary" onClick={()=>flip(true)}>Show answer</button>}</div>
 </div>
}
