import { idSchema, LABEL_COLORS } from '@daybook/domain';
import { z } from 'zod';
import { createLabel, deleteLabel, listLabels, updateLabel } from '../../labels/label-service';
import { defineTool, fieldsOf, reply, scoped } from '../tool-kit';

const labelId = idSchema.describe('Label id from list_labels');
const name = z.string().trim().min(1).max(40);
const color = z.enum(LABEL_COLORS);

export const labelTools = [
  defineTool({
    name: 'list_labels',
    title: 'List labels',
    description: 'List the workspace labels with their ids, names and colors. Tasks store label ids.',
    access: 'read',
    input: scoped({}),
    run: async call => {
      const { workspace } = await call.scope();
      const labels = await listLabels(call.session.deps.repositories, workspace.id);
      return reply(`${labels.length} label(s).`, { labels });
    },
  }),
  defineTool({
    name: 'create_label',
    title: 'Create label',
    description: 'Create a label. Names are unique in the workspace.',
    access: 'write',
    input: scoped({ name, color: color.optional() }),
    run: async (call, args) => {
      const input = fieldsOf(args);
      const { workspace } = await call.scope('task:write');
      const label = await createLabel(call.session.deps.repositories, workspace.id, input);
      return reply(`Created label "${label.name}".`, { label });
    },
  }),
  defineTool({
    name: 'update_label',
    title: 'Update label',
    description: 'Rename a label, change its color or its position in the list.',
    access: 'write',
    input: scoped({ label: labelId, name: name.optional(), color: color.optional(), order: z.number().int().nonnegative().optional() }),
    run: async (call, args) => {
      const { label: id, ...input } = fieldsOf(args);
      const { workspace } = await call.scope('task:write');
      const label = await updateLabel(call.session.deps.repositories, workspace.id, id, input);
      return reply(`Saved label "${label.name}".`, { label });
    },
  }),
  defineTool({
    name: 'delete_label',
    title: 'Delete label',
    description: 'Delete a label and remove it from every task that has it. This cannot be undone.',
    access: 'destructive',
    input: scoped({ label: labelId }),
    run: async (call, args) => {
      const { workspace } = await call.scope('task:write');
      await deleteLabel(call.session.deps.repositories, workspace.id, args.label);
      return reply('Deleted the label.', { deleted: args.label });
    },
  }),
];
