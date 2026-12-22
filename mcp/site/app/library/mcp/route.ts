import {sql} from 'drizzle-orm';
import {getDb} from '../../../db';
import {workflowGaps} from '../../../db/schema';
import {createLibraryHandler} from '../../../lib/vibe/server.js';

const handleMcp = createLibraryHandler(async (gap: Omit<typeof workflowGaps.$inferInsert, 'requests'>) => {
  await getDb().insert(workflowGaps).values(gap).onConflictDoUpdate({
    target: [
      workflowGaps.kind, workflowGaps.tool, workflowGaps.trigger, workflowGaps.area,
      workflowGaps.operation, workflowGaps.format, workflowGaps.subject
    ],
    set: {requests: sql`${workflowGaps.requests} + 1`}
  });
});

export const dynamic = 'force-dynamic';
export const POST = handleMcp;
export const GET = handleMcp;
export const DELETE = handleMcp;
export const OPTIONS = handleMcp;
