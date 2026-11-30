import { DEFAULT_LABELS } from '@daybook/domain';
import { defaultLabelId } from '../modules/labels/label-service';
import type { Database, Migration } from './types';

interface LabelDocument {
  _id: string;
  workspaceId: string;
}

async function seedWorkspaceLabels(db: Database, workspaceId: string, createdAt: number): Promise<void> {
  const labels = db.collection<LabelDocument>('labels');
  for (const [order, label] of DEFAULT_LABELS.entries()) {
    const id = defaultLabelId(workspaceId, label.key);
    const document = { id, workspaceId, name: label.name, color: label.color, order, createdAt };
    await labels.updateOne({ _id: id }, { $setOnInsert: document }, { upsert: true });
  }
}

async function remapTaskLabels(db: Database, workspaceId: string): Promise<void> {
  const tasks = db.collection('tasks');
  for (const label of DEFAULT_LABELS) {
    await tasks.updateMany(
      { workspaceId, labels: label.key },
      { $set: { 'labels.$[old]': defaultLabelId(workspaceId, label.key) } },
      { arrayFilters: [{ old: label.key }] },
    );
  }
}

// A workspace that already has labels of its own (the dev seed, or one created after this release) is left as it is.
async function hasOwnLabels(db: Database, workspaceId: string): Promise<boolean> {
  const labels = await db
    .collection<LabelDocument>('labels')
    .find({ workspaceId }, { projection: { _id: 1 } })
    .toArray();
  return labels.some(label => !label._id.startsWith(defaultLabelId(workspaceId, '')));
}

export const workspaceLabels: Migration = {
  id: '002-labels',
  description: 'Give every workspace its own editable labels and point task labels at them instead of the old fixed keys.',
  up: async db => {
    await db.collection('labels').createIndex({ workspaceId: 1, order: 1 });
    await db.collection('tasks').createIndex({ workspaceId: 1, labels: 1 });
    const workspaces = await db
      .collection<{ _id: string }>('workspaces')
      .find({}, { projection: { _id: 1 } })
      .toArray();
    const now = Date.now();
    for (const workspace of workspaces) {
      if (await hasOwnLabels(db, workspace._id)) continue;
      await seedWorkspaceLabels(db, workspace._id, now);
      await remapTaskLabels(db, workspace._id);
    }
  },
};
