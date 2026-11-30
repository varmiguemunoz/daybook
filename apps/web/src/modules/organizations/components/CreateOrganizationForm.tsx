import { useState, type FormEvent } from 'react';
import { useOrganizationList } from '@clerk/react';
import { isClerkAPIResponseError } from '@clerk/react/errors';
import { translate } from '@/modules/core/i18n/i18n';


function useCreateOrganization(onCreated?: () => void) {
  const { createOrganization, setActive } = useOrganizationList();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function create(name: string) {
    if (!createOrganization || !setActive) return;
    setPending(true);
    setError('');
    try {
      const organization = await createOrganization({ name });
      await setActive({ organization: organization.id });
      onCreated?.();
    } catch (cause) {
      setError(isClerkAPIResponseError(cause) ? (cause.errors[0]?.longMessage ?? translate('org.createFailed')) : translate('org.createFailed'));
    } finally {
      setPending(false);
    }
  }

  return { create, pending, error };
}

export function CreateOrganizationForm({ onCreated }: { onCreated?: () => void }) {
  const [name, setName] = useState('');
  const { create, pending, error } = useCreateOrganization(onCreated);

  function submit(event: FormEvent) {
    event.preventDefault();
    void create(name.trim());
  }

  return (
    <form className="col" style={{ gap: 14 }} onSubmit={submit}>
      <div className="field">
        <label className="label" htmlFor="organization-name">
          {translate('misc.orgName')}
        </label>
        <input
          id="organization-name"
          className="input input-lg"
          value={name}
          onChange={event => setName(event.target.value)}
          placeholder={translate('org.namePlaceholder')}
          maxLength={64}
          autoFocus
          aria-invalid={Boolean(error)}
          aria-describedby="organization-name-note"
        />
        <p id="organization-name-note" className={error ? 'err' : 'hint'} role={error ? 'alert' : undefined}>
          {error || translate('org.nameHint')}
        </p>
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending || !name.trim()}>
        {translate(pending ? 'org.creating' : 'org.create')}
      </button>
    </form>
  );
}
