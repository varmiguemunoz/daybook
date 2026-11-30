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

export function TimeZoneCombobox({ value, onChange, labelledBy, describedBy }: Props) {
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const matches = useZoneSearch(query);
  const selected = zoneOption(value);
  const activeOption = open ? matches[active] : undefined;
  const optionId = (zone: string) => `${listId}-${zone.replace(/[^a-z0-9]/gi, '-')}`;

  function show(index: number) {
    setOpen(true);
    setActive(index);
    const zone = matches[index]?.zone;
    if (zone) requestAnimationFrame(() => list.current?.querySelector(`#${CSS.escape(optionId(zone))}`)?.scrollIntoView({ block: 'nearest' }));
  }

  function choose(option: ZoneOption) {
    onChange(option.zone);
    setQuery(null);
    setOpen(false);
  }

  function openAtSelection() {
    const index = matches.findIndex(option => option.zone === value);
    show(Math.max(0, index));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const last = matches.length - 1;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) openAtSelection();
      else show(Math.min(last, active + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) openAtSelection();
      else show(Math.max(0, active - 1));
    } else if (event.key === 'Enter' && open && activeOption) {
      event.preventDefault();
      choose(activeOption);
    } else if (event.key === 'Escape' && (open || query !== null)) {
      event.preventDefault();
      setOpen(false);
      setQuery(null);
    }
  }

  return (
    <div className="tz-combo">
      <div className="tz-field">
        <Icon name="globe" size={14} />
        <input
          className="tz-input"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeOption ? optionId(activeOption.zone) : undefined}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          value={query ?? selected.label}
          placeholder={translate('zones.search')}
          spellCheck={false}
          onFocus={event => event.currentTarget.select()}
          onClick={() => (open ? setOpen(false) : openAtSelection())}
          onChange={event => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(0);
          }}
          onBlur={() => {
            setOpen(false);
            setQuery(null);
          }}
          onKeyDown={onKeyDown}
        />
        <Icon name="chevrons-up-down" size={14} />
      </div>
      {open && (
        <ul ref={list} id={listId} className="tz-list" role="listbox" aria-labelledby={labelledBy}>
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
                {options.map(option => {
                  const index = matches.indexOf(option);
                  return (
                    <li
                      key={option.zone}
                      id={optionId(option.zone)}
                      role="option"
                      aria-selected={option.zone === value}
                      className={`tz-option ${index === active ? 'active' : ''}`.trim()}
                      onPointerDown={event => event.preventDefault()}
                      onPointerMove={() => index !== active && setActive(index)}
                      onClick={() => choose(option)}
                    >
                      <span className="tz-offset">{option.label.split(' ')[0]}</span>
                      <span className="trunc">{option.city}</span>
                      <span className="tz-zone">{option.zone}</span>
                      {option.zone === value && <Icon name="check" size={14} className="ck" />}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
