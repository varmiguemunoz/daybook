import { Icon } from '../../core/components/Icon';
import type { Theme } from '@daybook/domain';
import { useSetTheme, useTheme } from '../hooks/use-theme';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

const THEMES: Array<[Theme, MessageKey]> = [
  ['light', 'settings.themeLight'],
  ['dark', 'settings.themeDark'],
];

export function ThemeCards() {
  const saved = useTheme();
  const setTheme = useSetTheme();
  const theme = setTheme.isPending ? setTheme.variables : saved;

  return (
    <div className="themecards" style={{ marginTop: 12 }} role="radiogroup" aria-label={translate('appearance.theme')}>
      {THEMES.map(([value, label]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          className={`tcard ${theme === value ? 'on' : ''}`.trim()}
          data-theme-preview={value}
          onClick={() => theme !== value && setTheme.mutate(value)}
        >
          <div className="tprev">
            <span className="s" />
            <span className="m" />
          </div>
          <span>{translate(label)}</span>
          {theme === value && <Icon name="check" size={14} />}
        </button>
      ))}
    </div>
  );
}
