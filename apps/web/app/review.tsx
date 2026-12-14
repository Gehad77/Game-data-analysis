import {useEffect,useState,FormEvent} from 'react'
import Lab,{Tables} from './lab'
import {useLocale} from './locale'

export function useReviews(){
 const {ar}=useLocale()
 return [
 {title:ar?'تنظيف البيانات':'Dirty data',
 intro:ar?'وصل ملف التصدير القديم. كل مرجع يمثّل دفعة واحدة. قد تختلف حالة الحروف والمسافات وصيغة التاريخ، وحقل الملاحظة اختياري. احسب عدد الدفعات الفريدة وعدد الملاحظات المفقودة في الملف الأصلي.':'One reference identifies one batch. The export mixes letter case, spaces and date formats. Notes are optional. Count unique batches and missing notes in the original export.',
 fields:ar?['الدفعات الفريدة','الملاحظات المفقودة قبل التنظيف']:['Unique batches','Missing notes before cleaning'],
 question:ar?'ماذا تفعل عند غياب الملاحظة؟':'What if a note is missing?',
 options:[['drop',ar?'أحذف الدفعة':'Drop the batch'],['retain',ar?'أحتفظ بالدفعة وأوثّق النقص':'Keep the batch and flag the missing note'],['zero',ar?'أصفّر المبلغ':'Set the amount to zero']],
 hints:ar?['ابدأ بفحص عمود المرجع ref.','وحّد الحروف وأزل المسافات قبل العد.','جرّب دوال TRIM و UPPER مع DISTINCT. القيمة المفقودة هي NULL.']:['Inspect ref first.','Normalize case and whitespace before counting.','Try TRIM, UPPER and DISTINCT. Missing notes are NULL.']},
 {title:ar?'المطابقة المالية':'Financial reconciliation',
 intro:ar?'وصل سجل الحسابات بعد التحقق منه وملف تأكيدات البنك. اربط الجدولين بمرجع الدفعة. قارن المبلغ المسجّل بالمبلغ المؤكّد واحسب عدد الدفعات المختلفة وإجمالي الفارق بالجنيه المصري.':'The validated ledger and independent bank confirmations arrived. Match batches by reference. Count mismatches and sum the differences in EGP.',
 fields:ar?['عدد الدفعات غير المتطابقة','إجمالي الفارق بالجنيه']:['Mismatched batches','Total gap in EGP'],
 question:ar?'ما الذي تثبته المطابقة؟':'What does reconciliation establish?',
 options:[['blame',ar?'مسؤولية موظف بعينه':'One employee is responsible'],['error',ar?'كل الفروق أخطاء إدخال':'All differences are entry errors'],['verify',ar?'هناك فارق يحتاج إلى أدلة أخرى لتحديد سببه':'A gap exists. Its cause needs further evidence.']],
 hints:ar?['قارن ledger مع bank.','المفتاح المشترك هو ref.','احسب الفرق بين amount و confirmed بعد الربط، واستبعد الصفر عند العد.']:['Compare ledger and bank.','Join on ref.','Subtract confirmed from amount after joining. Exclude zero gaps when counting.']},
 {title:ar?'نمط السنوات الخمس':'The five-year pattern',
 intro:ar?'أشار قسم التقنية إلى نقل النظام في ٢٠٢٣. اختبر التفسير بحساب الفارق لكل سنة على حدة. أدخل الفروق السنوية بالجنيه، دون جمعها تراكمياً.':'IT points to the 2023 migration. Test this explanation by entering the gap for each year in EGP, without accumulating previous years.',
 fields:[2021,2022,2023,2024,2025].map(y=>y.toLocaleString(ar?'ar-EG':'en-US',{useGrouping:false})),
 question:ar?'هل يفسّر نقل النظام الفارق بالكامل؟':'Does migration explain the entire gap?',
 options:[['earlier',ar?'لا، ظهرت فروق قبل النقل':'No, discrepancies predate migration'],['yes',ar?'نعم، بدأ الفارق مع النقل':'Yes, it started with migration'],['none',ar?'لا يوجد فارق أصلاً':'There is no discrepancy']],
 hints:ar?['استخرج السنة من تاريخ posted.','أول أربعة أحرف تمثّل السنة.','استخدم GROUP BY مع SUM لتجميع الفارق حسب السنة.']:['Inspect posted.','Its first four characters give the year.','Use GROUP BY and SUM to aggregate differences by year.']}
 ]
}

