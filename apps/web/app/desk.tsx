"use client"
import {useEffect,useState,FormEvent} from 'react'
import {ArrowRight,FileText,RotateCcw,FolderOpen} from 'lucide-react'
import Hospital from './hospital'
import type opening from '../../../cases/case-001/public/opening.json'

function Action({label,run}:{label:string,run:()=>void}){
 return <button className="primary" onClick={run}>{label}<ArrowRight size={18}/></button>
}

function Report({saved,onSave}:{saved:boolean,onSave:()=>void}){
 const [feedback,setFeedback]=useState('')
 const [pending,setPending]=useState(false)
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const data=new FormData(e.currentTarget)
  setPending(true)
  try{
   const res=await fetch('/api/v1/missions/CASE_001_01/submit',{method:'POST',headers:{'X-Detective':'1','Content-Type':'application/json'},body:JSON.stringify({profit:Number(String(data.get('profit')).replaceAll(',','')),interpretation:data.get('reason')})})
   if(!res.ok)throw Error()
   const result=await res.json()
   setFeedback(result.feedback)
   if(result.accepted)onSave()
  }catch{setFeedback('Could not save. Check your connection and sign in again.')}
  finally{setPending(false)}
 }
 return <form className="finding" onSubmit={submit}>
 <small>{saved?'✓ FINDING SAVED':'INVESTIGATOR’S FINDING'}</small>
 {!saved&&<>
 <label>Total reported profit over five years (EGP)<input name="profit" inputMode="numeric" required pattern="[0-9][0-9,]*"/></label>
 <label>What do the reports establish?
 <select name="reason" required defaultValue="">
 <option value="" disabled>Choose a conclusion</option>
 <option value="clear">The discrepancy is resolved</option>
 <option value="independent">Independent records are still needed</option>
 <option value="proven">Misconduct is proven</option>
 </select></label>
 <button disabled={pending} className="primary">Submit finding</button></>}
 <p role="status">{feedback||(saved?'First review complete. Dirty Data is awaiting release.':'')}</p>
 </form>
}

export default function Desk({completed}:{completed:number}){
 const [file,setFile]=useState<typeof opening>()
 const [step,go]=useState(completed?6:0)
 const [saved,save]=useState(completed>0)
 const [error,fail]=useState(false)
 useEffect(()=>{fetch('/api/v1/cases/CASE_001').then(r=>{if(!r.ok)throw Error();return r.json()}).then(setFile).catch(()=>fail(true))},[])
 if(!file)return <p>{error?'Unable to open case. Please sign in again.':'Opening case…'}</p>
 const scene=file.scenes[step]
 return <div className="desk">
 <div className="rail">
 <small>CASE_001</small><h3>The Silent Millions</h3>
 <progress value={saved?Math.max(completed,1):0} max={9}/>
 <div>{saved?Math.max(completed,1):0} / 9 missions</div>
 <a href="/dashboard"><FolderOpen/>Case desk</a>
 <button onClick={()=>go(0)}><RotateCcw/>Replay intro</button>
 <button onClick={()=>go(6)}><FileText/>{scene?'Skip intro':'Annual reports'}</button>
 </div>
 {scene?<div className="document" key={step}>
 <Hospital shot={step}/>
 <div className="sheet"><small>{scene[0]} · {step+1} / 6</small>
 <h2>{scene[2]}</h2><strong>{scene[1]}</strong><p>{scene[3]}</p>
 <div className="flex gap-6 items-baseline">{step>0&&<button onClick={()=>go(step-1)}>Back</button>}
 <Action label={step===5?'Open investigation':'Continue'} run={()=>go(step+1)}/></div></div></div>:
 <div className="document sheet">
 <small>MISSION 01 · FINANCIAL REVIEW</small>
 <h2>Understand the Hospital</h2>
 <p>Evergreen reports five profitable years. Review the board’s figures against Olivia Bennett’s unresolved EGP 12,840,000 discrepancy.</p>
 <div className="ledger" tabIndex={0}><table>
 <caption>FIN-01 · Evergreen annual reports · EGP</caption>
 <thead><tr>{['Year','Revenue','Expenses','Reported profit'].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody>{file.reports.map(row=><tr key={row[0]}>{row.map((n,i)=><td key={i}>{i?n.toLocaleString('en-US'):n}</td>)}</tr>)}</tbody>
 </table></div>
 <Report saved={saved} onSave={()=>save(true)}/>
 </div>}
 </div>
}
