import { Hono } from 'hono';
import type { Repositories } from '../../ports/repositories';
import { ACTIVITY_KINDS, type ActivityKind } from '@daybook/domain';
import { activityPage } from './activity-service';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function activityKind(raw: string | undefined): ActivityKind {
  return ACTIVITY_KINDS.find(kind => kind === raw) ?? 'all';
}

function activityLimit(raw: string | undefined): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.trunc(parsed), MAX_LIMIT);
}

export function activityRoutes(repositories: Repositories): Hono {
  const routes = new Hono();

  routes.get('/', async context => {
    const { workspace } = context.get('scope');
    const query = context.req.query();
    const page = await activityPage(repositories, workspace.id, {
      limit: activityLimit(query.limit),
      cursor: query.before,
      kind: activityKind(query.kind),
      actorId: query.actor || null,
    });
    return context.json(page);
  });

  return routes;
}
