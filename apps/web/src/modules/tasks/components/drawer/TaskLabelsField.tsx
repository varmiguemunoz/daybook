import { useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react';
import type { Label, Task } from '@daybook/domain';
import { Icon } from '@/modules/core/components/Icon';
import { moveFocus } from '@/modules/core/components/OptionMenu';
import { Popover } from '@/modules/core/components/Popover';
import { LabelChip } from '@/modules/core/components/vocab';
import { showToast } from '@/modules/core/components/Toast';
import { translate } from '@/modules/core/i18n/i18n';
import { failureMessage } from '@/modules/core/services/api-client';
import { TaskLabelChips } from '@/modules/labels/components/TaskLabelChips';
import { sortLabels, useCreateLabel, useLabelMap, useLabels } from '@/modules/labels/services/queries';
import { useUpdateTask } from '../../services/queries';

const stop = (event: SyntheticEvent) => event.stopPropagation();

function toggled(labels: string[], id: string): string[] {
  return labels.includes(id) ? labels.filter(current => current !== id) : [...labels, id];
}

function matching(labels: Label[], query: string): Label[] {
  const term = query.trim().toLocaleLowerCase();
  return term ? labels.filter(label => label.name.toLocaleLowerCase().includes(term)) : labels;
}

function useLabelSearch(onCreated: (id: string) => void) {
  const [query, setQuery] = useState('');
  const { data: labels = [] } = useLabels();
  const create = useCreateLabel();
  const name = query.trim();
  const shown = matching(sortLabels(labels), query);
  const canCreate = name.length > 0 && !labels.some(label => label.name.toLocaleLowerCase() === name.toLocaleLowerCase());

  function createLabel() {
    create.mutate(
      { name },
      {
        onSuccess: label => {
          onCreated(label.id);
          setQuery('');
        },
        onError: error => showToast(failureMessage(error, translate('labels.createFailed')), 'error'),
      },
    );
  }

  return { query, setQuery, name, shown, canCreate, creating: create.isPending, createLabel };
}

interface OptionsProps {
  selected: string[];
  onToggle: (id: string) => void;
  onDismiss: () => void;
}

function CreateLabelOption({ name, pending, onCreate }: { name: string; pending: boolean; onCreate: () => void }) {
  return (
    <button type="button" className="mi" role="menuitemcheckbox" aria-checked={false} tabIndex={-1} onClick={onCreate} disabled={pending}>
      <Icon name="plus" size={14} className="i" />
      <span className="trunc">{translate('labels.createNamed', { name })}</span>
    </button>
  );
}

function LabelOptions({ selected, onToggle, onDismiss }: OptionsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const search = useLabelSearch(onToggle);

  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    const first = search.shown[0];
    if (event.key === 'ArrowDown') listRef.current?.querySelector<HTMLButtonElement>('[role="menuitemcheckbox"]')?.focus();
    else if (event.key === 'Enter' && first) onToggle(first.id);
    else if (event.key === 'Enter' && search.canCreate) search.createLabel();
    else return;
    event.preventDefault();
  }

  function onListKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Tab') onDismiss();
    else if (moveFocus(event.currentTarget, event.key)) event.preventDefault();
  }

  return (
    <div className="lblpick" onClick={stop} onPointerDown={stop}>
      <input
        className="lblpick-q"
        value={search.query}
        onChange={event => search.setQuery(event.target.value)}
        onKeyDown={onSearchKey}
        placeholder={translate('labels.search')}
        aria-label={translate('labels.search')}
        maxLength={40}
        autoFocus
      />
      <div ref={listRef} role="menu" aria-label={translate('drawer.labels')} onKeyDown={onListKey}>
        <LabelChoices labels={search.shown} selected={selected} onToggle={onToggle} />
        {!search.shown.length && !search.canCreate && <p className="lblpick-empty">{translate('labels.none')}</p>}
        {search.canCreate && <CreateLabelOption name={search.name} pending={search.creating} onCreate={search.createLabel} />}
      </div>
    </div>
  );
}

function LabelChoices({ labels, selected, onToggle }: { labels: Label[]; selected: string[]; onToggle: (id: string) => void }) {
  return labels.map(label => (
    <button
      key={label.id}
      type="button"
      className="mi"
      role="menuitemcheckbox"
      tabIndex={-1}
      aria-checked={selected.includes(label.id)}
      onClick={() => onToggle(label.id)}
    >
      <LabelChip label={label} />
      <span className="sp" />
      {selected.includes(label.id) && <Icon name="check" size={14} className="ck" />}
    </button>
  ));
}

export function TaskLabelsField({ task }: { task: Task }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const update = useUpdateTask();
  const labels = useLabelMap();
  const names = task.labels.flatMap(id => labels.get(id)?.name ?? []).join(', ');
  const hasLabels = task.labels.some(id => labels.has(id));

  return (
    <>
      <button
        type="button"
        className="pillbtn td-labels"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-label={names ? `${translate('drawer.labels')}: ${names}` : translate('drawer.addLabels')}
        onPointerDown={stop}
        onClick={event => setAnchor(anchor ? null : event.currentTarget)}
      >
        {hasLabels ? (
          <TaskLabelChips ids={task.labels} />
        ) : (
          <>
            <Icon name="tag" size={14} />
            <span className="td-empty">{translate('drawer.addLabels')}</span>
          </>
        )}
      </button>
      <Popover open={Boolean(anchor)} anchor={anchor} onClose={() => setAnchor(null)} className="pop enter">
        <LabelOptions
          selected={task.labels}
          onToggle={id => update.mutate({ id: task.id, patch: { labels: toggled(task.labels, id) } })}
          onDismiss={() => setAnchor(null)}
        />
      </Popover>
    </>
  );
}
