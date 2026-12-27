'use client';
import {useContext,useRef,useState} from 'react';
import {Store,Shirt,Plus,Pencil,Trash2,Link2,Download,Upload,Eye,FileSpreadsheet,Save,X} from 'lucide-react';
import type {Chart,Product,Row,Unit} from '@/lib/sizing';
import {num,pathFor,csv,demos,fmt,inches,parseCSV,toInputs,toRows,units,validateChart} from '@/lib/sizing';
import {Modal,Prefs,Table,Units,Intro} from './finder';

type Props={items:Product[];status:string;signIn:string;change:(p:Product,removed:boolean)=>void;share:(p:Product)=>void;retry:()=>void};
type Draft={source?:Product;brand:string;name:string;unit:Unit;rows:Row[]};
function download(text:string,filename:string){
 const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.download=filename;link.href=url;link.click();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
}
export function Studio({items,status,signIn,change,share,retry}:Props){
 const {unit,t,bn}=useContext(Prefs);
 const [draft,edit]=useState<Draft|null>(null),[remove,del]=useState<Product|null>(null);
 const [feedback,error]=useState(''),[notice,note]=useState(''),[busy,setBusy]=useState(false);
 const [preview,show]=useState<Chart|null>(null),[pu,setPu]=useState<Unit>(unit);
 const input=useRef<HTMLInputElement>(null);
 function close(){edit(null);del(null);show(null);error('');note('');window.scrollTo(0,0)}
 function begin(p?:Product){
  edit({source:p,brand:p?.brand??items[0]?.brand??'',name:p?.name??'',unit,rows:p?toInputs(p.rows,unit):['S','M','L','XL'].map(label=>({label,width:'',length:''}))});
  error('');note('');window.scrollTo(0,0);
 }
 function set(fields:Partial<Draft>){edit(d=>d?{...d,...fields}:null);error('');note('')}
 function convert(u:Unit){
   if(!draft||draft.unit===u)return;
   const conv=(s:string)=>Number.isFinite(num(s))?String(units(inches(num(s),draft.unit),u)):s;
   set({unit:u,rows:draft.rows.map(r=>({...r,width:conv(r.width),length:conv(r.length)}))});
 }
 async function load(f:File){
  if(!draft)return;
  try{
   if(f.size>65536)throw Error(t('Choose a CSV up to 64 KB.','৬৪ কেবির মধ্যে CSV দিন।'));
   const data=parseCSV(await f.text(),t),u=data.unit??draft.unit;
   validateChart({name:'test',brand:'test',rows:toRows(data.rows,u)},t);
   set({rows:data.rows,unit:u});note(t('Imported sizes. Review them before saving.','ইমপোর্ট হয়েছে। সেভ করার আগে মাপ যাচাই করুন।'));
  }catch(e){error((e as Error).message);note('')}
 }
 function read():Chart|null{
   if(!draft)return null;
   try{
    const parsed=validateChart({...draft,rows:toRows(draft.rows,draft.unit)},t);error('');return parsed;
   }catch(e){error((e as Error).message);return null}
 }
 async function submit(){
  if(busy)return;
  const chart=remove?null:read();
  if(!remove&&!chart)return;
  const orig=remove??draft?.source;
  setBusy(true);error('');
  try{
   const r=await fetch('/api/charts',{method:'POST',headers:{'Content-Type':'application/json','X-MaapMoto':'editor'},body:JSON.stringify({action:remove?'delete':orig?'edit':'create',id:orig?.id,revision:orig?.revision,chart})});
   if(r.status===409){error(t('This chart changed elsewhere. Close the editor and refresh the list.','অন্য সেশনে চার্টটি বদলেছে। এডিটর বন্ধ করে তালিকা রিফ্রেশ করুন।'));return}
   if(r.status===401){error(t('Sign in to save your chart.','সেভ করতে সাইন ইন করুন।'));return}
   if(!r.ok)throw Error();
   const data=await r.json() as {item:Product};
   close();change(remove??data.item,!!remove);
  }catch{error(t('Could not confirm this change. Refresh the list before trying again.','পরিবর্তন নিশ্চিত করা যায়নি। পুনরায় চেষ্টা করার আগে তালিকা রিফ্রেশ করুন।'))}
  finally{setBusy(false)}
 }
 const auth=status==='guest'&&<div className="callout between"><span>{t('Sign in to save products and get links. You can preview a chart first.','পণ্য সেভ ও লিংক পেতে সাইন ইন করুন। আগে প্রিভিউ দেখতে পারেন।')}</span><a className="secondary" href={signIn} target="_top">{t('Sign in with ChatGPT','ChatGPT দিয়ে সাইন ইন')}</a></div>;
 const warn=feedback&&<p className="error" role="alert">{feedback}</p>;
 if(draft)return <>
  <Intro heading={draft.source?t('Edit product','পণ্য সম্পাদনা'):t('New product','নতুন পণ্য')} sub={t('Use flat measurements from the finished T-shirt.','তৈরি টি-শার্টটি সমতলে বিছিয়ে মাপ দিন।')}>
    <button className="secondary" disabled={busy} onClick={close}>{t('Cancel','বাতিল')}</button>
  </Intro>
  {auth}
  <form className="panel editor" onSubmit={e=>{e.preventDefault();void submit()}}>
   <fieldset disabled={busy}>
    <div className="shop">
     <label>{t('Shop name','দোকানের নাম')}<input className="input" value={draft.brand} maxLength={45} required placeholder={t('Your brand','আপনার ব্র্যান্ড')} onChange={e=>set({brand:e.target.value})}/></label>
     <label>{t('Product name','পণ্যের নাম')}<input className="input" value={draft.name} maxLength={60} required placeholder={t('E.g. Heavyweight Tee','যেমন হেভিওয়েট টি-শার্ট')} onChange={e=>set({name:e.target.value})}/></label>
    </div>
    <div className="between"><h2>{t('Size chart','সাইজ চার্ট')}</h2><Units value={draft.unit} onChange={convert}/></div>
    <p>{t('Measure across the chest between underarm seams, then from the shoulder down to the hem.','এক বগলের সেলাই থেকে অন্য বগলের সেলাই পর্যন্ত এবং কাঁধ থেকে নিচ পর্যন্ত মাপুন।')}</p>
    <div className="row imports">
     <input ref={input} type="file" hidden accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void load(file)}}/>
     <button type="button" className="secondary" onClick={()=>input.current?.click()}><Upload/>{t('Import CSV','CSV ইমপোর্ট')}</button>
     <button type="button" className="text" onClick={()=>download(csv(demos[0].rows,draft.unit),'MaapMoto-template-'+draft.unit+'.csv')}><Download/>{t('CSV template','CSV টেমপ্লেট')}</button>
     <button type="button" className="text" onClick={()=>{set({rows:toInputs(demos[0].rows,draft.unit)});note(t('Sample sizes loaded. Replace them with your actual measurements.','নমুনা মাপ দেওয়া হয়েছে। আসল মাপ লিখুন।'))}}><FileSpreadsheet/>{t('Fill sample sizes','নমুনা মাপ দিন')}</button>
    </div>
    {notice&&<p role="status">{notice}</p>}
    <div className="editor-row"><span>{t('Size','সাইজ')}</span><span>{t('Width','প্রস্থ')} ({draft.unit})</span><span>{t('Length','দৈর্ঘ্য')} ({draft.unit})</span><span/></div>
    {draft.rows.map((r,i)=><div key={i} className="editor-row">
      {(['label','width','length'] as const).map((k,n)=><input className="input" key={k} aria-label={[t('Size','সাইজ'),t('Width','প্রস্থ'),t('Length','দৈর্ঘ্য')][n]+' '+(i+1)} value={r[k]} maxLength={k==='label'?10:9} placeholder={k==='label'?'XL':'–'} required inputMode={k==='label'?'text':'decimal'} onChange={e=>set({rows:draft.rows.map((row,j)=>i===j?{...row,[k]:e.target.value}:row)})}/>)}
      <button type="button" className="icon" aria-label={t('Remove row ','সারি মুছুন ')+(i+1)} disabled={draft.rows.length===1} onClick={()=>set({rows:draft.rows.filter((_,j)=>i!==j)})}><X/></button>
    </div>)}
    <button className="text add" type="button" disabled={draft.rows.length>=30} onClick={()=>set({rows:[...draft.rows,{label:'',width:'',length:''}]})}><Plus/>{t('Add size','সাইজ যোগ করুন')}</button>
    {warn}
    <div className="row finish">
     <p className="fine grow">{draft.source?t('Changes apply to the existing link.','বর্তমান লিংকেই পরিবর্তন দেখা যাবে।'):t('Saving creates a unique product link.','সেভ করলে একটি লিংক তৈরি হবে।')}</p>
     <button type="button" className="secondary" onClick={()=>{setPu(draft.unit);show(read())}}><Eye/>{t('Preview','প্রিভিউ')}</button>
     <button type="submit" className="primary" disabled={status!=='ready'}><Save/>{busy?t('Saving…','সেভ হচ্ছে…'):draft.source?t('Save changes','পরিবর্তন সেভ করুন'):t('Save product','পণ্য সেভ করুন')}</button>
    </div>
   </fieldset>
  </form>
  {preview&&<Modal title={preview.name} wide close={()=>show(null)}><div className="between"><strong>{preview.brand}</strong><Units value={pu} onChange={setPu}/></div><Table chart={preview} u={pu}/></Modal>}
 </>;
 return <>
  <Intro heading={t('Seller studio','সেলার স্টুডিও')} sub={t('Create a size chart for each T-shirt and share it with shoppers.','প্রতিটি টি-শার্টের সাইজ চার্ট তৈরি করে ক্রেতাদের সাথে শেয়ার করুন।')}>
    <button className="primary" onClick={()=>begin()}><Plus/>{t('Add product','পণ্য যোগ করুন')}</button>
  </Intro>
  {auth}
  {status==='loading'?<div className="empty panel" role="status">{t('Loading products…','পণ্য লোড হচ্ছে…')}</div>:
   status==='error'?<div className="empty panel"><h2>{t('Could not load your products','পণ্য লোড করা যায়নি')}</h2><button className="secondary" onClick={retry}>{t('Retry','আবার চেষ্টা করুন')}</button></div>:
   !items.length?<div className="empty panel"><span className="tile"><Store/></span><h2>{t('Your first size chart','আপনার প্রথম সাইজ চার্ট')}</h2>
    <p>{t('Enter sizes by hand or import a CSV. Edit them later without changing the product link.','মাপ লিখুন অথবা CSV ইমপোর্ট করুন। পরে লিংক ঠিক রেখেই মাপ বদলাতে পারবেন।')}</p>
    <button className="secondary" onClick={()=>download(csv(demos[0].rows,unit),'MaapMoto-template-'+unit+'.csv')}><Download/>{t('Download CSV template','CSV টেমপ্লেট ডাউনলোড')}</button></div>:
   <section className="collection panel"><div className="between"><h2>{t('Products','পণ্য')} ({fmt(items.length,bn)})</h2><button className="text" onClick={retry}>{t('Refresh','রিফ্রেশ')}</button></div>
    {items.map(p=><div className="row entry" key={p.id}>
      <span className="tile"><Shirt/></span>
      <div className="grow"><strong>{p.name}</strong><small>{p.brand} · {fmt(p.rows.length,bn)} {t('sizes','সাইজ')}</small><a className="text" href={pathFor(p)}>{t('Open size finder','সাইজ ফাইন্ডার খুলুন')}</a></div>
      <div className="tools">
       <button className="icon" title={t('Download CSV','CSV ডাউনলোড')} onClick={()=>download(csv(p.rows,unit),'MaapMoto-chart-'+unit+'.csv')}><Download/></button>
       <button className="icon" title={t('Edit ','সম্পাদনা ')+p.name} onClick={()=>begin(p)}><Pencil/></button>
       <button className="icon" title={t('Delete ','মুছুন ')+p.name} onClick={()=>del(p)}><Trash2/></button>
       <button className="secondary" onClick={()=>share(p)}><Link2/>{t('Share link','লিংক শেয়ার')}</button>
      </div>
    </div>)}
   </section>}
   {remove&&<Modal title={t('Delete product?','পণ্যটি মুছবেন?')} close={()=>{if(!busy)close()}}>
    <p>{remove.name} · {t('Its size chart will be deleted and the product link will stop working.','চার্ট মুছে যাবে এবং লিংক আর কাজ করবে না।')}</p>{warn}
    <div className="actions"><button className="primary danger" disabled={busy} onClick={submit}>{t('Delete product','পণ্য মুছুন')}</button><button className="secondary" disabled={busy} onClick={close}>{t('Cancel','বাতিল')}</button></div>
   </Modal>}
 </>
}
