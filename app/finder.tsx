'use client';
import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import {X,Plus,Minus,MoveHorizontal,MoveVertical,CircleAlert,CircleCheck,Maximize2,Table2,ChevronDown,Shirt,Share2,Bookmark,Link2,Copy,Check,BookOpen} from 'lucide-react';
import {num,delta,fmt,inches,limits,match,units,suffix,dim,pathFor,demos} from '@/lib/sizing';
import type {Chart,Product,Measure,T,Unit} from '@/lib/sizing';

export const Prefs=createContext<{bn:boolean;unit:Unit;setUnit:(u:Unit)=>void;t:T}>({bn:false,unit:'in',setUnit:()=>{},t:e=>e});
export function Modal({title,close,children,wide}:{title:string;close:()=>void;children:React.ReactNode;wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),id=useId();
 const {t}=useContext(Prefs);
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
 return <dialog ref={ref} aria-labelledby={id} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
  <section className="dialog"><div className="between"><h2 id={id}>{title}</h2><button className="icon" aria-label={t('Close','বন্ধ করুন')} type="button" onClick={close}><X/></button></div>{children}</section>
 </dialog>
}
export function Units({value,onChange}:{value?:Unit;onChange?:(u:Unit)=>void}){
 const {bn,t,unit,setUnit}=useContext(Prefs);
 return <div className="units" role="group" aria-label={t('Unit','একক')}>{(['in','cm'] as const).map(u=><button key={u} type="button" aria-pressed={(value??unit)===u} onClick={()=>{(onChange??setUnit)(u)}}>{suffix(u,bn)}</button>)}</div>
}
export const demo=(p:Product)=>demos.some(d=>d.id===p.id);
export const pname=(p:Product,bn:boolean)=>!bn||!demo(p)?p.name:p.id==='classic'?'ক্লাসিক টি-শার্ট':p.id==='athletic'?'অ্যাথলেটিক টি-শার্ট':'ওভারসাইজড টি-শার্ট';
type Key=keyof Measure;
function Field({field,value,change,highlight}:{field:Key;value:number;change:(n:number)=>void;highlight:(k:Key|null)=>void}){
 const {bn,t,unit}=useContext(Prefs);
 const [draft,setDraft]=useState<string|null>(null);
 const id=useId(),width=field==='width';
 const label=width?t('Chest width','বুকের প্রস্থ'):t('Body length','টি-শার্টের দৈর্ঘ্য');
 const u=suffix(unit,bn),v=units(value,unit),lo=units(limits[field][0],unit),hi=units(limits[field][1],unit);
 const a=Math.min(Math.floor(units(width?14:21,unit)),Math.floor(v)),b=Math.max(Math.ceil(units(width?30:36,unit)),Math.ceil(v));
 const step=unit==='cm'?1:.5;
 const valid=(x:number)=>x>=lo&&x<=hi;
 const nudge=(dir:number)=>{setDraft(null);change(inches(Math.min(hi,Math.max(lo,v+step*dir)),unit))};
 const invalid=draft!==null&&!valid(num(draft));
 return <div className="field" onFocus={()=>highlight(field)} onBlur={()=>highlight(null)} onMouseEnter={()=>highlight(field)} onMouseLeave={()=>highlight(null)}>
   <div className="between">
    <div><label htmlFor={id}>{width?<MoveHorizontal/>:<MoveVertical/>}{label}</label><small>{width?t('Armpit to armpit','এক বগল থেকে অন্য বগল'):t('Shoulder to hem','কাঁধ থেকে নিচের প্রান্ত')}</small></div>
    <div className="stepper">
      <button onClick={()=>nudge(-1)} disabled={v<=lo} aria-label={t('Decrease ','কমান · ')+label}><Minus/></button>
      <div className="readout">
        <input id={id} inputMode="decimal" autoComplete="off" maxLength={7} value={draft??fmt(v,bn)} aria-invalid={invalid} style={{width:Math.max(2.15,(draft??fmt(v,bn)).length*.63)+'em'}}
         onFocus={e=>e.target.select()} onChange={e=>{const s=e.target.value;setDraft(s);if(valid(num(s)))change(inches(num(s),unit))}}
         onBlur={()=>setDraft(null)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();nudge(e.key==='ArrowUp'?1:-1)}}}/>
        <span>{u}</span>
      </div>
      <button onClick={()=>nudge(1)} disabled={v>=hi} aria-label={t('Increase ','বাড়ান · ')+label}><Plus/></button>
    </div>
   </div>
   {invalid&&<div className="error" role="alert">{t('Enter a value between ','মান দিন ')}{fmt(lo,bn)}–{fmt(hi,bn)} {u}</div>}
   <input aria-label={label+t(' slider',' স্লাইডার')} aria-valuetext={fmt(v,bn)+' '+u} type="range" className="slider" min={a} max={b} step="any" value={v}
    style={{'--at':(v-a)*100/(b-a)+'%'} as React.CSSProperties}
    onChange={e=>change(inches(Math.max(a,Math.min(b,Math.round(Number(e.target.value)/step)*step)),unit))}
    onKeyDown={e=>{if(['ArrowUp','ArrowRight','ArrowLeft','ArrowDown'].includes(e.key)){e.preventDefault();nudge(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)}}}/>
   <div className="between ends"><span>{fmt(a,bn)} {u}</span><span>{fmt(b,bn)} {u}</span></div>
 </div>
}
function Photo({measure,focus,zoom,guide}:{measure:Measure;focus?:Key|null;zoom?:()=>void;guide?:boolean}){
 const {bn,unit,t}=useContext(Prefs);
 return <div className={'photo'+(guide?' guide':'')}>
  <div className="art">
   <img src="/tee.webp" alt={t('T-shirt laid flat with chest and length guides','সমতলে বিছানো টি-শার্টের প্রস্থ ও দৈর্ঘ্য')} width={1254} height={1254} fetchPriority="high"/>
   <div className={'line vert'+(focus==='length'?' active':'')}><i/><i/><span>{guide?t('Length','দৈর্ঘ্য'):dim(measure.length,unit,bn)}</span></div>
   <div className={'line horiz'+(focus==='width'?' active':'')}><i/><i/><span>{guide?t('Width','প্রস্থ'):dim(measure.width,unit,bn)}</span></div>
  </div>
  {zoom&&<button className="zoom" aria-label={t('Enlarge measurement guide','ছবি বড় করুন')} onClick={zoom}><Maximize2/></button>}
 </div>
}
function Result({chart,measure}:{chart:Chart;measure:Measure}){
 const {bn,unit,t}=useContext(Prefs);
 const {dw,dl,close,nearest}=match(chart.rows,measure);
 return <div className={'result'+(close?'':' warning')} aria-live="polite" aria-atomic="true">
  <div className={'letter'+(nearest.label.length>3?' long':'')}>{nearest.label}</div>
  <div><strong>{close?<CircleCheck/>:<CircleAlert/>}{close?t('Recommended size','প্রস্তাবিত সাইজ'):t('No close match','কাছাকাছি সাইজ নেই')}</strong>
    <p>{!close&&t('Nearest size · ','কাছের সাইজ · ')}{delta(dw,true,unit,bn)} · {delta(dl,false,unit,bn)}</p>
  </div>
 </div>
}
export function Table({chart,measure,u}:{chart:Chart;measure?:Measure;u?:Unit}){
 const {unit,bn,t}=useContext(Prefs),m=measure?match(chart.rows,measure):null;
 const cells=(s:Measure)=><><td>{dim(s.width,u??unit,bn)}</td><td>{dim(s.length,u??unit,bn)}</td></>;
 return <div className="table"><table>
  <thead><tr><th>{t('Size','সাইজ')}</th><th>{t('Chest width','বুকের প্রস্থ')}</th><th>{t('Body length','দৈর্ঘ্য')}</th></tr></thead>
  <tbody>{measure&&<tr className="mine"><th>{t('Your tee','আপনারটি')}</th>{cells(measure)}</tr>}
  {chart.rows.map(s=><tr className={m?.close&&m.nearest===s?'best':''} key={s.label}><th>{s.label}{m?.close&&m.nearest===s&&<Check/>}</th>{cells(s)}</tr>)}</tbody>
 </table></div>
}
export function Share({product,close}:{product:Product;close:()=>void}){
 const {bn,t}=useContext(Prefs);
 const [copied,setCopied]=useState(false),[manual,setManual]=useState(false);
 const input=useRef<HTMLInputElement>(null),url=new URL(pathFor(product),location.origin).href;
 async function copy(){
   try{await navigator.clipboard.writeText(url);setCopied(true);setManual(false)}
   catch{input.current?.select();setManual(true)}
 }
 const title=product.brand+' · '+pname(product,bn);
 return <Modal title={t('Share product link','পণ্যের লিংক শেয়ার করুন')} close={close}>
   <div className="row"><span className="tile"><Link2/></span><strong>{title}</strong></div>
   <p>{t('Anyone with site access can open the chart. Your personal measurements stay on this device.','সাইটে প্রবেশের অনুমতি থাকলে লিংকটি খোলা যাবে। আপনার মাপ এই ডিভাইসেই থাকবে।')}</p>
   <input className="input" ref={input} value={url} readOnly aria-label={t('Product link','পণ্যের লিংক')} onFocus={e=>e.target.select()}/>
   {manual&&<p role="status">{t('Copy the selected link above.','উপরের লিংকটি কপি করুন।')}</p>}
   <div className="actions"><button className="primary" onClick={copy}>{copied?<Check/>:<Copy/>}{copied?t('Copied','কপি হয়েছে'):t('Copy link','লিংক কপি করুন')}</button>
   {typeof navigator.share==='function'&&<button className="secondary" onClick={()=>navigator.share({title,url}).catch(e=>{if(e.name!=='AbortError')void copy()})}><Share2/>{t('Share','শেয়ার')}</button>}</div>
 </Modal>
}
export function Intro({heading,sub,children}:{heading:string;sub:string;children?:React.ReactNode}){
 const {bn}=useContext(Prefs);
 return <div className="intro between"><div><h1>{heading}<span>{bn?'।':'.'}</span></h1><p>{sub}</p></div>{children}</div>
}
type FinderProps={p:Product;m:Measure;set:(m:Measure)=>void;save:()=>void;share:()=>void;pick:()=>void};
export function Finder({p,m,set,save,share,pick}:FinderProps){
 const {bn,t}=useContext(Prefs);
 const [mode,setMode]=useState(''),[focus,highlight]=useState<Key|null>(null);
 const close=()=>setMode('');
 return <>
  <Intro heading={t('Find your fit','সাইজ খুঁজুন')} sub={t('Use a T-shirt you love to find your closest size.','পছন্দের একটি টি-শার্টের মাপ দিয়ে সবচেয়ে কাছের সাইজটি খুঁজুন।')}>
   <button className="text how" onClick={()=>setMode('guide')}><BookOpen/>{t('How to measure','কীভাবে মাপবেন')}</button>
  </Intro>
  <div className="finder">
   <section className="panel visual" aria-label={t('Measurement guide','মাপ নেওয়ার নিয়ম')}>
    <Photo measure={m} focus={focus} zoom={()=>setMode('zoom')}/>
    <div className="between caption">
      <button className="row picker" onClick={pick} aria-haspopup="dialog">
       <span className="tile"><Shirt/></span><span><strong>{pname(p,bn)} <ChevronDown/></strong><small>{demo(p)?t('Sample size chart','নমুনা সাইজ চার্ট'):p.brand}</small></span>
      </button>
      <button className="text" onClick={()=>setMode('chart')}><Table2/>{t('Size chart','সাইজ চার্ট')}</button>
    </div>
   </section>
   <section className="panel measurements">
    <div className="between"><h2>{t('Your measurements','আপনার মাপ')}</h2><Units/></div>
    <div className="fields">{(['width','length'] as const).map(k=><Field key={k} field={k} value={m[k]} change={v=>set({...m,[k]:v})} highlight={highlight}/>)}</div>
    <Result chart={p} measure={m}/>
    <div className="actions">
      <button className="primary" onClick={save}><Bookmark/>{t('Save fit','মাপ সেভ করুন')}</button>
      <button className="secondary" onClick={share}><Share2/>{t('Share','শেয়ার')}</button>
    </div>
   </section>
  </div>
  {mode==='guide'&&<Modal title={t('How to measure','কীভাবে মাপবেন')} close={close}>
    <Photo measure={m} guide/>
    <p>{t('Lay a T-shirt that fits you well on a flat surface. Smooth out folds without stretching it.','পছন্দের মাপের টি-শার্ট সমতলে বিছান। কাপড় না টেনে ভাঁজগুলো মসৃণ করুন।')}</p>
    <div><strong className="row"><MoveHorizontal/>{t('Chest width','বুকের প্রস্থ')}</strong>
    <p>{t('Measure straight across from one underarm seam to the other. Enter this width once, without doubling it.','এক বগলের সেলাই থেকে অন্য বগলের সেলাই পর্যন্ত সোজা মাপুন। মাপ দ্বিগুণ করবেন না।')}</p></div>
    <div><strong className="row"><MoveVertical/>{t('Body length','টি-শার্টের দৈর্ঘ্য')}</strong>
    <p>{t('Measure straight down from the highest point of the shoulder beside the collar to the bottom edge.','কলারের পাশের কাঁধের সর্বোচ্চ বিন্দু থেকে নিচের প্রান্ত পর্যন্ত সোজা মাপুন।')}</p></div>
    <button className="primary" onClick={close}>{t('Got it','বুঝেছি')}</button>
  </Modal>}
  {mode==='zoom'&&<Modal title={t('Measurement guide','মাপ নেওয়ার নিয়ম')} close={close} wide><Photo measure={m}/></Modal>}
  {mode==='chart'&&<Modal title={t('Size chart','সাইজ চার্ট')} close={close} wide>
    <div className="between"><strong>{pname(p,bn)}</strong><Units/></div>
    <Table chart={p} measure={m}/><Result chart={p} measure={m}/>
    <p className="fine">{t('We compare flat width and length. Fabric stretch and cut can affect how the garment feels.','সমতলে প্রস্থ ও দৈর্ঘ্য তুলনা করা হয়। কাপড়ের প্রসারণ ও কাটিংয়ের কারণে পরার অনুভূতি ভিন্ন হতে পারে।')}</p>
  </Modal>}
 </>
}
