import {getChatGPTUser} from '@/app/chatgpt-auth';
import {charts} from '@/db/repository';
import {getDb} from '@/db';
import {validateChart} from '@/lib/sizing';
export const dynamic='force-dynamic';
const out=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(){
  const user=await getChatGPTUser();
  if(!user)return out({error:'auth'},401);
  return out({items:await charts(getDb()).list(user.userId)});
}
export async function POST(req:Request){
  const user=await getChatGPTUser();
  if(!user)return out({error:'auth'},401);
  if(req.headers.get('sec-fetch-site')==='cross-site'||req.headers.get('x-maapmoto')!=='editor'||!req.headers.get('content-type')?.startsWith('application/json'))return out({error:'forbidden'},403);
  const invalid=()=>out({error:'invalid'},400);
  const conflict=()=>out({error:'revision'},409);
  if(Number(req.headers.get('content-length'))>20000)return invalid();
  let input;
  try{const body=await req.text();if(body.length>20000)return invalid();input=JSON.parse(body)}catch{return invalid()}
  if(!input||typeof input!=='object')return invalid();
  const {action,id,revision}=input;
  const store=charts(getDb());
  if(action!=='create'&&(typeof id!=='string'||id.length!==36||!Number.isSafeInteger(revision)||revision<1))return invalid();
  if(action==='delete')return await store.remove(user.userId,id,revision)?out({removed:true}):conflict();
  let chart;
  try{chart=validateChart(input.chart)}catch{return invalid()}
  if(action==='create')return out({item:await store.create(user.userId,chart)},201);
  if(action==='edit'){
    const item=await store.edit(user.userId,id,revision,chart);
    return item?out({item}):conflict();
  }
  return invalid();
}
