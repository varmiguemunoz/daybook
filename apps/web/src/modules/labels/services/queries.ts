import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateLabelInput, Label, UpdateLabelInput } from '@daybook/domain';
import { apiFetch, queryKeys } from '@/modules/core/services/api-client';
import { removeById, upsertById } from '@/modules/core/services/cache-updates';

export function useLabels() {
  return useQuery({ queryKey: queryKeys.labels, queryFn: () => apiFetch<Label[]>('/api/labels') });
}

function byId(labels: Label[]): Map<string, Label> {
  return new Map(labels.map(label => [label.id, label]));
}

export function useLabelMap(): Map<string, Label> {
  return useQuery({ queryKey: queryKeys.labels, queryFn: () => apiFetch<Label[]>('/api/labels'), select: byId }).data ?? new Map();
}

export function useCreateLabel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLabelInput) => apiFetch<Label>('/api/labels', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: label => client.setQueryData<Label[]>(queryKeys.labels, list => upsertById(list, label)),
  });
}

export function useUpdateLabel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateLabelInput }) =>
      apiFetch<Label>(`/api/labels/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
    onSuccess: label => client.setQueryData<Label[]>(queryKeys.labels, list => upsertById(list, label)),
  });
}

export function useDeleteLabel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/labels/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => client.setQueryData<Label[]>(queryKeys.labels, list => removeById(list, id)),
  });
}

export function sortLabels(labels: Label[]): Label[] {
  return labels.toSorted((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}
