export type Step = -1 | 1;

function visibleTaskIds(): string[] {
  const elements = document.querySelectorAll<HTMLElement>('.content [data-task-id]');
  const ids = [...elements].map(element => element.dataset.taskId ?? '');
  return [...new Set(ids.filter(Boolean))];
}

export function neighborTaskId(currentId: string, step: Step): string | null {
  const ids = visibleTaskIds();
  const index = ids.indexOf(currentId);
  if (index === -1) return null;
  return ids[index + step] ?? null;
}
