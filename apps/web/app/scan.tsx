export default function Scan(){
 return <svg viewBox="0 0 500 500" aria-hidden className="scan">
 <defs>
 <radialGradient id="ink"><stop stopColor="#e5dcff"/><stop offset=".6" stopColor="#ae8aff"/><stop offset="1" stopColor="#683fd4"/></radialGradient>
 <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" stroke="#af93ff" opacity=".18" fill="none"/></pattern>
 </defs>
 <rect width="500" height="500" fill="url(#grid)"/>
 <g stroke="#b89bff" fill="none">
 <circle cx="250" cy="250" r="211" opacity=".4" strokeDasharray="2 6"/>
 <circle cx="250" cy="250" r="190" opacity=".24"/>
 <path strokeWidth="2" d="M65 98V65H98 M402 65H435V98 M435 402V435H402 M98 435H65V402"/>
 </g>
 <g transform="rotate(23 250 250)" stroke="url(#ink)" fill="none" strokeWidth="3.4" strokeLinecap="round">
 {Array.from({length:21},(_,i)=>{
 const r=8+i*6.25
 return <path key={i} strokeDasharray={i%3===0?'85 9 175 5':'155 5 70 3'} strokeDashoffset={i*i}
 d={`M${250-r} ${235+i*6} C${250-r*1.18} ${220-r*1.56} ${250+r*1.16} ${220-r*1.56} ${250+r} 236 Q${250+r-3} 330 ${213+r} ${400-i*2}`}/>
 })}
 </g>
 <path stroke="#d6caff" strokeWidth="2" d="M45 255H455" style={{filter:'drop-shadow(0 0 6px #af77ff)'}}/>
 <g fill="#f5f1ff">{[[133,204],[262,157],[310,324],[206,289]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="4"/><circle cx={x} cy={y} r="11" stroke="white" fill="none"/></g>)}</g>
 </svg>
}
