import {createRoot} from 'react-dom/client'
import {Locale,useLocale} from './app/locale'
import Desk from './app/desk'
import file from '../../cases/case-001/public/opening.json'

function Demo(){
 const {t}=useLocale()
 return <>
  <header><nav><b>{t("DATA DETECTIVE")}</b><small>{t("Demo")}</small></nav></header>
  <main><Desk completed={0} demo={file}/></main>
 </>
}
createRoot(document.getElementById('root')!).render(<Locale><Demo/></Locale>)
