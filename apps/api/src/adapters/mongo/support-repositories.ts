import { activitySchema, memberSchema, workspaceSchema, type Activity, type Member, type Workspace } from '@daybook/domain';
import type { ActivityQuery } from '../../ports/repositories';
import { modelFor, parsed, parsedMany, upsertUpdate } from './connection';
import { ActivityModel, CommentModel, LabelModel, MemberModel, NotificationModel, TeamModel, WorkspaceModel } from './models/support';
import { TaskModel, TaskSequenceModel } from './models/task';
import { FolderModel, NoteModel } from './models/notes';

const WorkspaceDocument = modelFor(WorkspaceModel);
const MemberDocument = modelFor(MemberModel);
const ActivityDocument = modelFor(ActivityModel);
const TaskSequenceDocument = modelFor(TaskSequenceModel);
const SCOPED_DOCUMENTS = [MemberModel, ActivityModel, TeamModel, LabelModel, CommentModel, NotificationModel, TaskModel, FolderModel, NoteModel].map(modelFor);
const UPSERT = { upsert: true, returnDocument: 'after', lean: true };

export class MongoMemberRepository {
  async listByWorkspace(workspaceId: string): Promise<Member[]> {
    const documents = await MemberDocument.find({ workspaceId }).sort({ name: 1 }).lean();
    return parsedMany(memberSchema, documents);
  }

  async findById(workspaceId: string, id: string): Promise<Member | null> {
    return parsed(memberSchema, await MemberDocument.findOne({ _id: id, workspaceId }).lean());
  }

  async findByClerkUserId(workspaceId: string, clerkUserId: string): Promise<Member | null> {
    return parsed(memberSchema, await MemberDocument.findOne({ workspaceId, clerkUserId }).lean());
  }

  async upsert(member: Member, patch: Partial<Member>): Promise<Member> {
    const filter = { workspaceId: member.workspaceId, clerkUserId: member.clerkUserId };
    return parsed(memberSchema, await MemberDocument.findOneAndUpdate(filter, upsertUpdate(member, patch), UPSERT)) as Member;
  }

  async update(workspaceId: string, id: string, patch: Partial<Member>): Promise<Member | null> {
    return parsed(memberSchema, await MemberDocument.findOneAndUpdate({ _id: id, workspaceId }, { $set: patch }, { returnDocument: 'after', lean: true }));
  }

  async updateByClerkUserId(clerkUserId: string, patch: Partial<Member>): Promise<void> {
    await MemberDocument.updateMany({ clerkUserId }, { $set: patch });
  }

  async remove(workspaceId: string, id: string): Promise<boolean> {
    const result = await MemberDocument.deleteOne({ _id: id, workspaceId });
    return result.deletedCount > 0;
  }
}

export class MongoWorkspaceRepository {
  async findByClerkOrgId(clerkOrgId: string): Promise<Workspace | null> {
    return parsed(workspaceSchema, await WorkspaceDocument.findOne({ clerkOrgId }).lean());
  }

  async upsert(workspace: Workspace, patch: Partial<Workspace>): Promise<Workspace> {
    const filter = { clerkOrgId: workspace.clerkOrgId };
    return parsed(workspaceSchema, await WorkspaceDocument.findOneAndUpdate(filter, upsertUpdate(workspace, patch), UPSERT)) as Workspace;
  }

  async purge(id: string): Promise<void> {
    await Promise.all(SCOPED_DOCUMENTS.map(document => document.deleteMany({ workspaceId: id })));
    await TaskSequenceDocument.deleteOne({ _id: id });
    await WorkspaceDocument.deleteOne({ _id: id });
  }
}

export class MongoActivityRepository {
  async list(workspaceId: string, { limit, before, actorId, verbs }: ActivityQuery): Promise<Activity[]> {
    const filter = {
      workspaceId,
      ...(actorId && { actorId }),
      ...(verbs && { verb: { $in: verbs } }),
      ...(before && { $or: [{ at: { $lt: before.at } }, { at: before.at, _id: { $lt: before.id } }] }),
    };
    const documents = await ActivityDocument.find(filter).sort({ at: -1, _id: -1 }).limit(limit).lean();
    return parsedMany(activitySchema, documents);
  }

  async append(activity: Activity): Promise<void> {
    await ActivityDocument.create({ _id: activity.id, ...activity });
  }
}
