/* eslint-disable @typescript-eslint/no-explicit-any */
import { commentSchema, labelSchema, notificationSchema, teamSchema, type Comment, type Label, type Notification, type Team } from '@daybook/domain';
import type { ZodType } from 'zod';
import { modelFor, parsed, parsedMany } from './connection';
import { CommentModel, LabelModel, NotificationModel, TeamModel } from './models/support';

const TeamDocument = modelFor(TeamModel) as any;
const LabelDocument = modelFor(LabelModel) as any;
const CommentDocument = modelFor(CommentModel) as any;
const NotificationDocument = modelFor(NotificationModel) as any;
const RETURN_NEW = { returnDocument: 'after', lean: true };

async function scopedUpdate<T>(model: any, schema: ZodType<T>, workspaceId: string, id: string, patch: Partial<T>): Promise<T | null> {
  return parsed(schema, await model.findOneAndUpdate({ _id: id, workspaceId }, { $set: patch }, RETURN_NEW));
}

async function scopedRemove(model: any, workspaceId: string, id: string): Promise<boolean> {
  const result = await model.deleteOne({ _id: id, workspaceId });
  return result.deletedCount > 0;
}

export class MongoTeamRepository {
  async listByWorkspace(workspaceId: string): Promise<Team[]> {
    return parsedMany(teamSchema, await TeamDocument.find({ workspaceId }).lean());
  }

  async findById(workspaceId: string, id: string): Promise<Team | null> {
    return parsed(teamSchema, await TeamDocument.findOne({ _id: id, workspaceId }).lean());
  }

  async create(team: Team): Promise<Team> {
    return parsed(teamSchema, await TeamDocument.create({ _id: team.id, ...team })) as Team;
  }

  update = (workspaceId: string, id: string, patch: Partial<Team>) => scopedUpdate<Team>(TeamDocument, teamSchema, workspaceId, id, patch);
  remove = (workspaceId: string, id: string) => scopedRemove(TeamDocument, workspaceId, id);
}

export class MongoLabelRepository {
  async listByWorkspace(workspaceId: string): Promise<Label[]> {
    return parsedMany(labelSchema, await LabelDocument.find({ workspaceId }).sort({ order: 1, createdAt: 1 }).lean());
  }

  async findById(workspaceId: string, id: string): Promise<Label | null> {
    return parsed(labelSchema, await LabelDocument.findOne({ _id: id, workspaceId }).lean());
  }

  async create(label: Label): Promise<Label> {
    return parsed(labelSchema, await LabelDocument.create({ _id: label.id, ...label })) as Label;
  }

  update = (workspaceId: string, id: string, patch: Partial<Label>) => scopedUpdate<Label>(LabelDocument, labelSchema, workspaceId, id, patch);
  remove = (workspaceId: string, id: string) => scopedRemove(LabelDocument, workspaceId, id);
}

export class MongoCommentRepository {
  async listByTask(workspaceId: string, taskId: string): Promise<Comment[]> {
    return parsedMany(commentSchema, await CommentDocument.find({ workspaceId, taskId }).sort({ createdAt: 1 }).lean());
  }

  async findById(workspaceId: string, id: string): Promise<Comment | null> {
    return parsed(commentSchema, await CommentDocument.findOne({ _id: id, workspaceId }).lean());
  }

  async create(comment: Comment): Promise<Comment> {
    return parsed(commentSchema, await CommentDocument.create({ _id: comment.id, ...comment })) as Comment;
  }

  update = (workspaceId: string, id: string, patch: Partial<Comment>) => scopedUpdate<Comment>(CommentDocument, commentSchema, workspaceId, id, patch);
  remove = (workspaceId: string, id: string) => scopedRemove(CommentDocument, workspaceId, id);
}

export class MongoNotificationRepository {
  async listByUser(userId: string, unreadOnly: boolean, limit: number): Promise<Notification[]> {
    const filter = unreadOnly ? { userId, read: false } : { userId };
    return parsedMany(notificationSchema, await NotificationDocument.find(filter).sort({ at: -1 }).limit(limit).lean());
  }

  async create(notification: Notification): Promise<Notification> {
    return parsed(notificationSchema, await NotificationDocument.create({ _id: notification.id, ...notification })) as Notification;
  }

  async update(id: string, patch: Partial<Notification>): Promise<Notification | null> {
    return parsed(notificationSchema, await NotificationDocument.findByIdAndUpdate(id, { $set: patch }, RETURN_NEW));
  }

  async markRead(userId: string, id: string): Promise<Notification | null> {
    return parsed(notificationSchema, await NotificationDocument.findOneAndUpdate({ _id: id, userId }, { $set: { read: true } }, RETURN_NEW));
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await NotificationDocument.updateMany({ userId, read: false }, { $set: { read: true } });
    return result.modifiedCount ?? 0;
  }
}
