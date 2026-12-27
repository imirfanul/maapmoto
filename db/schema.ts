import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const products = sqliteTable('product_charts', {
  id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),
  name:text('name').notNull(),brand:text('brand').notNull(),
  rows:text('size_rows').notNull(),updated:integer('updated').notNull(),
  revision:integer('revision').notNull().default(1)
},t=>[index('product_charts_owner').on(t.ownerId,t.updated)]);
