import React from 'react'
// Lightweight chart for the self-contained distribution.
export default function Chart({days,max}){
 return <div className="chart localChart" role="img" aria-label={days.map(d=>d.label+' '+d.count).join(', ')}>
   {[0,.5,1].map(v=><div key={v} className="line" style={{bottom:v*100+'%'}}><span>{v*max}</span></div>)}
   {days.map(d=><div key={d.date} className="barCol" tabIndex={0}><div className="bar" style={{height:(d.count/max*100)+'%'}}/>
     <span>{d.label}</span><b>{d.count} activities</b></div>)}
 </div>
}
