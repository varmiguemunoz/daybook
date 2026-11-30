import { ROLES, type Role } from '@daybook/domain';
import { translate } from '@/modules/core/i18n/i18n';
import { roleName } from '@/modules/core/i18n/vocab-names';
import { Icon } from '../../core/components/Icon';

interface Props {
  query: string;
  role: string;
  onQuery: (value: string) => void;
  onRole: (value: string) => void;
}

export function MembersToolbar({ query, role, onQuery, onRole }: Props) {
  return (
    <div className="row" style={{ marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
      <div className="inwrap">
        <Icon name="search" size={13} />
        <input
          className="input search-sm"
          placeholder={translate('members.search')}
          aria-label={translate('members.searchLabel')}
          value={query}
          onChange={event => onQuery(event.target.value)}
        />
      </div>
      <div className="seg" role="group" aria-label={translate('members.roleFilter')}>
        {['all', ...ROLES].map(value => (
          <button key={value} type="button" className={role === value ? 'on' : ''} aria-pressed={role === value} onClick={() => onRole(value)}>
            {value === 'all' ? translate('members.allRoles') : roleName(value as Role)}
          </button>
        ))}
      </div>
    </div>
  );
}
