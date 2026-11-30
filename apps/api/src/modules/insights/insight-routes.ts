import { Hono } from 'hono';
import { z } from 'zod';
import { INSIGHT_SCOPES } from '@daybook/domain';
import type { Repositories } from '../../ports/repositories';
import { parseQuery } from '../../http/validate';
import { getInsights } from './insight-service';

const querySchema = z.object({
  scope: z.enum(INSIGHT_SCOPES).default('team'),
  tz: z.string().max(64).optional(),
});

export function insightRoutes(repositories: Repositories): Hono {
  const routes = new Hono();
  routes.get('/', async context => {
    const { workspace, member } = context.get('scope');
    const { scope, tz } = parseQuery(querySchema, context.req.query());
    return context.json(await getInsights(repositories, workspace.id, member, scope, tz));
  });
  return routes;
}
