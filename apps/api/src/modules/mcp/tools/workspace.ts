import { z } from 'zod';
import { ACTIVITY_KINDS, INSIGHT_SCOPES } from '@daybook/domain';
import { activityPage } from '../../activity/activity-service';
import { search } from '../../search/search-service';
import { getInsights } from '../../insights/insight-service';
import { defineTool, reply, scoped } from '../tool-kit';

export const workspaceTools = [
  defineTool({
    name: 'list_workspaces',
    title: 'List workspaces',
    description: 'List the workspaces (organizations) this user belongs to, with their role in each. Pass one as `workspace` to the other tools.',
    access: 'read',
    input: z.object({}),
    run: async call => {
      const organizations = await call.session.organizations();
      const workspaces = organizations.map(org => ({ id: org.orgId, name: org.orgName, role: org.orgRole === 'org:admin' ? 'admin' : 'member' }));
      return reply(`${workspaces.length} workspace(s).`, { workspaces });
    },
  }),
  defineTool({
    name: 'get_insights',
    title: 'Workspace insights',
    description:
      'The Home dashboard report: what is due or overdue today, load for the next 7 days, tasks closed per day, cycle time, work in progress, stale tasks and open work per person. scope "me" narrows it to the user\'s tasks.',
    access: 'read',
    input: scoped({ scope: z.enum(INSIGHT_SCOPES).default('team') }),
    run: async (call, args) => {
      const { workspace, member } = await call.scope();
      const insights = await getInsights(call.session.deps.repositories, workspace.id, member, args.scope);
      return reply(`${insights.day.overdue} overdue, ${insights.day.dueToday} due today, ${insights.pace.current} closed this week.`, { insights });
    },
  }),
  defineTool({
    name: 'get_workspace_overview',
    title: 'Workspace overview',
    description: 'Who the user is in the workspace, its members, and counts of open tasks, notes and teams. A good first call.',
    access: 'read',
    input: scoped({}),
    run: async call => {
      const { workspace, member } = await call.scope();
      const { repositories } = call.session.deps;
      const [members, tasks, notes, teams] = await Promise.all([
        repositories.members.listByWorkspace(workspace.id),
        repositories.tasks.list(workspace.id, {}),
        repositories.notes.count(workspace.id),
        repositories.teams.listByWorkspace(workspace.id),
      ]);
      const open = tasks.filter(task => task.status !== 'done');
      const counts = { openTasks: open.length, myOpenTasks: open.filter(task => task.assigneeId === member.id).length, notes, teams: teams.length };
      const people = members.map(({ id, name, email, role, status }) => ({ id, name, email, role, status }));
      return reply(`${workspace.name}: ${counts.openTasks} open tasks, ${counts.notes} notes.`, { workspace, me: member, members: people, counts });
    },
  }),
  defineTool({
    name: 'search',
    title: 'Search',
    description: 'Search task titles and keys, note titles, people and teams in one go.',
    access: 'read',
    input: scoped({ query: z.string().min(1).max(200) }),
    run: async (call, { query }) => {
      const { workspace } = await call.scope();
      const found = await search(call.session.deps.repositories, workspace.id, query);
      const total = found.tasks.length + found.notes.length + found.members.length + found.teams.length;
      return reply(`${total} result(s) for "${query}".`, { ...found });
    },
  }),
  defineTool({
    name: 'get_activity',
    title: 'Recent activity',
    description: 'Changes in the workspace, newest first. Pass the returned nextCursor as before to read older changes; nextCursor is null at the end.',
    access: 'read',
    input: scoped({
      limit: z.number().int().min(1).max(100).optional(),
      before: z.string().max(120).optional(),
      kind: z.enum(ACTIVITY_KINDS).optional(),
      actor: z.string().max(64).optional(),
    }),
    run: async (call, { limit, before, kind, actor }) => {
      const { workspace } = await call.scope();
      const page = await activityPage(call.session.deps.repositories, workspace.id, { limit: limit ?? 20, cursor: before, kind, actorId: actor });
      return reply(`${page.items.length} change(s)${page.nextCursor ? ', more available' : ''}.`, { activity: page.items, nextCursor: page.nextCursor });
    },
  }),
];
