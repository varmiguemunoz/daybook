import type { ActivityKind, Member } from '@daybook/domain';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import type { ActivityFilter } from '../services/queries';

const KINDS: Array<[ActivityKind, MessageKey]> = [
  ['all', 'activity.filterAll'],
  ['status', 'activity.filterStatus'],
  ['comments', 'activity.filterComments'],
];

interface Props {
  filter: ActivityFilter;
  members: Member[];
  onChange: (filter: ActivityFilter) => void;
}

export function ActivityFilters({ filter, members, onChange }: Props) {
  return (
    <div className="feed-filters">
      <div className="seg" role="group" aria-label={translate('activity.filterKind')}>
        {KINDS.map(([kind, label]) => (
          <button key={kind} type="button" className={filter.kind === kind ? 'on' : ''} aria-pressed={filter.kind === kind} onClick={() => onChange({ ...filter, kind })}>
            {translate(label)}
          </button>
        ))}
      </div>
      <select
        className="select feed-person"
        aria-label={translate('activity.filterPerson')}
        value={filter.actorId ?? ''}
        onChange={event => onChange({ ...filter, actorId: event.target.value || null })}
      >
        <option value="">{translate('activity.everyone')}</option>
        {members.map(member => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </select>
    </div>
  );
}
