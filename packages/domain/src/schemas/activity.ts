import { z } from 'zod';
import { idSchema, timestampSchema } from './primitives';

// Where a change came from: the app itself or an AI assistant connected over MCP.
export const ACTIVITY_SOURCES = ['app', 'mcp'] as const;

export const ACTIVITY_VERBS = ['created', 'updated', 'completed', 'reopened', 'archived', 'commented', 'assigned', 'moved', 'deleted'] as const;

export const activitySchema = z.object({
  id: idSchema,
  workspaceId: idSchema,
  actorId: idSchema.nullable(),
  verb: z.enum(ACTIVITY_VERBS),
  taskId: idSchema.nullable().default(null),
  projectId: idSchema.nullable().default(null),
  detail: z.string().max(200).default(''),
  via: z.enum(ACTIVITY_SOURCES).default('app'),
  at: timestampSchema,
});

export type Activity = z.infer<typeof activitySchema>;
export type ActivityVerb = (typeof ACTIVITY_VERBS)[number];

export const ACTIVITY_KINDS = ['all', 'status', 'comments'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const ACTIVITY_KIND_VERBS: Record<Exclude<ActivityKind, 'all'>, ActivityVerb[]> = {
  status: ['moved', 'completed', 'reopened'],
  comments: ['commented'],
};

export function activityMatches(activity: Activity, kind: ActivityKind, actorId: string | null): boolean {
  if (actorId && activity.actorId !== actorId) return false;
  return kind === 'all' || ACTIVITY_KIND_VERBS[kind].includes(activity.verb);
}

export interface ActivityPage {
  items: Activity[];
  nextCursor: string | null;
}
export type ActivitySource = (typeof ACTIVITY_SOURCES)[number];

export const NOTIFICATION_TYPES = ['mention', 'assign', 'comment', 'update'] as const;

export const notificationSchema = z.object({
  id: idSchema,
  workspaceId: idSchema,
  userId: idSchema,
  type: z.enum(NOTIFICATION_TYPES),
  actorId: idSchema.nullable().default(null),
  taskId: idSchema.nullable().default(null),
  projectId: idSchema.nullable().default(null),
  text: z.string().max(200),
  snippet: z.string().max(400).default(''),
  read: z.boolean().default(false),
  channel: z.enum(['inapp', 'email', 'both']).default('inapp'),
  emailedAt: timestampSchema.nullable().default(null),
  at: timestampSchema,
});

export type Notification = z.infer<typeof notificationSchema>;
