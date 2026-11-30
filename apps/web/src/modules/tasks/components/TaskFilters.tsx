import { Fragment, useState } from 'react';
import type { Member } from '@daybook/domain';
import { Icon } from '../../core/components/Icon';
import type { MenuOption } from '../../core/components/OptionMenu';
import { Popover } from '../../core/components/Popover';
import { LabelDot } from '../../core/components/vocab';
import { sortLabels, useLabels } from '@/modules/labels/services/queries';
import { EMPTY_FILTER, activeFilterCount, type TaskFilter } from '../../views/lib/view-model';
import { assigneeOptions, priorityOptions, statusOptions } from './task-options';
import { translate } from '@/modules/core/i18n/i18n';

interface Props {
  filter: TaskFilter;
  members: Member[];
  onChange: (filter: TaskFilter) => void;
}

function toggled<Value>(list: Value[], value: Value): Value[] {
  return list.includes(value) ? list.filter(item => item !== value) : [...list, value];
}

function FilterGroup<Value extends string>({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: MenuOption<Value>[];
  selected: Value[];
  onToggle: (value: Value) => void;
}) {
  return (
    <div role="group" aria-label={title}>
      <div className="mh">{title}</div>
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          className="mi"
          role="menuitemcheckbox"
          aria-checked={selected.includes(option.value)}
          onClick={() => onToggle(option.value)}
        >
          {option.icon}
          <span className="trunc">{option.label}</span>
          {selected.includes(option.value) && <Icon name="check" size={14} className="ck" />}
        </button>
      ))}
    </div>
  );
}

function useLabelOptions(): MenuOption<string>[] {
  const { data: labels = [] } = useLabels();
  return sortLabels(labels).map(label => ({ value: label.id, label: label.name, icon: <LabelDot color={label.color} /> }));
}

type ListFilter = 'status' | 'priority' | 'assignee' | 'label';

interface Section {
  key: ListFilter;
  title: string;
  options: MenuOption<string>[];
}

function FilterSections({ filter, members, onChange }: Props) {
  const labelOptions = useLabelOptions();
  const sections: Section[] = [
    { key: 'status', title: translate('group.status'), options: statusOptions() },
    { key: 'priority', title: translate('group.priority'), options: priorityOptions() },
    { key: 'assignee', title: translate('group.assignee'), options: assigneeOptions(members) },
    { key: 'label', title: translate('drawer.labels'), options: labelOptions },
  ];

  return sections
    .filter(section => section.options.length > 0)
    .map((section, index) => {
      const selected: string[] = filter[section.key];
      return (
        <Fragment key={section.key}>
          {index > 0 && <div className="msep" />}
          <FilterGroup
            title={section.title}
            options={section.options}
            selected={selected}
            onToggle={value => onChange({ ...filter, [section.key]: toggled(selected, value) } as TaskFilter)}
          />
        </Fragment>
      );
    });
}

function FocusGroup({ filter, onChange }: Pick<Props, 'filter' | 'onChange'>) {
  if (!filter.focus) return null;
  return (
    <>
      <FilterGroup
        title={translate('focus.title')}
        options={[{ value: filter.focus, label: translate(`focus.${filter.focus}`), icon: <Icon name="crosshair" size={14} /> }]}
        selected={[filter.focus]}
        onToggle={() => onChange({ ...filter, focus: null })}
      />
      <div className="msep" />
    </>
  );
}

function FilterMenu({ filter, members, onChange }: Props) {
  return (
    <div role="menu" aria-label={translate('tasks.filter')}>
      <FocusGroup filter={filter} onChange={onChange} />
      <FilterSections filter={filter} members={members} onChange={onChange} />
      {activeFilterCount(filter) > 0 && (
        <>
          <div className="msep" />
          <button type="button" className="mi" role="menuitem" onClick={() => onChange(EMPTY_FILTER)}>
            <Icon name="x" size={14} />
            {translate('toolbar.clearFilters')}
          </button>
        </>
      )}
    </div>
  );
}

export function TaskFilters({ filter, members, onChange }: Props) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const count = activeFilterCount(filter);

  return (
    <>
      <button
        className={`btn btn-ghost ${count ? 'on' : ''}`.trim()}
        type="button"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={event => setAnchor(anchor ? null : event.currentTarget)}
      >
        <Icon name="list-filter" size={14} />
        {translate('toolbar.filter')}
        {count > 0 && <span className="num">· {count}</span>}
      </button>
      <Popover open={Boolean(anchor)} anchor={anchor} onClose={() => setAnchor(null)} className="pop enter">
        <FilterMenu filter={filter} members={members} onChange={onChange} />
      </Popover>
      {filter.focus && (
        <button
          type="button"
          className="focus-chip"
          onClick={() => onChange({ ...filter, focus: null })}
          aria-label={translate('focus.clear', { name: translate(`focus.${filter.focus}`) })}
        >
          <Icon name="crosshair" size={13} />
          {translate(`focus.${filter.focus}`)}
          <Icon name="x" size={13} />
        </button>
      )}
    </>
  );
}
