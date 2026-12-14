"use client"
import {useLocale} from "./locale"
import {useEffect,useState,FormEvent} from 'react'
import {ArrowRight,FileText,RotateCcw,FolderOpen} from 'lucide-react'
import scenesAr from '../../../cases/case-001/public/scenes.ar.json'
import Review,{useReviews} from './review'
import type {Tables} from './lab'
import Hospital from './hospital'
import type opening from '../../../cases/case-001/public/opening.json'

function Action({label,run}:{label:string,run:()=>void}){
 return <button className="primary" onClick={run}>{label}<ArrowRight size={18}/></button>
}

function Report({saved,onSave,demo}:{saved:boolean,onSave:()=>void,demo?:number[][]}){
 const {t}=useLocale()
 const [feedback,setFeedback]=useState('')
 const [pending,setPending]=useState(false)
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const data=new FormData(e.currentTarget)
  const amount=String(data.get("profit")).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[،٬, ]/g,"")
  if(!/^[0-9]+$/.test(amount)||!data.get("reason"))return setFeedback("Enter a valid amount and choose a conclusion.")
  const profit=Number(amount)
  if(demo){
   if(profit!==demo.reduce((sum,row)=>sum+row[3],0))return setFeedback("Check the reported profit for all five years in EGP.")
   if(data.get("reason")!=="independent")return setFeedback("Consider what an annual summary can establish without underlying records.")
   setFeedback("First review complete. Compare the original export.")
   onSave()
   return
  }
  setPending(true)
  try{
   const res=await fetch('/api/v1/missions/CASE_001_01/submit',{method:'POST',headers:{'X-Detective':'1','Content-Type':'application/json'},body:JSON.stringify({profit,interpretation:data.get('reason')})})
   if(!res.ok)throw Error()
   const result=await res.json()
   setFeedback(result.feedback)
   if(result.accepted)onSave()
  }catch{setFeedback('Could not save. Check your connection and sign in again.')}
  finally{setPending(false)}
 }
 return <form noValidate className="finding" onSubmit={submit}>
 <small>{saved&&!demo?t("✓ FINDING SAVED"):t("INVESTIGATOR’S FINDING")}</small>
 {!saved&&<>
 <label>{t("Total reported profit over five years (EGP)")}<input name="profit" inputMode="numeric" required dir="ltr"/></label>
 <label>{t("What do the reports establish?")}
 <select name="reason" required defaultValue="">
 <option value="" disabled>{t("Choose a conclusion")}</option>
 <option value="clear">{t("The discrepancy is resolved")}</option>
 <option value="independent">{t("Independent records are still needed")}</option>
 <option value="proven">{t("Misconduct is proven")}</option>
 </select></label>
 <button disabled={pending} className="primary">{t("Submit finding")}</button></>}
 <p role="status">{t(feedback)||(saved?t("First review complete. Compare the original export."):'')}</p>
 </form>
}

export default function Desk({completed,demo,extract}:{completed:number,demo?:typeof opening,extract?:Tables}){
 const {ar,t,num}=useLocale()
 const [file,setFile]=useState<typeof opening|undefined>(demo)
 const [step,go]=useState(completed?6:0)
 const tasks=useReviews()
 const [progress,advance]=useState(completed)
 const saved=progress>0
 function complete(value:number){
  const next=Math.max(progress,value)
  advance(next)
  if(demo)try{localStorage.setItem('detective.practice.1',String(next))}catch{}
 }
 function open(index:number){go(index);window.scrollTo(0,0)}
 const [error,fail]=useState(false)
 useEffect(()=>{if(demo)return;fetch('/api/v1/cases/CASE_001').then(r=>{if(!r.ok)throw Error();return r.json()}).then(setFile).catch(()=>fail(true))},[demo])
 if(!file)return <p>{error?t("Unable to open case. Please sign in again."):t("Opening case…")}</p>
 const scene=(ar?scenesAr:file.scenes)[step]
 return <div className="desk">
 <div className="rail">
 <small>{t("CASE_001")}</small><h3>{t("The Silent Millions")}</h3>
 <progress value={progress} max={9}/>
 <div>{num(progress)} / {num(9)} {ar?'مهام':'missions'}</div>
 {!demo&&<a href="/dashboard"><FolderOpen/>{t("Case desk")}</a>}
 <button onClick={()=>{go(0)}}><RotateCcw/>{t("Replay intro")}</button>
 <button onClick={()=>go(6)}><FileText/>{scene?t("Skip intro"):t("Annual reports")}</button>
 {!scene&&tasks.map((task,i)=><button key={i} disabled={progress<i+1} aria-current={step===i+7} onClick={()=>open(i+7)}>{progress>i+1?'✓':num(i+2)} · {task.title}</button>)}
 </div>
 <div style={{minWidth:0}}>
 {step>6?<Review key={step} demo={extract} n={step-5} done={progress>=step-5} complete={()=>complete(step-5)}/>:scene?<div className="document" key={step}>
 <Hospital ar={ar} shot={step}/>
 <div className="sheet"><small>{scene[0]} · {num(step+1)} / {num(6)}</small>
 <h2>{scene[2]}</h2><strong>{scene[1]}</strong><p>{scene[3]}</p>
 <div className="flex gap-6 items-baseline">{step>0&&<button onClick={()=>go(step-1)}>{t("Back")}</button>}
 <Action label={step===5?t("Open investigation"):t("Continue")} run={()=>go(step+1)}/></div></div></div>:
 <div className="document sheet">
 <small>{t("MISSION 01 · FINANCIAL REVIEW")}</small>
 <h2>{t("Understand the Hospital")}</h2>
 <p>{t("Evergreen reports five profitable years. Review the board’s figures against Olivia Bennett’s unresolved EGP 12,840,000 discrepancy.")}</p>
 <div className="ledger" tabIndex={0}><table>
 <caption>{t("FIN-01 · Evergreen annual reports · EGP")}</caption>
 <thead><tr>{['Year','Revenue','Expenses','Reported profit'].map(x=><th key={x}>{t(x)}</th>)}</tr></thead>
 <tbody>{file.reports.map(row=><tr key={row[0]}>{row.map((n,i)=><td key={i}>{num(n,i!==0)}</td>)}</tr>)}</tbody>
 </table></div>
 <Report demo={demo?.reports} saved={saved} onSave={()=>complete(1)}/>
 </div>}
 {!scene&&progress>=step-5&&(step<9?<Action label={(ar?'التالي · ':'Next · ')+tasks[step-6].title} run={()=>open(step+1)}/>:<p>{ar?'انتهت النسخة التجريبية. المهمة القادمة «المشتبه به الخطأ» قيد التطوير.':'End of demo. The Wrong Suspect is in development.'}</p>)}
 </div>
 </div>
}
