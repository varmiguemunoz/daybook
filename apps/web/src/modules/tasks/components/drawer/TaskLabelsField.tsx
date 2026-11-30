import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react';
import { LABEL_IDS, type LabelId, type Task } from '@daybook/domain';
import { Icon } from '@/modules/core/components/Icon';
import { moveFocus } from '@/modules/core/components/OptionMenu';
import { Popover } from '@/modules/core/components/Popover';
import { LabelChip } from '@/modules/core/components/vocab';
import { translate } from '@/modules/core/i18n/i18n';
import { labelName } from '@/modules/core/i18n/vocab-names';
import { useUpdateTask } from '../../services/queries';

const stop = (event: SyntheticEvent) => event.stopPropagation();

function toggled(labels: LabelId[], label: LabelId): LabelId[] {
  return labels.includes(label) ? labels.filter(current => current !== label) : [...labels, label];
}

function LabelOptions({ selected, onToggle, onDismiss }: { selected: LabelId[]; onToggle: (label: LabelId) => void; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('[role="menuitemcheckbox"]')?.focus();
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Tab') onDismiss();
    else if (moveFocus(event.currentTarget, event.key)) event.preventDefault();
  }

  return (
    <div ref={ref} role="menu" aria-label={translate('drawer.labels')} onClick={stop} onPointerDown={stop} onKeyDown={onKeyDown}>
      {LABEL_IDS.map(label => (
        <button key={label} type="button" className="mi" role="menuitemcheckbox" tabIndex={-1} aria-checked={selected.includes(label)} onClick={() => onToggle(label)}>
          <LabelChip label={label} />
          <span className="sp" />
          {selected.includes(label) && <Icon name="check" size={14} className="ck" />}
        </button>
      ))}
    </div>
  );
}

export function TaskLabelsField({ task }: { task: Task }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const update = useUpdateTask();
  const names = task.labels.map(labelName).join(', ');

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
        {task.labels.length ? (
          task.labels.map(label => <LabelChip key={label} label={label} />)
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
          onToggle={label => update.mutate({ id: task.id, patch: { labels: toggled(task.labels, label) } })}
          onDismiss={() => setAnchor(null)}
        />
      </Popover>
    </>
  );
}
