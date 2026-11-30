import { Hono } from 'hono';
import { createLabelInputSchema, updateLabelInputSchema } from '@daybook/domain';
import type { Repositories } from '../../ports/repositories';
import { permit } from '../../http/actor';
import { parseBody, readJson } from '../../http/validate';
import { createLabel, deleteLabel, listLabels, updateLabel } from './label-service';

const write = permit('task:write');

export function labelRoutes(repositories: Repositories): Hono {
  const routes = new Hono();
  routes.get('/', async context => context.json(await listLabels(repositories, context.get('scope').workspace.id)));
  routes.post('/', write, async context => {
    const input = parseBody(createLabelInputSchema, await readJson(context));
    return context.json(await createLabel(repositories, context.get('scope').workspace.id, input), 201);
  });
  routes.patch('/:id', write, async context => {
    const input = parseBody(updateLabelInputSchema, await readJson(context));
    return context.json(await updateLabel(repositories, context.get('scope').workspace.id, context.req.param('id'), input));
  });
  routes.delete('/:id', write, async context => {
    await deleteLabel(repositories, context.get('scope').workspace.id, context.req.param('id'));
    return context.body(null, 204);
  });
  return routes;
}
