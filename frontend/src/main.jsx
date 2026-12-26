import React, {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Context,useApp,api,Brand,IconBtn,I,Spin,labels,navIcons,PageHead} from './common.jsx'
import {Dashboard,Library,Analytics} from './Dashboard.jsx'
import Chat from './Chat.jsx'
import Dialogs from './Dialogs.jsx'
import Study from './Study.jsx'
import './style.css'

function Auth({mode,start,demo,back,onSuccess}){
 const [name,change]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,fail]=useState(''),[busy,wait]=useState(false)
 const signup=mode==='register'
 async function enter(action){
  wait(true);fail('')
  try{await api(action,action==='demo'?{}:{name,email,password});await onSuccess()}catch(e){fail(e.message)}finally{wait(false)}
 }
 return <div className="auth"><header><Brand/>{back&&<button className="link" onClick={back}><I name="ArrowLeft" size={16}/>Back to demo</button>}</header>
  <div className="authMain">
   <section><img src="/books.png" alt=""/><h1>Study with the source in sight.</h1>
    <p>Ask questions across your reading, check the original pages and turn your notes into practice quizzes and flashcards.</p>
   </section>
   <div className="login panel"><h1>{signup?'Create your account':'Welcome back'}</h1>
    <p>{signup?'Start with a new private library. Demo files stay separate.':'Sign in to your CiteBodh AI workspace.'}</p>
    <form onSubmit={e=>{e.preventDefault();enter(mode)}}>
     {signup&&<label>Full name<input autoComplete="name" required maxLength={64} value={name} onChange={e=>change(e.target.value)}/></label>}
     <label>Email<input autoComplete="email" type="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
     <label>Password<input type="password" autoComplete={signup?'new-password':'current-password'} minLength={8} maxLength={200} placeholder="At least 8 characters" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
     {error&&<p className="error" role="alert">{error}</p>}
     <button className="primary w-full" disabled={busy}>{busy&&<Spin/>}{signup?'Create account':'Sign in'}</button>
    </form>
    <p>{signup?'Already registered?':'New to CiteBodh AI?'} <button className="link" onClick={()=>{fail('');start(signup?'login':'register')}}>{signup?'Sign in':'Create account'}</button></p>
    {demo&&!back&&<button className="outline w-full" disabled={busy} onClick={()=>enter('demo')}>Explore demo workspace</button>}
   </div>
  </div></div>
}
function Profile(){
 const {me,refresh,notify,run,logout,start}=useApp()
 const [name,change]=useState(me.name), [language,select]=useState(me.language)
 return <><PageHead title="Settings" sub="Manage your profile and study preferences."/>
 <div className="panel preferences">
  <h2>Profile</h2>
  <form onSubmit={e=>{e.preventDefault();run(async()=>{await api('me',{name,language},'PATCH');await refresh();notify('Profile updated')})}}>
   <label>Name<input required maxLength={64} value={name} onChange={e=>change(e.target.value)}/></label>
   <label>Email<input disabled value={me.email||'Demo workspace'}/></label>
   {me.ai&&<label>Preferred answer language<select value={language} onChange={e=>select(e.target.value)}>{me.languages.map(l=><option key={l}>{l}</option>)}</select></label>}
   <button className="primary">Save changes</button>
  </form>
  <hr/><h2>Study engine</h2>
  <p>{me.ai?'Ollama is enabled with '+me.model+'. Answers use indexed passages where available. Each response shows which engine ran.':'Local mode ranks passages with BM25 and quotes your sources directly. To enable semantic search, generated answers and translation, start the Ollama configuration described in the setup guide.'}</p>
  <p>Scanned PDF support · {me.ocr?'Tesseract detected':'Install Tesseract to enable OCR'}</p>
  <hr/>{me.demo===1?<><h2>Demo workspace</h2><p>This temporary session includes example documents, activity and scores. Create a private account for your own study history.</p>
  <div className="flex gap-2 flex-wrap"><button className="primary" onClick={()=>start('register')}>Create account</button><button className="outline" onClick={()=>start('login')}>Sign in</button><button className="outline" onClick={logout}>Leave demo</button></div></>:<button className="outline" onClick={logout}><I name="LogOut" size={16}/>Sign out</button>}
 </div></>
}
function Sidebar(){
 const {me,go,route,start,logout,openMenu}=useApp()
 function nav(id){return <button key={id} className={'nav '+(route.page===id?'selected':'')} aria-current={route.page===id?'page':undefined} onClick={()=>go(id)}><I name={navIcons[id]} size={20}/>{labels[id]}</button>}
 return <aside>
  <div className="brandRow"><button onClick={()=>go('home')}><Brand/></button><span className="mobile"><IconBtn label="Close menu" name="X" onClick={()=>openMenu(false)}/></span></div>
  <nav><h4>Workspace</h4>{['home','library','chat'].map(nav)}
   <h4>Study tools</h4>{['notes','quiz','flashcards','analytics'].map(nav)}</nav>
  <div className="spacer"/>
  {me.demo===1&&<div className="demoArea"><div className="flex items-center gap-2"><I name="GraduationCap" size={19}/><b>Demo workspace</b></div><p>Exploring sample data? Save your own work with an account.</p>
   <button className="outline w-full" onClick={()=>start('register')}>Create account</button>
  </div>}
  {nav('profile')}
  <div className="profile">
   <button className="profileMain" onClick={()=>go('profile')}><span className="avatar">{me.name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span>
    <div className="min-w-0"><strong className="truncate">{me.name}</strong><small className="truncate">{me.demo?'Demo student':me.email}</small></div>
   </button>
   {me.demo===1?<button className="link sign" onClick={()=>start('login')}>Sign in</button>:<IconBtn label="Sign out" name="LogOut" onClick={logout}/>}
  </div>
 </aside>
}
function App(){
 const [data,setData]=useState(null),[mode,start]=useState(''),[error,fail]=useState(''),[demo,allow]=useState(true)
 const [route,setRoute]=useState({page:'home',key:0}),[dialog,modal]=useState(null),[toast,notice]=useState(''),[menu,openMenu]=useState(false),[collapsed,collapse]=useState(false)
 const timer=useRef(),version=useRef(0)
 const notify=msg=>{notice(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>notice(''),4200)}
 const run=async fn=>{try{await fn()}catch(e){notify(e.message)}}
 const go=(page,props={})=>{modal(null);openMenu(false);setRoute(r=>({page,...props,key:r.key+1}));window.scrollTo(0,0)}
 const refresh=async()=>{
   const v=++version.current
   const [me,docs,materials,history,stats]=await Promise.all(['me','documents','materials','history','analytics?offset='+(-new Date().getTimezoneOffset())].map(p=>api(p)))
   if(v===version.current)setData({me,docs,materials,history,stats})
 }
 const enter=async()=>{localStorage.setItem('visited','yes');await refresh();start('');go('home')}
 const clear=()=>{version.current++;setData(null);modal(null);start('login');go('home')}
 const logout=()=>run(async()=>{await api('logout',{});clear()})
 useEffect(()=>{
  async function init(){
   const health=await api('health')
   allow(health.demo)
   const res=await fetch('/api/me')
   if(res.ok)await enter()
   else if(health.demo&&!localStorage.getItem('visited')){await api('demo',{});await enter()}
   else start('login')
  }
  init().catch(e=>fail(e.message))
  window.addEventListener('expired',clear)
  return ()=>window.removeEventListener('expired',clear)
 },[])
 useEffect(()=>{
   const key=e=>{
     if(e.key==='Escape')openMenu(false)
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&data&&!mode){e.preventDefault();modal({type:'search'})}
   }
   window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
 },[data,mode])
 useEffect(()=>{
   if(!data?.me.ai||!data.docs.some(d=>!d.indexed))return
   const t=setInterval(()=>run(refresh),15000);return ()=>clearInterval(t)
 },[data])
 useEffect(()=>{document.title=(mode?'Account':labels[route.page])+' · CiteBodh AI'},[route,mode])
 if(error)return <div className="loading"><Brand/><p>{error}</p><button className="outline" onClick={()=>location.reload()}>Retry</button></div>
 if(mode)return <Auth mode={mode} start={start} demo={demo} back={data?()=>start(''):null} onSuccess={enter}/>
 if(!data)return <div className="loading"><Brand/><Spin/></div>
 const Page=({home:Dashboard,library:Library,chat:Chat,profile:Profile,analytics:Analytics})[route.page]||Study
 return <Context.Provider value={{...data,route,go,refresh,modal,notify,run,start,logout,openMenu}}>
 <div className={'app '+(menu?'open ':'')+(collapsed?'collapsed':'')}>
  {menu&&<button aria-label="Dismiss menu" className="scrim" onClick={()=>openMenu(false)}/>}
  <Sidebar/>
  <main><header className="top">
   <div className="flex items-center min-w-0"><IconBtn label="Toggle sidebar" name="PanelLeft" size={20} onClick={()=>window.innerWidth<=850?openMenu(!menu):collapse(!collapsed)}/><span className="divider"/><b className="truncate">{labels[route.page]}</b></div>
   <div className="flex gap-3 items-center"><button aria-label="Search workspace" className="search" onClick={()=>modal({type:'search'})}><I name="Search" size={17}/><span>Search workspace...</span><kbd>Ctrl K</kbd></button>
    <button className="primary" onClick={()=>modal({type:'upload'})}><I name="Upload" size={17}/>Upload<span className="desktopText"> documents</span></button>
   </div>
  </header>
  <div className={'content '+(route.page==='chat'?'chatContent':'')}><Page key={route.key}/></div></main>
  {dialog&&<Dialogs config={dialog} key={dialog.type}/>}
  {toast&&<div className="toast" role="status">{toast}</div>}
 </div></Context.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
