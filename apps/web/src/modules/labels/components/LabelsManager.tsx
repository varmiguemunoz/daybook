import { useState, type FormEvent } from 'react';
import type { Label, LabelColor, Task } from '@daybook/domain';
import { EmptyState } from '@/modules/core/components/EmptyState';
import { Icon } from '@/modules/core/components/Icon';
import { Skeleton } from '@/modules/core/components/Skeleton';
import { showToast } from '@/modules/core/components/Toast';
import { translate } from '@/modules/core/i18n/i18n';
import { failureMessage } from '@/modules/core/services/api-client';
import { useTasks } from '@/modules/tasks/services/queries';
import { sortLabels, useCreateLabel, useLabels, useUpdateLabel } from '../services/queries';
import { LabelColorPicker } from './LabelColorPicker';
import { LabelRow } from './LabelRow';

const DEFAULT_COLOR: LabelColor = 'blue';

function countByLabel(tasks: Task[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const task of tasks) for (const id of task.labels) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

function NewLabelForm() {
  const [name, setName] = useState('');
  const [color, setColor] = useState<LabelColor>(DEFAULT_COLOR);
  const create = useCreateLabel();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    create.mutate(
      { name: name.trim(), color },
      {
        onSuccess: () => setName(''),
        onError: error => showToast(failureMessage(error, translate('labels.createFailed')), 'error'),
      },
    );
  }

  return (
    <form className="lbl-new" onSubmit={submit}>
      <LabelColorPicker value={color} onChange={setColor} />
      <input
        className="input grow"
        value={name}
        onChange={event => setName(event.target.value)}
        placeholder={translate('labels.newPlaceholder')}
        aria-label={translate('labels.newPlaceholder')}
        maxLength={40}
      />
      <button className="btn btn-primary" type="submit" disabled={create.isPending || !name.trim()}>
        <Icon name="plus" size={14} />
        {translate('labels.add')}
      </button>
    </form>
  );
}

function useMoveLabel(labels: Label[]) {
  const update = useUpdateLabel();
  return (index: number, step: -1 | 1) => {
    const order = [...labels];
    const [moved] = order.splice(index, 1);
    if (!moved) return;
    order.splice(index + step, 0, moved);
    order.forEach((label, position) => {
      if (label.order !== position) update.mutate({ id: label.id, patch: { order: position } });
    });
  };
}

export function LabelsManager() {
  const { data, isLoading } = useLabels();
  const { data: tasks = [] } = useTasks();
  const labels = sortLabels(data ?? []);
  const counts = countByLabel(tasks);
  const move = useMoveLabel(labels);

  return (
    <>
      <NewLabelForm />
      {isLoading && <Skeleton lines={5} />}
      {!isLoading && !labels.length && <EmptyState icon="tag" title={translate('labels.emptyTitle')} text={translate('labels.emptyText')} />}
      {labels.length > 0 && (
        <ul className="lbl-list">
          {labels.map((label, index) => (
            <LabelRow
              key={label.id}
              label={label}
              count={counts.get(label.id) ?? 0}
              first={index === 0}
              last={index === labels.length - 1}
              onMove={step => move(index, step)}
            />
          ))}
        </ul>
      )}
    </>
  );
}
