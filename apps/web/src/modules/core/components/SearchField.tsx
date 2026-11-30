import { Icon } from './Icon';
import { translate } from '@/modules/core/i18n/i18n';

export function SearchField({ value, onChange, placeholder = translate('toolbar.searchTasks') }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <div className="inwrap">
      <Icon name="search" size={13} />
      <input
        className="input search-sm"
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={event => onChange(event.target.value)}
      />
    </div>
  );
}
