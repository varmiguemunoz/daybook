import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { MOD } from '@/modules/core/utils/platform';

const SHORTCUTS: Array<[MessageKey, string[]]> = [
  ['settings.keySearch', [MOD, 'K']],
  ['settings.keyMove', ['↑', '↓']],
  ['settings.keyClose', ['Esc']],
  ['settings.keySwitchTask', ['←', '→']],
  ['settings.keyReply', ['R']],
  ['settings.keyEditComment', ['E']],
  ['settings.keyEditLast', ['↑']],
  ['settings.keySend', ['Enter']],
  ['settings.keySaveDescription', [MOD, 'Enter']],
  ['settings.keySaveNote', [MOD, 'S']],
  ['settings.keyStopNote', ['Esc']],
  ['settings.keyPickNote', ['Enter']],
];

export function ShortcutsSection() {
  return (
    <>
      <h1>{translate('settings.shortcutsTitle')}</h1>
      <p className="lead">{translate('settings.shortcutsLead')}</p>
      <div className="sblock" style={{ marginTop: 0 }}>
        {SHORTCUTS.map(([label, keys]) => (
          <div key={label} className="srow">
            <div>
              <div className="t">{translate(label)}</div>
            </div>
            <div className="row" style={{ gap: 4 }}>
              {keys.map(key => (
                <kbd key={key}>{key}</kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
