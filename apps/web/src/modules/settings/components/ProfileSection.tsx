import { useId, useState } from 'react';
import { useUser } from '@clerk/react';
import type { Member } from '@daybook/domain';
import { Avatar } from '@/modules/core/components/Avatar';
import { showToast } from '@/modules/core/components/Toast';
import { browserTimeZone, translate } from '@/modules/core/i18n/i18n';
import { useUpdateMember } from '@/modules/members/services/queries';
import { zoneOption } from '../lib/time-zones';
import { roleName } from '@/modules/core/i18n/vocab-names';
import { TimeZoneCombobox } from './TimeZoneCombobox';

function ProfileIdentity({ me }: { me: Member }) {
  return (
    <div className="row" style={{ gap: 14, marginBottom: 18 }}>
      <Avatar member={me} className="md" tip={false} />
      <div>
        <div className="t" style={{ fontWeight: 600 }}>
          {me.name}
        </div>
        <div className="d">{me.email}</div>
      </div>
    </div>
  );
}

function TextRow({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="srow">
      <div>
        <label className="t" htmlFor={id}>
          {label}
        </label>
      </div>
      <div className="row">
        <input id={id} className="input" value={value} placeholder={placeholder} onChange={event => onChange(event.target.value)} />
      </div>
    </div>
  );
}

function TimeZoneRow({ value, onChange }: { value: string; onChange: (zone: string) => void }) {
  const labelId = useId();
  const hintId = useId();
  const browser = browserTimeZone();
  const suggest = value === 'UTC' && browser !== 'UTC';

  return (
    <div className="srow tz-row">
      <div>
        <div className="t" id={labelId}>
          {translate('settings.timezone')}
        </div>
        <div className="d" id={hintId}>
          {translate('settings.timezoneHint')}
        </div>
      </div>
      <div className="tz-cell">
        <TimeZoneCombobox value={value} onChange={onChange} labelledBy={labelId} describedBy={hintId} />
        {suggest && (
          <button type="button" className="btn btn-ghost btn-sm tz-suggest" onClick={() => onChange(browser)}>
            {translate('settings.useBrowserZone', { zone: zoneOption(browser).label })}
          </button>
        )}
      </div>
    </div>
  );
}

function RoleRow({ roleLabel }: { roleLabel: string }) {
  return (
    <div className="srow">
      <div>
        <div className="t">{translate('settings.role')}</div>
        <div className="d">{translate('settings.roleHint')}</div>
      </div>
      <div className="row">
        <span className="pillbtn">{roleLabel}</span>
      </div>
    </div>
  );
}

function useSaveProfile(me: Member) {
  const update = useUpdateMember(me.id);
  const { user } = useUser();

  async function save(name: string, title: string, timezone: string) {
    if (!user) return;
    const [firstName = '', ...lastNames] = name.trim().split(/\s+/);
    try {
      await Promise.all([user.update({ firstName, lastName: lastNames.join(' ') }), update.mutateAsync({ title, timezone })]);
      showToast(translate('settings.profileUpdated'), 'success');
    } catch {
      showToast(translate('settings.profileFailed'), 'error');
    }
  }

  return { save, pending: update.isPending };
}

export function ProfileSection({ me }: { me: Member }) {
  const [name, setName] = useState(me.name);
  const [title, setTitle] = useState(me.title);
  const [timezone, setTimezone] = useState(me.timezone || 'UTC');
  const profile = useSaveProfile(me);

  return (
    <>
      <h1>{translate('settings.profileTitle')}</h1>
      <p className="lead">{translate('settings.profileLead')}</p>
      <form
        className="sblock"
        style={{ marginTop: 0 }}
        onSubmit={event => {
          event.preventDefault();
          void profile.save(name, title, timezone);
        }}
      >
        <ProfileIdentity me={me} />
        <TextRow label={translate('settings.name')} value={name} onChange={setName} />
        <TextRow label={translate('settings.jobTitle')} value={title} placeholder={translate('settings.jobTitlePlaceholder')} onChange={setTitle} />
        <TimeZoneRow value={timezone} onChange={setTimezone} />
        <RoleRow roleLabel={roleName(me.role)} />
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
          <button className="btn btn-primary" type="submit" disabled={profile.pending || !name.trim()}>
            {profile.pending ? translate('settings.saving') : translate('settings.save')}
          </button>
        </div>
      </form>
    </>
  );
}
