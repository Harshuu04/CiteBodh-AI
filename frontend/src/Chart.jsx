import React from 'react'
import {ResponsiveContainer, BarChart, XAxis, YAxis, Bar, Cell, Tooltip, CartesianGrid} from 'recharts'
export default function Chart({days, max}) {
  return <div className="chart"><ResponsiveContainer width="100%" height="100%">
    <BarChart data={days} margin={{top:10,right:0,bottom:0,left:0}}>
      <CartesianGrid vertical={false} stroke="#e0e9e5" strokeDasharray="4 4"/>
      <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={9} tick={{fontSize:11,fill:'#67756e'}}/>
      <YAxis width={24} axisLine={false} tickLine={false} domain={[0,max]} ticks={[0,max/2,max]} tick={{fontSize:11,fill:'#67756e'}}/>
      <Tooltip cursor={{fill:'#f3f8f6'}}/>
      <Bar dataKey="count" name="Activities" barSize={22} radius={[5,5,0,0]}>
        {days.map((d,i)=><Cell key={d.date} fill={i===6?'#087454':'#9ddac2'}/>)}
      </Bar>
    </BarChart>
  </ResponsiveContainer></div>
}
