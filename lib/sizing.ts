export type Unit='in'|'cm';
export type Measure={width:number;length:number};
export type Size=Measure&{label:string};
export type Chart={brand:string;name:string;rows:Size[]};
export type Product=Chart&{id:string;revision:number;updated:number};
export type Fit=Measure&{id:string;name:string};
export type Row={label:string;width:string;length:string};
export type T=(e:string,b:string)=>string;
function demo(id:string,name:string,pairs:number[][]):Product{
  const labels=pairs.length===6?['XS','S','M','L','XL','XXL']:['S','M','L','XL','XXL'];
  return {id,name,brand:'MaapMoto',rows:pairs.map(([width,length],i)=>({label:labels[i],width,length})),revision:1,updated:0};
}
export const demos=[
  demo('classic','Classic T-shirt',[[17,25],[18.5,26],[20.5,27.5],[22,29],[24,30],[26,31]]),
  demo('oversized','Oversized T-shirt',[[20,26],[21.5,27],[23,28],[24.5,29],[26,30],[27.5,31]]),
  demo('athletic','Athletic T-shirt',[[17.5,26],[19,27],[20.5,28],[22,29],[23.5,30]])
];
export const pathFor=(p:Product)=>p.id==='classic'?'/':'/fit/'+encodeURIComponent(p.id);
export const limits={width:[8,48],length:[10,60]};
export const valid=(m:Measure)=>m&&(['width','length'] as const).every(k=>Number.isFinite(m[k])&&m[k]>=limits[k][0]&&m[k]<=limits[k][1]);
export const num=(s:string)=>{
  const v=s.trim().replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
  return /^(?:\d+\.?\d*|\.\d+)$/.test(v)?Number(v):NaN;
};
export const units=(n:number,u:Unit)=>+(n*(u==='cm'?2.54:1)).toFixed(2);
export const inches=(n:number,u:Unit)=>+(n/(u==='cm'?2.54:1)).toFixed(6);
export const fmt=(n:number,bn:boolean)=>n.toLocaleString(bn?'bn-BD':'en-US',{maximumFractionDigits:2,useGrouping:false});
export const suffix=(u:Unit,bn:boolean)=>bn?(u==='in'?'ইঞ্চি':'সেমি'):u;
export const dim=(n:number,u:Unit,bn:boolean)=>fmt(units(n,u),bn)+' '+suffix(u,bn);
export function match(rows:Size[],target:Measure){
  // Compare flat measurements, preferring slightly more chest room on ties.
  const score=(s:Size)=>+((s.width-target.width)**2+(s.length-target.length)**2).toFixed(7);
  const nearest=rows.reduce((a,b)=>score(b)<score(a)||(score(b)===score(a)&&b.width>a.width)?b:a);
  const dw=+(nearest.width-target.width).toFixed(6),dl=+(nearest.length-target.length).toFixed(6);
  return {nearest,dw,dl,close:Math.abs(dw)<=1.5&&Math.abs(dl)<=2};
}
export function delta(n:number,width:boolean,u:Unit,bn:boolean) {
  if(!units(n,u))return width?(bn?'একই প্রস্থ':'Same width'):(bn?'একই দৈর্ঘ্য':'Same length');
  const diff=width?(n>0?(bn?'বেশি চওড়া':'wider'):(bn?'কম চওড়া':'narrower')):(n>0?(bn?'বেশি লম্বা':'longer'):(bn?'খাটো':'shorter'));
  return dim(Math.abs(n),u,bn)+' '+diff;
}
const ok=(s:unknown,max:number)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=max&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(s);
export function validateChart(input:unknown,t:T=(en)=>en):Chart{
  const c=input as Chart;
  if(!c||!ok(c.name,60)||!ok(c.brand,45))throw Error(t('Enter a product name and a shop name.','পণ্য ও দোকানের নাম লিখুন।'));
  if(!Array.isArray(c.rows)||!c.rows.length||c.rows.length>30)throw Error(t('Include 1 to 30 sizes.','১ থেকে ৩০টি সাইজ দিন।'));
  const seen=new Set<string>();
  const rows=c.rows.map((r,i)=>{
    if(!r||!ok(r.label,10)||/^[=+@-]/.test(r.label.trim())||r.label.includes(','))
      throw Error(t('Check the label in row ','সাইজ যাচাই করুন, সারি ')+(i+1));
    const label=r.label.trim(),key=label.normalize().toLowerCase();
    if(seen.has(key))throw Error(t('Duplicate size','একই সাইজ দুবার দেওয়া হয়েছে')+' · '+label);
    seen.add(key);
    if(!valid(r))throw Error(label+' · '+t('Check width (8–48 in) and length (10–60 in).','প্রস্থ (৮–৪৮ ইঞ্চি) ও দৈর্ঘ্য (১০–৬০ ইঞ্চি) যাচাই করুন।'));
    return {label,width:r.width,length:r.length};
  });
  return {name:c.name.trim(),brand:c.brand.trim(),rows};
}
export const toInputs=(rows:Size[],u:Unit):Row[]=>rows.map(r=>({label:r.label,width:String(units(r.width,u)),length:String(units(r.length,u))}));
export const toRows=(rows:Row[],u:Unit):Size[]=>rows.map(r=>({label:r.label,width:inches(num(r.width),u),length:inches(num(r.length),u)}));
export function csv(rows:Size[],u:Unit){
  return '\uFEFFSize,Width ('+u+'),Length ('+u+')\r\n'+toInputs(rows,u).map(r=>['"'+r.label.replace(/"/g,'""')+'"',r.width,r.length].join(',')).join('\r\n');
}
export function parseCSV(raw:string,t:T=(en)=>en):{unit:Unit|null;rows:Row[]}{
  const lines=raw.trim().split(/\r\n?|\n/).filter(x=>x.trim());
  const error=()=>Error(t('Use the template with Size, Width, Length columns.','টেমপ্লেটের Size, Width, Length কলাম ব্যবহার করুন।'));
  if(lines.length<2||lines.length>31)throw error();
  const delimiter=lines[0].includes('\t')?'\t':lines[0].includes(';')?';':',';
  const parse=(s:string)=>s.split(delimiter).map(v=>v.trim().replace(/^"(.*)"$/,'$1').replace(/""/g,'"').trim());
  const names=parse(lines[0].toLowerCase()).map(h=>h.replace(/[ _()]/g,''));
  const w=names.findIndex(h=>/^(chest)?width(in|cm)?$/.test(h)),l=names.findIndex(h=>/^length(in|cm)?$/.test(h)),k=names.findIndex(h=>['size','label'].includes(h));
  if(Math.min(k,l,w)<0||names.length!==3)throw error();
  const u=(h:string)=>h.endsWith('cm')?'cm':h.endsWith('in')?'in':null;
  if(u(names[w])&&u(names[l])&&u(names[w])!==u(names[l]))throw error();
  const rows=lines.slice(1).map(line=>{
    const cols=parse(line);
    if(cols.length!==3||!Number.isFinite(num(cols[w]))||!Number.isFinite(num(cols[l])))throw error();
    return {label:cols[k],width:cols[w],length:cols[l]};
  });
  return {unit:u(names[w])||u(names[l]),rows};
}
