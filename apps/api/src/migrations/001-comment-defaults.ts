import type { Migration } from './types';

const DEFAULTS: Array<[string, unknown]> = [
  ['reactions', {}],
  ['parentId', null],
  ['editedAt', null],
  ['deletedAt', null],
];

export const commentDefaults: Migration = {
  id: '001-comment-defaults',
  description: 'Fill fields that older comments were saved without, so replies and reactions always have a value.',
  up: async db => {
    const comments = db.collection('comments');
    for (const [field, value] of DEFAULTS) {
      await comments.updateMany({ [field]: { $exists: false } }, { $set: { [field]: value } });
    }
    await comments.createIndex({ workspaceId: 1, taskId: 1, createdAt: 1 });
  },
};
