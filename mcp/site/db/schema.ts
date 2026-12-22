import {integer, primaryKey, sqliteTable, text} from 'drizzle-orm/sqlite-core';

export const workflowGaps = sqliteTable('workflow_gaps', {
  kind: text('kind').notNull(),
  tool: text('tool').notNull(),
  trigger: text('trigger').notNull(),
  area: text('area').notNull(),
  operation: text('operation').notNull(),
  format: text('format').notNull(),
  subject: text('subject').notNull(),
  requests: integer('requests').notNull().default(1)
}, table => [
  primaryKey({columns: [
    table.kind, table.tool, table.trigger, table.area, table.operation, table.format, table.subject
  ]})
]);
