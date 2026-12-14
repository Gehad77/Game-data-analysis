"use client"
import Desk from './desk'
import {FormEvent,useState,useEffect} from 'react'
import {Fingerprint,ArrowRight,FolderOpen,LogOut,MapPin,CalendarDays,Users,Building2} from 'lucide-react'
import Scan from './scan'
import summary from '../../../cases/case-001/public/summary.json'

const titles:Record<string,string>={login:"Sign in",register:"Create account",forgot:"Reset password",reset:"Set new password"}
async function request(action:string,data?:object){
 const res=await fetch('/api/v1/auth/'+action,data?{method:'POST',headers:{'Content-Type':'application/json','X-Detective':'1'},body:JSON.stringify(data)}:{})
 const result=await res.json()
 if(!res.ok)throw Error(typeof result.detail==='string'?result.detail:'Check your email address and password length.')
 return result
}

export default function Portal({screen}:{screen:string}){
 const [player,setPlayer]=useState<{email:string,completed:number,case:typeof summary}>()
 const [message,show]=useState('')
 const [busy,setBusy]=useState(true)
 const dashboard=screen==='dashboard'||screen==='case'
 useEffect(()=>{
 setBusy(false)
 if(dashboard)request('me').then(setPlayer).catch(()=>location.replace('/login'))
 },[dashboard])
 async function submit(e:FormEvent<HTMLFormElement>){
 e.preventDefault()
 setBusy(true)
 const data=Object.fromEntries(new FormData(e.currentTarget))
 if(screen==='reset')data.token=location.hash.slice(1)
 try{
 await request(screen,data)
 if(screen==='forgot')show('If registered, find your 15-minute reset link in the local development outbox.')
 else location.assign(screen==='reset'?'/login':'/dashboard')
 }catch(error){show((error as Error).message)}
 finally{setBusy(false)}
 }
 const file=player?.case||summary
 return <>
 <header><nav><a className="brand" href="/"><Fingerprint size={33}/>DATA DETECTIVE</a>
 {dashboard?<button onClick={async()=>{await request('logout',{});location.replace('/login')}}><LogOut size={16}/>Sign out</button>:
 <a className="outline" href={screen==='login'?'/register':'/login'}>{screen==='login'?'Register':'Sign in'}<ArrowRight size={16}/></a>}</nav></header>
 <main>
 {screen==='case'?(player?<Desk completed={player.completed}/>:<p>Checking session…</p>):screen==='home'?<section>
 <div><small>INVESTIGATION SIMULATOR</small>
 <h1>DATA<br/><span>DETECTIVE</span></h1>
 <p>Every dataset hides a story. Find the truth.</p>
 <a className="primary" href="/register">Start investigation <ArrowRight size={19}/></a></div>
 <Scan/></section>:dashboard?<article><small>PLAYER DASHBOARD</small><h2>Case desk</h2><p>{player?.email||'Checking session…'}</p></article>:
 <form method="post" onSubmit={submit}><small>DETECTIVE ACCESS</small><h2>{titles[screen]}</h2>
 {screen!=='reset'&&<label>Email address<input type="email" name="email" autoComplete="email" required/></label>}
 {screen!=='forgot'&&<label>Password<input type="password" name="password" minLength={10} maxLength={128} placeholder="At least 10 characters" autoComplete={screen==='login'?'current-password':'new-password'} required/></label>}
 <p role="status">{message}</p>
 <button className="primary" disabled={busy}>{busy?'Please wait…':screen==='forgot'?'Request reset link':titles[screen]}<ArrowRight size={18}/></button>
 {screen==='login'&&<a href="/forgot">Forgot password?</a>}
 {screen==='register'&&<a href="/login">Already registered? Sign in</a>}</form>}
 {(screen==='home'||(player&&screen==='dashboard'))&&<aside>
 <div><small><FolderOpen size={18}/> {file.id} / CONFIDENTIAL</small><h3>{file.title}</h3>
 <div className="flex flex-wrap gap-4 text-sm text-slate-300"><span><MapPin/>{file.location}</span><span><CalendarDays/>{file.period}</span></div></div>
 <div><small>VERIFIED DISCREPANCY</small><h3>{file.discrepancy}</h3></div>
 {player&&<div className="w-full"><div className="flex flex-wrap gap-5"><span><Users/>{file.employees} employees</span><span><Building2/>{file.departments} departments</span><span>Opened {file.opened}</span></div>
 <progress value={player.completed} max={file.missions}/><p>{player.completed} of {file.missions} missions complete</p><a className="primary" href="/case">{player.completed?'Review investigation':'Open case'}<ArrowRight size={18}/></a></div>}
 </aside>}
 </main></>
}
