import {createRoot} from 'react-dom/client'
import {Locale,useLocale} from './app/locale'
import Desk from './app/desk'
import file from '../../cases/case-001/public/opening.json'

import extract from '../../cases/case-001/public/review.json'
let completed=0
try{
 const stored=Number(localStorage.getItem('detective.practice.1'))
 if([1,2,3,4].includes(stored))completed=stored
}catch{}
function Demo(){
 const {t}=useLocale()
 return <>
  <header><nav><b>{t("DATA DETECTIVE")}</b><small>{t("Demo")}</small></nav></header>
  <main><Desk completed={completed} extract={extract} demo={file}/></main>
 </>
}
createRoot(document.getElementById('root')!).render(<Locale><Demo/></Locale>)
