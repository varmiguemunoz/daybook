import { useState } from 'react';
import { LABEL_COLORS, type LabelColor } from '@daybook/domain';
import { Popover } from '@/modules/core/components/Popover';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

export function colorName(color: LabelColor): string {
  return translate(`labels.color.${color}` as MessageKey);
}

export function LabelColorPicker({ value, onChange }: { value: LabelColor; onChange: (color: LabelColor) => void }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

  function choose(color: LabelColor) {
    onChange(color);
    setAnchor(null);
  }

  return (
    <>
      <button
        type="button"
        className="lbl-swatch"
        style={{ ['--c' as string]: `var(--${value})` }}
        aria-haspopup="true"
        aria-expanded={Boolean(anchor)}
        aria-label={translate('labels.colorOf', { color: colorName(value) })}
        data-tip={colorName(value)}
        onClick={event => setAnchor(anchor ? null : event.currentTarget)}
      />
      <Popover open={Boolean(anchor)} anchor={anchor} onClose={() => setAnchor(null)} className="pop enter">
        <div className="lbl-colors" role="radiogroup" aria-label={translate('labels.colorLabel')}>
          {LABEL_COLORS.map(color => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={color === value}
              aria-label={colorName(color)}
              data-tip={colorName(color)}
              className="lbl-swatch"
              style={{ ['--c' as string]: `var(--${color})` }}
              onClick={() => choose(color)}
            />
          ))}
        </div>
      </Popover>
    </>
  );
}
