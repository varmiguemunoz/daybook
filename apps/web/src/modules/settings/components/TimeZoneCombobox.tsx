import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@/modules/core/components/Icon';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { allZoneOptions, groupByRegion, normalize, zoneOption, type ZoneOption } from '../lib/time-zones';

interface Props {
  value: string;
  onChange: (zone: string) => void;
  labelledBy: string;
  describedBy?: string;
}

const KNOWN_REGIONS = ['Africa', 'America', 'Antarctica', 'Arctic', 'Asia', 'Atlantic', 'Australia', 'Europe', 'Indian', 'Pacific', 'Etc'];

function regionName(region: string): string {
  return KNOWN_REGIONS.includes(region) ? translate(`zones.${region}` as MessageKey) : region;
}

function useZoneSearch(query: string | null) {
  const options = useMemo(() => allZoneOptions(), []);
  const needle = normalize(query ?? '').trim();
  return needle ? options.filter(option => option.search.includes(needle)) : options;
}

function useComboState(value: string, onChange: (zone: string) => void) {
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const matches = useZoneSearch(query);
  const optionId = (zone: string) => `${listId}-${zone.replace(/[^a-z0-9]/gi, '-')}`;

  function show(index: number) {
    setOpen(true);
    setActive(index);
    const zone = matches[index]?.zone;
    if (zone) requestAnimationFrame(() => list.current?.querySelector(`#${CSS.escape(optionId(zone))}`)?.scrollIntoView({ block: 'nearest' }));
  }

  function close() {
    setOpen(false);
    setQuery(null);
  }

  function choose(option: ZoneOption) {
    onChange(option.zone);
    close();
  }

  function openAtSelection() {
    show(
      Math.max(
        0,
        matches.findIndex(option => option.zone === value),
      ),
    );
  }

  function type(text: string) {
    setQuery(text);
    setOpen(true);
    setActive(0);
  }

  return { query, open, setOpen, active, setActive, listId, list, matches, optionId, show, close, choose, openAtSelection, type };
}

type Combo = ReturnType<typeof useComboState>;

function moveActive(combo: Combo, step: 1 | -1) {
  if (!combo.open) return combo.openAtSelection();
  combo.show(Math.max(0, Math.min(combo.matches.length - 1, combo.active + step)));
}

// Returns whether the key was handled, so the caller can stop the browser default.
function runComboKey(key: string, combo: Combo): boolean {
  const activeOption = combo.open ? combo.matches[combo.active] : undefined;
  if (key === 'ArrowDown' || key === 'ArrowUp') moveActive(combo, key === 'ArrowDown' ? 1 : -1);
  else if (key === 'Enter' && activeOption) combo.choose(activeOption);
  else if (key === 'Escape' && (combo.open || combo.query !== null)) combo.close();
  else return false;
  return true;
}

function ZoneItem({ option, index, combo, value }: { option: ZoneOption; index: number; combo: Combo; value: string }) {
  return (
    <li
      id={combo.optionId(option.zone)}
      role="option"
      aria-selected={option.zone === value}
      className={`tz-option ${index === combo.active ? 'active' : ''}`.trim()}
      onPointerDown={event => event.preventDefault()}
      onPointerMove={() => index !== combo.active && combo.setActive(index)}
      onClick={() => combo.choose(option)}
    >
      <span className="tz-offset">{option.label.split(' ')[0]}</span>
      <span className="trunc">{option.city}</span>
      <span className="tz-zone">{option.zone}</span>
      {option.zone === value && <Icon name="check" size={14} className="ck" />}
    </li>
  );
}

function ZoneList({ combo, value, labelledBy }: { combo: Combo; value: string; labelledBy: string }) {
  const { listId, matches } = combo;
  return (
    <ul ref={combo.list} id={listId} className="tz-list" role="listbox" aria-labelledby={labelledBy}>
      {matches.length === 0 && (
        <li className="tz-empty" role="presentation">
          {translate('zones.noMatch')}
        </li>
      )}
      {groupByRegion(matches).map(([region, options]) => (
        <li key={region} role="presentation">
          <div className="tz-region" id={`${listId}-${region}`} role="presentation">
            {regionName(region)}
          </div>
          <ul role="group" aria-labelledby={`${listId}-${region}`}>
            {options.map(option => (
              <ZoneItem key={option.zone} option={option} index={matches.indexOf(option)} combo={combo} value={value} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export function TimeZoneCombobox({ value, onChange, labelledBy, describedBy }: Props) {
  const combo = useComboState(value, onChange);
  const activeOption = combo.open ? combo.matches[combo.active] : undefined;

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (runComboKey(event.key, combo)) event.preventDefault();
  }

  return (
    <div className="tz-combo">
      <div className="tz-field">
        <Icon name="globe" size={14} />
        <input
          className="tz-input"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={combo.open}
          aria-controls={combo.listId}
          aria-activedescendant={activeOption ? combo.optionId(activeOption.zone) : undefined}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          value={combo.query ?? zoneOption(value).label}
          placeholder={translate('zones.search')}
          spellCheck={false}
          onFocus={event => event.currentTarget.select()}
          onClick={() => (combo.open ? combo.setOpen(false) : combo.openAtSelection())}
          onChange={event => combo.type(event.target.value)}
          onBlur={combo.close}
          onKeyDown={onKeyDown}
        />
        <Icon name="chevrons-up-down" size={14} />
      </div>
      {combo.open && <ZoneList combo={combo} value={value} labelledBy={labelledBy} />}
    </div>
  );
}
