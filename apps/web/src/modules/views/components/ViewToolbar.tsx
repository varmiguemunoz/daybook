import type { ReactNode } from 'react';
import { Icon } from '../../core/components/Icon';
import { SearchField } from '../../core/components/SearchField';
import { translate } from '@/modules/core/i18n/i18n';

interface Props {
  query: string;
  onQuery: (value: string) => void;
  placeholder?: string;
  filter?: ReactNode;
  sortLabel?: string;
  onCycleSort?: () => void;
  groupLabel?: string;
  onCycleGroup?: () => void;
  right?: ReactNode;
}

export function ViewToolbar({ query, onQuery, placeholder, filter, sortLabel, onCycleSort, groupLabel, onCycleGroup, right }: Props) {
  return (
    <div className="toolbar" role="toolbar">
      <SearchField value={query} onChange={onQuery} placeholder={placeholder} />
      {filter}
      {sortLabel && (
        <button className="btn btn-ghost" type="button" onClick={onCycleSort} aria-label={translate('toolbar.sortValue', { value: sortLabel })} data-tip={translate('toolbar.sortTip')}>
          <Icon name="arrow-up-down" size={14} />
          <span className="hide-m">{translate('toolbar.sort')}:</span> {sortLabel}
        </button>
      )}
      {groupLabel && (
        <button className="btn btn-ghost" type="button" onClick={onCycleGroup} aria-label={translate('toolbar.groupValue', { value: groupLabel })} data-tip={translate('toolbar.groupTip')}>
          <Icon name="rows-3" size={14} />
          <span className="hide-m">{translate('toolbar.group')}:</span> {groupLabel}
        </button>
      )}
      <span className="sp" />
      {right}
    </div>
  );
}
