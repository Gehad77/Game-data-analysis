import {Locale} from "./locale"
import "./style.css"
export const metadata = {title:"محقق البيانات"}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="ar" dir="rtl"><body><Locale>{children}</Locale></body></html>
}
