import { translate } from '@/modules/core/i18n/i18n';

interface Props {
  value: number;
  label: string;
  tone?: 'bad' | 'warn' | '';
  onClick: () => void;
}

export function StatButton({ value, label, tone = '', onClick }: Props) {
  return (
    <button type="button" className={`stat-btn ${value > 0 ? tone : ''}`.trim()} onClick={onClick} aria-label={translate('home.showList', { count: value, name: label })}>
      <span className="stat-value numeral">{value}</span>
      <span className="stat-label">{label}</span>
    </button>
  );
}
