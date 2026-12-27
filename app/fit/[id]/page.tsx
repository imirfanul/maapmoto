import {App} from '@/app/workspace';
import {charts} from '@/db/repository';
import {getDb} from '@/db';
import {demos} from '@/lib/sizing';
import {chatGPTSignInPath} from '@/app/chatgpt-auth';
export const dynamic='force-dynamic';
export default async function Fit({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const p=demos.find(d=>d.id===id)??(/^[a-f0-9-]{36}$/.test(id)?await charts(getDb()).read(id):null);
  return <App initial={p} signIn={chatGPTSignInPath('/#seller')}/>;
}
