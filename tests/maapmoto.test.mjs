import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,readdirSync} from 'node:fs';
import {Miniflare} from 'miniflare';
import {drizzle} from 'drizzle-orm/d1';
import {charts} from '../db/repository.ts';
import {demos,match,units,inches,num,validateChart,csv,parseCSV,toRows} from '../lib/sizing.ts';
const chart=demos[0];
test('all three charts match actual garment sizes',()=>{
  assert.equal(match(chart.rows,{width:20,length:27}).nearest.label,'M');
  for(const d of demos)for(const s of d.rows)assert.deepEqual(match(d.rows,s),{nearest:s,dw:0,dl:0,close:true});
});
test('no close size and equal distances',()=>{
  assert.equal(match(chart.rows,{width:33,length:27}).close,false);
  assert.equal(match(chart.rows,{width:20,length:44}).close,false);
  assert.equal(match(chart.rows,{width:19.5,length:26.75}).nearest.label,'M');
});
test('units and Bengali numerals',()=>{
  assert.equal(units(20,'cm'),50.8);
  assert.equal(inches(50.8,'cm'),20);
  assert.equal(num('২০.৫'),20.5);
  assert.ok(Number.isNaN(num('')));
});
test('reject invalid or duplicate sizes',()=>{
  for(const rows of [[],[chart.rows[0],{...chart.rows[0],label:' xs '}],[{label:'=CMD()',length:25,width:18}],[{label:'M',width:99,length:25}],[{label:'M',width:20,length:NaN}],Array(31).fill(chart.rows[0])]){
    assert.throws(()=>validateChart({...chart,rows}));
  }
});
test('CSV import, export, and validation',()=>{
  for(const unit of ['in','cm']){
    const parsed=parseCSV(csv(chart.rows,unit));
    assert.equal(parsed.unit,unit);
    assert.deepEqual(toRows(parsed.rows,unit),chart.rows);
  }
  assert.equal(parseCSV('size;length;chest width\nM;27;20').rows[0].width,'20');
  assert.throws(()=>parseCSV('size,width,length\nS,not-a-number,23'));
  assert.throws(()=>parseCSV('size,width (cm),length (in)\nM,23,33'));
});
test('D1 product links, private lists, edits, revisions, isolation and removal',async()=>{
  const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("ok")}}',d1Databases:['DB'],cf:false});
  try{
    const db=await mf.getD1Database('DB');
    for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
      for(const sql of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint'))if(sql.trim())await db.prepare(sql).run();
    }
    const store=charts(drizzle(db));
    const original=validateChart({...chart,brand:'ঢাকা',name:'Relaxed Tee'});
    const p=await store.create('one',original);
    assert.equal(p.id.length,36);
    assert.deepEqual(await store.list('one'),[p]);
    assert.deepEqual(await store.list('two'),[]);
    assert.deepEqual(await store.read(p.id),p);
    assert.ok(!('ownerId' in p));
    assert.equal(await store.edit('two',p.id,1,original),null);
    assert.equal(await store.remove('two',p.id,1),false);
    const next=await store.edit('one',p.id,1,{...original,name:'Heavyweight Tee'});
    assert.equal(next.id,p.id);assert.equal(next.revision,2);
    assert.equal((await store.read(p.id)).name,'Heavyweight Tee');
    assert.equal(await store.edit('one',p.id,1,original),null);
    assert.equal(await store.remove('one',p.id,1),false);
    assert.equal(await store.remove('one',p.id,2),true);
    assert.equal(await store.read(p.id),null);
  }finally{await mf.dispose()}
});
