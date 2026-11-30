import { DEFAULT_LABELS, type Label } from '@daybook/domain';
import { WORKSPACE_ID } from './constants';

export const labels: Label[] = DEFAULT_LABELS.map((label, order) => ({
  id: label.key,
  workspaceId: WORKSPACE_ID,
  name: label.name,
  color: label.color,
  order,
  createdAt: Date.now(),
}));
