import { Hono } from 'hono';
import { z } from 'zod';
import type { Repositories } from '../../ports/repositories';
import type { OrganizationAdmin } from '../../http/auth';
import { permit } from '../../http/actor';
import { AppError } from '../../http/errors';
import { parseBody, readJson } from '../../http/validate';
import { deleteWorkspace, loadBootstrap } from './workspace-service';

const deleteSchema = z.object({ confirmName: z.string().max(200) });

export function workspaceRoutes(repositories: Repositories, organizations?: OrganizationAdmin): Hono {
  const routes = new Hono();

  routes.get('/bootstrap', async context => {
    const { workspace, member } = context.get('scope');
    return context.json(await loadBootstrap(repositories, workspace, member));
  });

  routes.delete('/workspace', permit('workspace:manage'), async context => {
    if (!organizations) throw new AppError(500, 'Deleting organizations is not configured');
    const { workspace } = context.get('scope');
    const identity = context.get('identity');
    const { confirmName } = parseBody(deleteSchema, await readJson(context));
    await deleteWorkspace(repositories, organizations, {
      workspace,
      clerkUserId: identity.userId,
      confirmName,
      knownNames: [workspace.name, identity.orgName],
    });
    return context.body(null, 204);
  });

  return routes;
}
