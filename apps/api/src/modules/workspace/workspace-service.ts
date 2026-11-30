import type { Activity, Member, Workspace } from '@daybook/domain';
import type { Repositories } from '../../ports/repositories';
import type { OrganizationAdmin } from '../../http/auth';
import { AppError, invalidInput } from '../../http/errors';
import { emit } from '../../shared/events/bus';

export interface Bootstrap {
  workspace: Workspace;
  me: Member;
  members: Member[];
  activity: Activity[];
}

export async function loadBootstrap(repositories: Repositories, workspace: Workspace, me: Member): Promise<Bootstrap> {
  const [members, activity] = await Promise.all([repositories.members.listByWorkspace(workspace.id), repositories.activity.list(workspace.id, { limit: 20 })]);
  return { workspace, me, members, activity };
}

export interface DeleteWorkspaceRequest {
  workspace: Workspace;
  clerkUserId: string;
  confirmName: string;
  knownNames: string[];
}

// The last organization stays: without one the user could not sign in to anything.
export async function deleteWorkspace(repositories: Repositories, organizations: OrganizationAdmin, request: DeleteWorkspaceRequest): Promise<void> {
  const typed = request.confirmName.trim();
  if (!request.knownNames.some(name => name.trim() === typed)) throw invalidInput([{ path: 'confirmName', message: 'Type the organization name to confirm' }]);
  if ((await organizations.countFor(request.clerkUserId)) <= 1) {
    throw new AppError(409, 'You cannot delete your only organization', null, 'last_organization');
  }
  await organizations.remove(request.workspace.clerkOrgId);
  await repositories.workspaces.purge(request.workspace.id);
  emit(request.workspace.id, { type: 'workspace.deleted' });
}
