import { sqliteTable,text } from 'drizzle-orm/sqlite-core'
export const closes=sqliteTable('closes',{
  day:text('day').primaryKey(),source:text('source').notNull(),quotes:text('quotes').notNull()
})
export const notebooks=sqliteTable('research',{
  owner:text('owner').primaryKey(), list:text('list').notNull(), inputs:text('inputs').notNull()
})
