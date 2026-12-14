export default function Hospital({shot,ar}:{shot:number,ar:boolean}){
 return <svg className="hospital" viewBox="0 0 900 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label={ar?"مركز إيفرغرين الطبي ليلاً":"Evergreen Medical Center at night"}>
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#101833"/><stop offset=".75" stopColor="#786096"/><stop offset="1" stopColor="#e69689"/></linearGradient>
 <radialGradient id="light"><stop stopColor="#ffd7aa" stopOpacity=".65"/><stop offset="1" stopColor="#ff9988" stopOpacity="0"/></radialGradient>
 <pattern id="rain" width="47" height="59" patternUnits="userSpaceOnUse"><path d="M7 0l-3 12M34 35l-2 8" stroke="#dddfff" opacity=".18"/></pattern>
 </defs>
 <rect width="900" height="360" fill="url(#sky)"/>
 <circle cx="695" cy="73" r="29" fill="#e0dfff"/>
 {Array.from({length:37},(_,i)=><rect key={i} x={i*25} y={148+(37*i)%81} width={26} height="170" fill="#24243f"/>)}
 <g transform={['','translate(-120 -42) scale(1.28)','translate(-340 -126) scale(1.8)','translate(-80 -95) scale(1.45)','translate(-230 -184) scale(1.55)','translate(-395 -280) scale(1.9)'][shot]}>
 {[[30,152,8,4],[575,126,8,5],[212,48,14,8]].map(([x,y,w,h])=><g key={x} transform={`translate(${x} ${y})`}>
 <rect width={w*29+14} height="270" fill="#131e32"/>
 <path d={`M0 0l-40 19v260H0`} fill="#0e1527"/>
 {Array.from({length:h},(_,j)=><g key={j} transform={`translate(0 ${j*27+6})`}>
 <rect width={w*29+14} height="3" fill="#566688"/>
 {Array.from({length:w},(_,k)=><rect key={k} x={10+k*29} y="7" width="23" height="16" fill={['#ffda9a','#23334a','#152138','#455b7c','#283751','#97bad0','#26334a'][(k*k+j*3+j*k+x)%7]}/>)}
 </g>)}</g>)}
 <rect x="302" y="17" width="228" height="31" fill="#141a2a"/>
 <text x="416" y="39" textAnchor="middle" fill="#dedfff" fontSize="18" letterSpacing="4" direction={ar?"rtl":"ltr"}>{ar?"إيفرغرين":"EVERGREEN"}</text>
 <path d="M539 31h32m-16-16v32" stroke="#ff7384" strokeWidth="10"/>
 <rect y="300" width="900" height="110" fill="#101426"/>
 <rect x="328" y="250" width="185" height="53" fill="#ffd39c"/>
 <path d="M282 248H558M332 248V304M506 248V304M420 248V304" stroke="#1a1c32" strokeWidth="12"/>
 <ellipse cx="420" cy="284" rx="180" ry="95" fill="url(#light)"/>
 {Array.from({length:26},(_,i)=><rect key={i} x={303+i*53%175} y={305+i*2} width={i*3} height="1" fill="#dfa588" opacity=".4"/>)}
 </g>
 <rect width="900" height="360" fill="url(#rain)"/>
 </svg>
}
