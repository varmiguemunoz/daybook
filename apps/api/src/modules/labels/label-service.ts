import { randomUUID } from 'node:crypto';
import { DEFAULT_LABELS, labelSchema, type CreateLabelInput, type Label, type UpdateLabelInput } from '@daybook/domain';
import type { Repositories } from '../../ports/repositories';
import { AppError, invalidInput, notFound } from '../../http/errors';
import { emit } from '../../shared/events/bus';

const MAX_LABELS = 100;

export function newLabelId(): string {
  return `l_${randomUUID()}`;
}

export function listLabels(repositories: Repositories, workspaceId: string): Promise<Label[]> {
  return repositories.labels.listByWorkspace(workspaceId);
}

async function getLabel(repositories: Repositories, workspaceId: string, id: string): Promise<Label> {
  const label = await repositories.labels.findById(workspaceId, id);
  if (!label) throw notFound('Label');
  return label;
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
}

function assertUniqueName(labels: Label[], name: string, exceptId?: string): void {
  const taken = labels.some(label => label.id !== exceptId && sameName(label.name, name));
  if (taken) throw new AppError(409, 'A label with that name already exists', null, 'label_exists');
}

export async function createLabel(repositories: Repositories, workspaceId: string, input: CreateLabelInput): Promise<Label> {
  const labels = await listLabels(repositories, workspaceId);
  assertUniqueName(labels, input.name);
  if (labels.length >= MAX_LABELS) throw new AppError(409, 'This workspace has reached its label limit', null, 'limit_reached');
  const label = labelSchema.parse({
    ...input,
    id: newLabelId(),
    workspaceId,
    order: labels.length,
    createdAt: Date.now(),
  });
  const created = await repositories.labels.create(label);
  emit(workspaceId, { type: 'label.created', payload: created });
  return created;
}

export async function updateLabel(repositories: Repositories, workspaceId: string, id: string, input: UpdateLabelInput): Promise<Label> {
  await getLabel(repositories, workspaceId, id);
  if (input.name) assertUniqueName(await listLabels(repositories, workspaceId), input.name, id);
  const updated = await repositories.labels.update(workspaceId, id, input);
  if (!updated) throw notFound('Label');
  emit(workspaceId, { type: 'label.updated', payload: updated });
  return updated;
}

async function stripLabelFromTasks(repositories: Repositories, workspaceId: string, id: string): Promise<void> {
  const tasks = await repositories.tasks.list(workspaceId, { label: [id] });
  for (const task of tasks) {
    const updated = await repositories.tasks.update(workspaceId, task.id, { labels: task.labels.filter(label => label !== id), updatedAt: Date.now() });
    if (updated) emit(workspaceId, { type: 'task.updated', payload: updated });
  }
}

export async function deleteLabel(repositories: Repositories, workspaceId: string, id: string): Promise<void> {
  await getLabel(repositories, workspaceId, id);
  await stripLabelFromTasks(repositories, workspaceId, id);
  await repositories.labels.remove(workspaceId, id);
  emit(workspaceId, { type: 'label.deleted', payload: { id } });
}

export function defaultLabelId(workspaceId: string, key: string): string {
  return `l_${workspaceId}_${key}`;
}

function isDuplicate(error: unknown): boolean {
  return (error as { code?: number } | null)?.code === 11000;
}

// Ids are derived from the workspace, so two concurrent seeds collide on the key instead of duplicating labels.
export async function seedDefaultLabels(repositories: Repositories, workspaceId: string): Promise<void> {
  const existing = await listLabels(repositories, workspaceId);
  if (existing.length > 0) return;
  const now = Date.now();
  for (const [order, label] of DEFAULT_LABELS.entries()) {
    const seeded = { id: defaultLabelId(workspaceId, label.key), workspaceId, name: label.name, color: label.color, order, createdAt: now };
    await repositories.labels.create(seeded).catch(error => {
      if (!isDuplicate(error)) throw error;
    });
  }
}

export async function assertLabels(repositories: Repositories, workspaceId: string, ids: string[] | undefined): Promise<void> {
  if (!ids?.length) return;
  const known = new Set((await listLabels(repositories, workspaceId)).map(label => label.id));
  const unknown = ids.filter(id => !known.has(id));
  if (unknown.length) throw invalidInput([{ path: 'labels', message: `Unknown labels: ${unknown.join(', ')}` }]);
}

// Agents may pass label names instead of ids; names match without regard to case.
export async function labelIdsOf(repositories: Repositories, workspaceId: string, refs: string[] | undefined): Promise<string[] | undefined> {
  if (!refs) return undefined;
  const labels = await listLabels(repositories, workspaceId);
  return refs.map(ref => labels.find(label => label.id === ref || sameName(label.name, ref))?.id ?? ref);
}
