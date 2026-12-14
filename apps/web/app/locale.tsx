"use client"
import {createContext,useContext,useEffect,useState,ReactNode} from 'react'
const labels:Record<string,string>={
 "DATA DETECTIVE":"محقّق البيانات","DATA":"محقّق","DETECTIVE":"البيانات",
 "Sign in":"تسجيل الدخول","Sign out":"تسجيل الخروج","Register":"إنشاء حساب","Create account":"إنشاء حساب",
 "Reset password":"استعادة كلمة المرور","Set new password":"تعيين كلمة مرور جديدة","Checking session…":"جارٍ التحقق من الحساب…",
 "INVESTIGATION SIMULATOR":"محاكاة التحقيقات المالية","Every dataset hides a story. Find the truth.":"وراء كل مجموعة بيانات حكاية. اكتشف الحقيقة.",
 "Start investigation":"ابدأ التحقيق","PLAYER DASHBOARD":"لوحة المحقّق","Case desk":"مكتب القضايا","DETECTIVE ACCESS":"حساب المحقّق",
 "Email address":"البريد الإلكتروني","Password":"كلمة المرور","At least 10 characters":"١٠ أحرف على الأقل","Please wait…":"لحظة من فضلك…",
 "Request reset link":"طلب رابط الاستعادة","Forgot password?":"نسيت كلمة المرور؟","Already registered? Sign in":"لديك حساب؟ سجّل الدخول",
 "If registered, find your 15-minute reset link in the local development outbox.":"إذا كان الحساب مسجّلاً، ستجد رابط الاستعادة في صندوق الصادر المحلي لنسخة التطوير. الرابط صالح لمدة ١٥ دقيقة.",
 "Check your email address and password length.":"تحقق من البريد الإلكتروني وطول كلمة المرور.","Account already registered.":"هذا الحساب مسجّل بالفعل.",
 "Invalid email or password.":"البريد الإلكتروني أو كلمة المرور غير صحيحة.","Invalid or expired reset link.":"رابط الاستعادة غير صالح أو انتهت صلاحيته.",
 "Try again in five minutes.":"حاول مرة أخرى بعد خمس دقائق.","Email provider required.":"خدمة إرسال البريد غير متاحة حالياً.",
 "Failed to fetch":"تعذّر الاتصال بالخادم.","CONFIDENTIAL":"سرّي","VERIFIED DISCREPANCY":"الفارق المالي المؤكّد",
 "The Silent Millions":"الملايين الصامتة","Evergreen Medical Center":"مركز إيفرغرين الطبي","CASE_001":"القضية ٠٠١",
 "Review investigation":"مراجعة التحقيق","Open case":"فتح القضية","Replay intro":"إعادة المقدّمة","Skip intro":"تخطّي المقدّمة",
 "Annual reports":"التقارير السنوية","Back":"السابق","Continue":"متابعة","Open investigation":"فتح ملف التحقيق",
 "MISSION 01 · FINANCIAL REVIEW":"المهمّة الأولى · المراجعة المالية","Understand the Hospital":"تعرّف على المستشفى",
 "Evergreen reports five profitable years. Review the board’s figures against Olivia Bennett’s unresolved EGP 12,840,000 discrepancy.":"أعلن إيفرغرين تحقيق أرباح لخمس سنوات متتالية. راجع أرقام المجلس في ضوء الفارق الذي اكتشفته أوليفيا بينيت، وقدره ١٢٬٨٤٠٬٠٠٠ جنيه مصري.",
 "FIN-01 · Evergreen annual reports · EGP":"المستند المالي ٠١ · تقارير إيفرغرين السنوية بالجنيه المصري",
 "Year":"السنة","Revenue":"الإيرادات","Expenses":"المصروفات","Reported profit":"الربح المُعلَن",
 "✓ FINDING SAVED":"✓ تم حفظ النتيجة","INVESTIGATOR’S FINDING":"استنتاج المحقّق","Total reported profit over five years (EGP)":"إجمالي الأرباح المُعلنة خلال السنوات الخمس بالجنيه المصري",
 "What do the reports establish?":"ماذا تثبت التقارير؟","Choose a conclusion":"اختر استنتاجاً","The discrepancy is resolved":"تم تفسير الفارق",
 "Independent records are still needed":"ما زلنا بحاجة إلى سجلات مستقلة","Misconduct is proven":"ثبت وقوع مخالفة","Submit finding":"إرسال النتيجة",
 "First review complete. Dirty Data is awaiting release.":"اكتملت المراجعة الأولى. مهمّة تنظيف البيانات قيد التطوير.",
 "Could not save. Check your connection and sign in again.":"تعذّر الحفظ. تحقق من الاتصال وسجّل الدخول مجدداً.",
 "Check the reported profit for all five years in EGP.":"راجع الأرباح المُعلنة بالجنيه المصري للسنوات الخمس كلها.",
 "Consider what an annual summary can establish without underlying records.":"فكّر فيما يمكن إثباته من الملخّص السنوي وحده دون السجلات الأصلية.",
 "Finding saved. The annual totals balance, but the discrepancy remains unexplained.":"تم حفظ النتيجة. المجاميع السنوية متّسقة، لكن الفارق المالي ما زال بلا تفسير.",
 "Unable to open case. Please sign in again.":"تعذّر فتح القضية. سجّل الدخول مجدداً.","Opening case…":"جارٍ فتح القضية…",
 "Demo":"نسخة تجريبية","First review complete. The gap remains unexplained. End of demo.":"اكتملت المراجعة الأولى. ما زال الفارق بلا تفسير. هنا تنتهي النسخة التجريبية.",
 "Enter a valid amount and choose a conclusion.":"أدخل مبلغاً صحيحاً واختر استنتاجاً."
}
const Language=createContext(true)
export function useLocale(){
 const ar=useContext(Language)
 return {ar,t:(s:string)=>ar?labels[s]??s:s,num:(v:number,group=true)=>v.toLocaleString(ar?'ar-EG':'en-US',{useGrouping:group})}
}
export function Locale({children}:{children:ReactNode}){
 const [ar,set]=useState(true)
 useEffect(()=>{
  const url=new URL(window.location.href)
  const requested=url.searchParams.get('lang') ?? (url.pathname.endsWith('/ar.html')?'ar':null)
  if(requested==='ar'||requested==='en'){
   choose(requested==='ar')
   return
  }
  try{set(localStorage.getItem('detective.lang')!=='en')}catch{}
 },[])
 useEffect(()=>{
  document.documentElement.lang=ar?'ar':'en'
  document.documentElement.dir=ar?'rtl':'ltr'
  document.title=ar?'محقّق البيانات | الملايين الصامتة':'Data Detective | The Silent Millions'
 },[ar])
 function choose(value:boolean){
  set(value)
  const url=new URL(window.location.href)
  if(url.searchParams.has('lang')||url.pathname.endsWith('/ar.html')){
   url.searchParams.set('lang',value?'ar':'en')
   history.replaceState(history.state,'',url)
  }
  try{localStorage.setItem('detective.lang',value?'ar':'en')}catch{}
 }
 return <Language.Provider value={ar}><div className="languages" role="group" aria-label={ar?'لغة القضية':'Case language'}>
 <button lang="ar" aria-pressed={ar} onClick={()=>choose(true)}>العربية</button>
 <button lang="en" aria-pressed={!ar} onClick={()=>choose(false)}>English</button>
 </div>{children}</Language.Provider>
}
