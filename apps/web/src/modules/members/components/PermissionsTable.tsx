import { ROLES } from '@daybook/domain';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { roleName } from '@/modules/core/i18n/vocab-names';
import { Icon } from '../../core/components/Icon';

const PERMISSIONS: Array<[MessageKey, number, number]> = [
  ['members.permView', 1, 1],
  ['members.permComment', 1, 1],
  ['members.permTasks', 1, 1],
  ['members.permNotes', 1, 1],
  ['members.permCreateProjects', 1, 1],
  ['members.permDeleteProjects', 1, 0],
  ['members.permInvite', 1, 0],
  ['members.permRoles', 1, 0],
  ['members.permSettings', 1, 0],
];

export function PermissionsTable() {
  return (
    <div className="panel" style={{ overflowX: 'auto' }}>
      <table className="perm-t" style={{ minWidth: 560 }}>
        <thead>
          <tr>
            <th style={{ paddingLeft: 14 }}>{translate('members.permission')}</th>
            {ROLES.map(role => (
              <th key={role}>{roleName(role)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERMISSIONS.map(([label, ...flags]) => (
            <tr key={label}>
              <td style={{ paddingLeft: 14 }}>{translate(label)}</td>
              {flags.map((flag, index) => (
                <td key={ROLES[index] ?? index}>
                  {flag ? (
                    <span style={{ color: 'var(--green)', display: 'inline-flex' }} role="img" aria-label={translate('members.allowed')}>
                      <Icon name="check" size={15} />
                    </span>
                  ) : (
                    <span className="faint" style={{ display: 'inline-flex' }} role="img" aria-label={translate('members.notAllowed')}>
                      <Icon name="minus" size={15} />
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