// Public practice edition only. Authenticated play is graded by the API.
function check(tables:Tables,n:number,values:number[],reason:string){
 if(n===2)return values[0]===new Set(tables.raw.map(r=>String(r.ref).trim().toUpperCase())).size &&
  values[1]===tables.raw.filter(r=>r.note===null).length&&reason==='retain'
 const bank=new Map(tables.bank.map(r=>[r.ref,Number(r.confirmed)]))
 const gaps=tables.ledger.map(r=>({year:Number(String(r.posted).slice(0,4)),gap:Number(r.amount)-bank.get(r.ref)!}))
 if(n===3)return values[0]===gaps.filter(x=>x.gap!==0).length&&values[1]===gaps.reduce((s,x)=>s+x.gap,0)&&reason==='verify'
 return values.every((v,i)=>v===gaps.filter(x=>x.year===2021+i).reduce((s,x)=>s+x.gap,0))&&reason==='earlier'
}

export default function Review({n,demo,done,complete}:{n:number,demo?:Tables,done:boolean,complete:()=>void}){
 const {ar,num}=useLocale()
 const task=useReviews()[n-2]
 const [tables,load]=useState<Tables>()
 const [hint,reveal]=useState(0)
 const [error,fail]=useState('')
 const [pending,busy]=useState(false)
 const path='/api/v1/missions/CASE_001_0'+n
 useEffect(()=>{
  if(demo){load(n===2?{raw:demo.raw}:{ledger:demo.ledger,bank:demo.bank});return}
  fetch(path).then(r=>{if(!r.ok)throw Error();return r.json()}).then(load).catch(()=>fail('connection'))
 },[demo,n,path])
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(!tables)return
  const data=new FormData(e.currentTarget)
  const values=data.getAll('amount').map(x=>String(x).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[,٬، ]/g,'')).map(s=>/^\d+$/.test(s)?Number(s):NaN)
  const conclusion=String(data.get('reason'))
  if(values.some(v=>!Number.isSafeInteger(v))||!conclusion){fail('wrong');return}
  busy(true)
  try{
   let accepted
   if(demo)accepted=check(tables,n,values,conclusion)
   else{
    const res=await fetch(path+'/submit',{method:'POST',headers:{'Content-Type':'application/json','X-Detective':'1'},body:JSON.stringify({values,conclusion})})
    if(!res.ok)throw Error()
    accepted=(await res.json()).accepted
   }
   if(accepted){fail('');complete()}else fail('wrong')
  }catch{fail('connection')}finally{busy(false)}
 }
 return <div className="document sheet">
 <small>{ar?'المهمة':'Mission'} {num(n)} · {ar?'عيّنة تدريبية خيالية':'Fictional practice extract'}</small>
 <h2>{task.title}</h2><p>{task.intro}</p>
 {tables&&<Lab tables={tables}/>}
 {task.hints.slice(0,hint).map((h,i)=><p key={i}>{h}</p>)}
 {hint<3&&!done&&<button className="hint" onClick={()=>reveal(hint+1)}>{ar?'تلميح':'Hint'} {num(hint+1)} / {num(3)}</button>}
 {tables&&!done&&<form noValidate className="finding" onSubmit={submit}>
 {task.fields.map((field,i)=><label key={i}>{field}<input name="amount" inputMode="numeric" dir="ltr"/></label>)}
 <label>{task.question}<select name="reason" defaultValue=""><option value="">{ar?'اختر استنتاجاً':'Choose a conclusion'}</option>{task.options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <button disabled={pending} className="primary">{ar?'تثبيت النتيجة':'Submit finding'}</button></form>}
 {error&&<p role="alert">{error==='wrong'?(ar?'راجع الأرقام والاستنتاج. يمكنك استخدام التلميحات.':'Check the values and interpretation. Hints are available.'):(ar?'تعذّر الاتصال. أعد فتح القضية.':'Connection failed. Reopen the case.')}</p>}
 {done&&n===4&&tables&&<Trend tables={tables}/>}
 {done&&<p role="status">✓ {ar?'اكتملت المهمة':'Mission complete'}</p>}
 </div>
}

function Trend({tables}:{tables:Tables}){
 const {ar,num}=useLocale()
 const bank=new Map(tables.bank.map(r=>[r.ref,Number(r.confirmed)]))
 const totals=[2021,2022,2023,2024,2025].map(year=>tables.ledger
  .filter(r=>String(r.posted).startsWith(String(year)))
  .reduce((sum,r)=>sum+Number(r.amount)-bank.get(r.ref)!,0))
 return <figure className="trend">
 <figcaption>{ar?'الفارق السنوي بالجنيه المصري':'Annual gap in EGP'}</figcaption>
 {totals.map((amount,i)=><div key={i}><span>{num(2021+i,false)}</span>
 <i style={{width:100*amount/Math.max(...totals)+'%'}}/><bdi>{num(amount)}</bdi></div>)}
 <p>{ar?'ظهر الفارق قبل نقل النظام بسنتين. ما زال السبب مجهولاً.':'The gap existed two years before migration. Its cause remains unknown.'}</p>
 </figure>
}
