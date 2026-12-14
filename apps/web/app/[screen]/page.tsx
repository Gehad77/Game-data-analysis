import {notFound} from 'next/navigation'
import Portal from '../portal'
export default async function Page({params}:{params:Promise<{screen:string}>}){
 const {screen}=await params
 if(!['login','register','forgot','reset','dashboard','case'].includes(screen))notFound()
 return <Portal screen={screen}/>
}
