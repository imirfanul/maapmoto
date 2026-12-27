import { desc, eq, and } from 'drizzle-orm';
import type { getDb } from './index';
import { products } from './schema';
import type { Chart, Product } from '@/lib/sizing';
type DB = ReturnType<typeof getDb>;
type Row = typeof products.$inferSelect;
function product(r:Row):Product{
  return {id:r.id,name:r.name,brand:r.brand,rows:JSON.parse(r.rows),revision:r.revision,updated:r.updated};
}
export function charts(db:DB){
  const owned=(owner:string,id:string,revision:number)=>and(eq(products.ownerId,owner),eq(products.id,id),eq(products.revision,revision));
  const columns=(chart:Chart)=>({name:chart.name,brand:chart.brand,rows:JSON.stringify(chart.rows),updated:Date.now()});
  return {
    async read(id:string){
      const row=await db.select().from(products).where(eq(products.id,id)).get();
      return row?product(row):null;
    },
    async list(owner:string){
      return (await db.select().from(products).where(eq(products.ownerId,owner)).orderBy(desc(products.updated)).all()).map(product);
    },
    async create(owner:string,chart:Chart){
      const row=await db.insert(products).values({id:crypto.randomUUID(),ownerId:owner,...columns(chart)}).returning().get();
      return product(row);
    },
    async edit(owner:string,id:string,revision:number,chart:Chart){
      const row=await db.update(products).set({...columns(chart),revision:revision+1}).where(owned(owner,id,revision)).returning().get();
      return row?product(row):null;
    },
    async remove(owner:string,id:string,revision:number){
      return !!(await db.delete(products).where(owned(owner,id,revision)).returning({id:products.id}).get());
    }
  };
}
