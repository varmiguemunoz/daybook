import { describe, expect, it } from 'vitest';
import type { MiddlewareHandler } from 'hono';
import { createMemoryRepositories } from './adapters/memory';
import { createApp } from './app';
import { unauthorized } from './http/errors';

const signedInAs: MiddlewareHandler = async (context, next) => {
  const userId = context.req.header('x-test-user');
  if (!userId) throw unauthorized();
  const orgRole = userId === 'user_m1' ? 'org:admin' : 'org:member';
  context.set('identity', { userId, orgId: 'org_seed', orgRole, orgName: 'Daybook Demo', name: 'Tanjim Islam', email: 'hello@daybook.test' });
  await next();
};

function testApp() {
  return createApp({
    repositories: createMemoryRepositories(),
    authenticate: signedInAs,
    removeMembership: async () => undefined,
    confirmMembership: async () => true,
    allowedOrigins: ['http://localhost:5175'],
    webhookSigningSecret: 'whsec_test',
  });
}

const asAdmin = { 'x-test-user': 'user_m1' };

describe('GET /health', () => {
  it('reports the service as ok', async () => {
    const app = testApp();
    const response = await app.request('/health');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'ok', service: 'daybook-api' });
  });
});

describe('GET /api/tasks', () => {
  it('returns the seeded tasks', async () => {
    const app = testApp();
    const response = await app.request('/api/tasks', { headers: asAdmin });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { length: number };
    expect(Array.isArray(body)).toBe(true);
    expect((body as unknown[]).length).toBe(18);
  });
});

describe('POST /api/tasks', () => {
  it('creates a task and derives its key', async () => {
    const app = testApp();
    const response = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...asAdmin },
      body: JSON.stringify({ projectId: 'p1', title: 'New task' }),
    });

    expect(response.status).toBe(201);
    const body = (await response.json()) as { key: string; status: string };
    expect(body.key).toMatch(/^TSK-\d+$/);
    expect(body.status).toBe('todo');
  });

  it('rejects an invalid body with 422', async () => {
    const app = testApp();
    const response = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...asAdmin },
      body: JSON.stringify({ projectId: 'p1' }),
    });

    expect(response.status).toBe(422);
  });

  it('blocks members without workspace permission from managing teams', async () => {
    const app = testApp();
    const response = await app.request('/api/teams', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-test-user': 'user_m6' },
      body: JSON.stringify({ name: 'Nope' }),
    });

    expect(response.status).toBe(403);
  });
});

describe('GET /api/bootstrap', () => {
  it('returns the seeded workspace bundle', async () => {
    const app = testApp();
    const response = await app.request('/api/bootstrap', { headers: asAdmin });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { members: unknown[] };
    expect(body.members).toHaveLength(6);
  });
});

const json = (body: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...asAdmin }, body: JSON.stringify(body) });
const asMember = { 'x-test-user': 'user_m6' };

function appWithOrganizations(count: number) {
  const removed: string[] = [];
  const app = createApp({
    repositories: createMemoryRepositories(),
    authenticate: signedInAs,
    removeMembership: async () => undefined,
    confirmMembership: async () => true,
    allowedOrigins: ['http://localhost:5175'],
    webhookSigningSecret: 'whsec_test',
    organizations: { countFor: async () => count, remove: async id => void removed.push(id) },
  });
  return { app, removed };
}

describe('labels', () => {
  it('lets a member create, rename and delete a label, and strips it from tasks', async () => {
    const app = testApp();
    const created = await app.request('/api/labels', { ...json({ name: 'Ops', color: 'teal' }), headers: { 'content-type': 'application/json', ...asMember } });
    expect(created.status).toBe(201);
    const label = (await created.json()) as { id: string };

    const tagged = await app.request('/api/tasks/t1', { ...json({ labels: [label.id] }), method: 'PATCH' });
    expect(tagged.status).toBe(200);

    const renamed = await app.request(`/api/labels/${label.id}`, { ...json({ name: 'Operations' }), method: 'PATCH' });
    expect(((await renamed.json()) as { name: string }).name).toBe('Operations');

    const removed = await app.request(`/api/labels/${label.id}`, { method: 'DELETE', headers: asAdmin });
    expect(removed.status).toBe(204);
    const task = (await (await app.request('/api/tasks/t1', { headers: asAdmin })).json()) as { labels: string[] };
    expect(task.labels).not.toContain(label.id);
  });

  it('rejects a duplicate name and an unknown label on a task', async () => {
    const app = testApp();
    const duplicate = await app.request('/api/labels', json({ name: 'design' }));
    expect(duplicate.status).toBe(409);
    const unknown = await app.request('/api/tasks', json({ projectId: 'p1', title: 'x', labels: ['l_missing'] }));
    expect(unknown.status).toBe(422);
  });
});

describe('comments', () => {
  it('creates a comment and lists it with its reactions', async () => {
    const app = testApp();
    const created = await app.request('/api/comments/tasks/t1', json({ body: 'Looks good' }));
    expect(created.status).toBe(201);
    const list = (await (await app.request('/api/comments/tasks/t1', { headers: asAdmin })).json()) as Array<{ reactions: object }>;
    expect(list[0]?.reactions).toEqual({});
  });
});

describe('GET /api/insights', () => {
  it('reports the dashboard for the requested time zone', async () => {
    const app = testApp();
    const response = await app.request('/api/insights?scope=team&tz=Pacific/Kiritimati', { headers: asAdmin });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { today: string; week: unknown[]; pace: { closed: unknown[] } };
    expect(body.week).toHaveLength(7);
    expect(body.pace.closed).toHaveLength(14);
    const kiritimatiToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Kiritimati' }).format(Date.now());
    expect(body.today).toBe(kiritimatiToday);
  });
});

describe('DELETE /api/workspace', () => {
  it('keeps the last organization', async () => {
    const { app, removed } = appWithOrganizations(1);
    const response = await app.request('/api/workspace', { ...json({ confirmName: 'Daybook Demo' }), method: 'DELETE' });
    expect(response.status).toBe(409);
    expect(removed).toEqual([]);
  });

  it('needs the exact name and an admin, then deletes in Clerk', async () => {
    const { app, removed } = appWithOrganizations(2);
    const wrong = await app.request('/api/workspace', { ...json({ confirmName: 'Daybook' }), method: 'DELETE' });
    expect(wrong.status).toBe(422);
    const member = await app.request('/api/workspace', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json', ...asMember },
      body: JSON.stringify({ confirmName: 'Daybook Demo' }),
    });
    expect(member.status).toBe(403);
    const response = await app.request('/api/workspace', { ...json({ confirmName: 'Daybook Demo' }), method: 'DELETE' });
    expect(response.status).toBe(204);
    expect(removed).toEqual(['org_seed']);
  });
});
