'use client';
import {useState,useEffect} from 'react';
import {Bookmark,Globe,Store,Shirt,Trash2,Ruler,Check,Pencil,LockKeyhole,ChevronRight,Plus} from 'lucide-react';
import {demos,dim,valid,pathFor,fmt,match} from '@/lib/sizing';
import type {Fit,Product,Measure,Unit,T} from '@/lib/sizing';
import {Modal,Prefs,Intro,Units,pname,demo,Finder,Share} from './finder';
import {Studio} from './studio';
const fitsKey='maapmoto-fits-v1',prefKey='maapmoto-prefs-v1',measureKey='maapmoto-measure-v1';
function readFits():Fit[]{
 try{
  const items=JSON.parse(localStorage.getItem(fitsKey)||'[]');
  return Array.isArray(items)?items.filter(f=>valid(f)&&typeof f.name==='string'&&typeof f.id==='string'):[];
 }catch{return []}
}
export function App({initial,signIn}:{initial:Product|null;signIn:string}){
 const [p,setP]=useState(initial),[m,setM]=useState<Measure>({width:20,length:27});
 const [bn,setBn]=useState(false),[unit,setUnit]=useState<Unit>('in'),[ready,setReady]=useState(false);
 const [view,setView]=useState('finder'),[popup,pop]=useState('');
 const [fits,setFits]=useState<Fit[]>([]),[name,setName]=useState(''),[selected,select]=useState<Fit|null>(null);
 const [items,setItems]=useState<Product[]>([]),[account,setAccount]=useState('loading'),[refresh,reload]=useState(0);
 const [share,setShare]=useState<Product|null>(null),[notice,notify]=useState(''),[err,error]=useState('');
 const t:T=(en,b)=>bn?b:en;
 const close=()=>{pop('');select(null);error('')};
 useEffect(()=>{
  function nav(){
   setView(['#saved','#seller'].includes(location.hash)?location.hash.slice(1):'finder');
   pop('');select(null);error('');setShare(null);window.scrollTo(0,0);
  }
  function sync(){setFits(readFits())}
  try{
   const prefs=JSON.parse(localStorage.getItem(prefKey)||'{}');
   setUnit(prefs.unit==='cm'?'cm':'in');setBn(prefs.bn===true);
   const last=JSON.parse(sessionStorage.getItem(measureKey)||'null');
   if(valid(last))setM(last);
  }catch{}
  sync();nav();setReady(true);
  window.addEventListener('hashchange',nav);window.addEventListener('storage',sync);
  return ()=>{window.removeEventListener('hashchange',nav);window.removeEventListener('storage',sync)};
 },[]);
 useEffect(()=>{
  if(!ready)return;
  document.documentElement.lang=bn?'bn':'en';
  try{
    localStorage.setItem(prefKey,JSON.stringify({unit,bn}));
    sessionStorage.setItem(measureKey,JSON.stringify({width:m.width,length:m.length}));
  }catch{}
 },[m,unit,bn,ready]);
 useEffect(()=>{
  if(!notice)return;
  const timer=setTimeout(()=>notify(''),3000);return ()=>clearTimeout(timer);
 },[notice]);
 useEffect(()=>{
   if(view!=='seller'&&popup!=='pick')return;
   let live=true;
   setAccount('loading');
   fetch('/api/charts',{cache:'no-store'}).then(async response=>{
    if(!live)return;
    if(response.status===401){setAccount('guest');setItems([]);return}
    if(!response.ok)throw Error();
    const data=await response.json() as {items:Product[]};
    if(live){setItems(data.items);setAccount('ready')}
   }).catch(()=>{if(live)setAccount('error')});
   return ()=>{live=false};
 },[view,popup,refresh]);
 function change(product:Product,deleted:boolean){
   setItems(old=>[...(deleted?[]:[product]),...old.filter(i=>i.id!==product.id)]);
   if(product.id===p?.id){
    setP(deleted?demos[0]:product);
    if(deleted)history.replaceState(null,'','/#seller');
   }
   if(deleted)notify(t('Product deleted','পণ্য মুছে ফেলা হয়েছে'));else setShare(product);
 }
 function begin(f?:Fit){
  select(f??null);error('');pop('save');
  setName(f?.name??t('My T-shirt','আমার টি-শার্ট')+' '+fmt(fits.length+1,bn));
 }
 function persist(next:Fit[],msg:string){
  try{localStorage.setItem(fitsKey,JSON.stringify(next));setFits(next);close();notify(msg)}
  catch{error(t('Allow browser storage to save fits.','সেভ করতে ব্রাউজারে সাইট ডেটার অনুমতি দিন।'))}
 }
 function save(){
  const now=readFits();
  if(!name.trim()||now.some(f=>f.id!==selected?.id&&f.name.toLowerCase()===name.trim().toLowerCase())){
   error(t('Enter a unique fit name.','নতুন একটি নাম দিন।'));return;
  }
  const f={width:m.width,length:m.length,id:crypto.randomUUID(),...selected,name:name.trim()};
  persist([f,...now.filter(i=>i.id!==f.id)],t('Fit saved on this device','এই ডিভাইসে মাপ সেভ হয়েছে'));
 }
 const choice=(item:Product)=><a key={item.id} className="entry row" href={pathFor(item)} onClick={e=>{if(p?.id===item.id){e.preventDefault();setP(item);close()}}}>
  <span className="tile"><Shirt/></span><div className="grow"><strong>{pname(item,bn)}</strong><small>{demo(item)?t('Sample','নমুনা'):item.brand} · {fmt(item.rows.length,bn)} {t('sizes','সাইজ')}</small></div>{p?.id===item.id?<Check/>:<ChevronRight/>}
 </a>;
 const nav=[['finder',t('Size finder','সাইজ খুঁজুন'),Ruler],['saved',t('Saved fits','সেভ করা মাপ'),Bookmark],['seller',t('Seller studio','সেলার স্টুডিও'),Store]] as const;
 return <Prefs.Provider value={{bn,t,unit,setUnit}}>
  <header><div className="shell bar between">
   <a className="logo" href={p?'#finder':'/'} aria-label="MaapMoto"><img src="/favicon.svg" width="39" height="37" alt=""/><span>Maap<span>Moto</span></span></a>
   <nav aria-label={t('Main navigation','প্রধান মেনু')}>{nav.map(([key,title,Icon])=><a key={key} href={'#'+key} aria-current={view===key?'page':undefined}><Icon/>{title}</a>)}</nav>
   <button className="lang" lang={bn?'en':'bn'} onClick={()=>setBn(!bn)}><Globe/>{bn?'English':'বাংলা'}</button>
  </div></header>
  <main className="shell">
    {view==='finder'&&(p?<Finder p={p} m={m} set={setM} save={()=>begin()} share={()=>setShare(p)} pick={()=>pop('pick')}/>:
     <div className="empty panel"><h2>{t('This chart is unavailable','এই চার্টটি পাওয়া যাচ্ছে না')}</h2><p>{t('The link may be incorrect or the seller removed the product.','লিংকটি ভুল অথবা বিক্রেতা পণ্যটি সরিয়েছেন।')}</p><a className="primary" href="/">{t('Open sample','নমুনা দেখুন')}</a></div>)}
    {view==='seller'&&<Studio items={items} status={account} signIn={signIn} change={change} share={setShare} retry={()=>reload(r=>r+1)}/>}
    {view==='saved'&&<>
      <Intro heading={t('Saved fits','সেভ করা মাপ')} sub={t('Use your favorite T-shirts to check any product chart.','যেকোনো চার্টে পছন্দের টি-শার্টের মাপ ব্যবহার করুন।')}><Units/></Intro>
      {fits.length?<section className="panel collection">
       <div className="between"><h2>{t('Your T-shirts','আপনার টি-শার্ট')}</h2><button className="text" onClick={()=>begin()}><Plus/>{t('Save current fit','বর্তমান মাপ সেভ করুন')}</button></div>
       {fits.map(f=>{
        const best=p&&match(p.rows,f);
        return <div className="entry row" key={f.id}>
          <span className="tile"><Shirt/></span>
          <div className="grow"><strong>{f.name}</strong><small>{dim(f.width,unit,bn)} × {dim(f.length,unit,bn)}</small>
          {p&&best&&<small>{pname(p,bn)} · {best.close?best.nearest.label:t('No close match','মিল নেই')}</small>}</div>
          <div className="tools">
           <button className="icon" aria-label={t('Rename ','নাম পরিবর্তন ')+f.name} onClick={()=>begin(f)}><Pencil/></button>
           <button className="icon" aria-label={t('Delete ','মুছুন ')+f.name} onClick={()=>{select(f);pop('remove')}}><Trash2/></button>
           <button className="secondary" onClick={()=>{setM({width:f.width,length:f.length});if(!p){history.replaceState(null,'','/#saved');setP(demos[0])}location.hash='finder'}}>{t('Use fit','ব্যবহার করুন')}</button>
          </div>
        </div>
       })}
      </section>:<div className="empty panel"><span className="tile"><Bookmark/></span><h2>{t('No saved fits yet','কোনো মাপ সেভ করা নেই')}</h2>
      <p>{t('Save measurements in the size finder to reuse them here.','সাইজ খোঁজার সময় মাপ সেভ করলে এখানে দেখতে পাবেন।')}</p>
      <a className="primary" href={p?'#finder':'/'}><Ruler/>{t('Find my size','সাইজ খুঁজুন')}</a></div>}
      <p className="privacy fine"><LockKeyhole/>{t('Saved only in this browser. Clearing site data removes these fits.','শুধু এই ব্রাউজারে সেভ থাকে। সাইট ডেটা মুছলে মাপগুলোও মুছে যাবে।')}</p></>}
  </main>
  {popup==='pick'&&<Modal close={close} title={t('Choose a product','পণ্য বাছুন')}>
     {p&&!demo(p)&&!items.some(i=>i.id===p.id)&&choice(p)}
     {!!items.length&&<div><strong>{t('Your products','আপনার পণ্য')}</strong>{items.map(choice)}</div>}
     <div><strong>{t('Sample charts','নমুনা চার্ট')}</strong>{demos.map(choice)}</div>
     <a className="secondary" href="#seller"><Store/>{t('Manage products','পণ্য পরিচালনা করুন')}</a>
  </Modal>}
  {popup==='save'&&<Modal title={selected?t('Rename fit','নাম পরিবর্তন'):t('Save your fit','মাপ সেভ করুন')} close={close}>
    <div><p>{t('Chest width × body length','বুকের প্রস্থ × দৈর্ঘ্য')}</p><h2>{dim((selected??m).width,unit,bn)} × {dim((selected??m).length,unit,bn)}</h2></div>
    <form className="stack" onSubmit={e=>{e.preventDefault();save()}}>
     <label>{t('Fit name','মাপের নাম')}<input className="input" required maxLength={40} value={name} onChange={e=>setName(e.target.value)} onFocus={e=>e.target.select()}/></label>
     <p className="fine">{t('Saved only in this browser on this device.','শুধু এই ডিভাইসের ব্রাউজারে সেভ থাকবে।')}</p>
     {err&&<p role="alert" className="error">{err}</p>}
     <div className="actions"><button className="primary"><Bookmark/>{selected?t('Save changes','সেভ করুন'):t('Save fit','সেভ করুন')}</button><button type="button" className="secondary" onClick={close}>{t('Cancel','বাতিল')}</button></div>
    </form>
  </Modal>}
  {popup==='remove'&&selected&&<Modal title={t('Delete fit?','মাপ মুছে ফেলবেন?')} close={close}>
    <p>{selected.name} · {t('This fit will be removed from this device.','এই ডিভাইস থেকে মুছে যাবে।')}</p>
    {err&&<p role="alert" className="error">{err}</p>}
    <div className="actions"><button className="primary danger" onClick={()=>persist(readFits().filter(f=>f.id!==selected.id),t('Fit deleted','মুছে ফেলা হয়েছে'))}>{t('Delete fit','মুছে ফেলুন')}</button><button className="secondary" onClick={close}>{t('Cancel','বাতিল')}</button></div>
  </Modal>}
  {share&&<Share product={share} close={()=>setShare(null)}/>}
  {notice&&<div className="toast row" role="status"><Check/>{notice}</div>}
 </Prefs.Provider>
}
