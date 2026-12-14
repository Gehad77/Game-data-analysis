import {useEffect,useRef,useState} from 'react'
import {useLocale} from './locale'

export type Tables=Record<string,Record<string,string|number|null>[]>
type Result={columns:string[],rows:string[][],limited?:boolean,error?:string}

function Grid({data}:{data:Result}){
 return <div className="ledger" tabIndex={0}><table dir="ltr"><thead><tr>{data.columns.map((c,i)=><th key={i}>{c}</th>)}</tr></thead><tbody>
 {data.rows.map((row,i)=><tr key={i}>{row.map((v,k)=><td key={k}>{v}</td>)}</tr>)}
 </tbody></table></div>
}

export default function Lab({tables}:{tables:Tables}){
 const {ar,num}=useLocale()
 const names=Object.keys(tables)
 const [name,pick]=useState(names[0])
 const [sql,edit]=useState('SELECT * FROM '+name+' LIMIT 10')
 const [result,set]=useState<Result>()
 const [running,busy]=useState(false)
 const [duration,time]=useState(0)
 const stop=useRef(()=>{})
 useEffect(()=>()=>stop.current(),[])
 const rows=tables[name]
 const data={columns:Object.keys(rows[0]),rows:rows.map(row=>Object.values(row).map(x=>String(x??'—')))}
 function run(){
  if(running)return
  busy(true)
  const start=performance.now()
  const worker=new Worker('./query-worker.js')
  const timer=setTimeout(()=>finish({error:'timeout',columns:[],rows:[]}),6000)
  stop.current=()=>{clearTimeout(timer);worker.terminate()}
  function finish(output:Result){
   stop.current()
   set(output)
   time(Math.round(performance.now()-start))
   busy(false)
  }
  worker.onmessage=e=>finish(e.data)
  worker.onerror=()=>finish({error:'worker',columns:[],rows:[]})
  worker.postMessage({tables,sql})
 }
 return <div className="lab">
 <small>{ar?'معمل الاستعلامات · نسخة محلية للقراءة فقط':'SQL lab · read-only local copy'} · SQLite</small>
 <div className="tools">{names.map(n=><button key={n} aria-pressed={n===name} onClick={()=>pick(n)}>{n} · {num(tables[n].length)}</button>)}
 <a download={name+'.csv'} href={'data:text/csv;charset=utf-8,'+encodeURIComponent([data.columns,...rows.map(r=>Object.values(r))].map(row=>row.join(',')).join('\n'))}>{ar?'تنزيل الجدول':'Download table'} ↓</a></div>
 <details><summary>{ar?'عرض السجلات':'Preview records'} · {data.columns.join(' · ')}</summary><Grid data={data}/></details>
 <textarea dir="ltr" aria-label="SQL" spellCheck={false} value={sql} maxLength={6000} onChange={e=>edit(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}}}/>
 <button className="primary" disabled={running} onClick={run}>{running?'…':ar?'تشغيل الاستعلام':'Run query'} ▷</button>
 <div role="status">{result&&(result.error?<p>{result.error==='timeout'?(ar?'انتهى الوقت. قلّل حجم الاستعلام.':'Query timed out. Simplify the query.'):ar?'تعذّر التشغيل. استخدم استعلام قراءة واحداً وراجع أسماء الأعمدة.':'Use one read-only query and check column names.'} <bdi>{result.error}</bdi></p>:<>
 <small>{num(result.rows.length)}{result.limited?'+':''} {ar?'صفوف':'rows'} · {num(duration)} {ar?'مللي ثانية':'ms'}</small>
 <Grid data={result}/></>)}</div>
 </div>
}
