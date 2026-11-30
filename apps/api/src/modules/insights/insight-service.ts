import { computeInsights, isValidTimeZone, type InsightScope, type Insights, type Member } from '@daybook/domain';
import type { Repositories } from '../../ports/repositories';

function zoneOf(member: Member, requested: string | undefined): string {
  if (requested && isValidTimeZone(requested)) return requested;
  return isValidTimeZone(member.timezone) ? member.timezone : 'UTC';
}

export async function getInsights(repositories: Repositories, workspaceId: string, member: Member, scope: InsightScope, timeZone?: string): Promise<Insights> {
  const [tasks, members] = await Promise.all([repositories.tasks.list(workspaceId, {}), repositories.members.listByWorkspace(workspaceId)]);
  return computeInsights(tasks, members, { scope, meId: member.id, timeZone: zoneOf(member, timeZone) });
}
