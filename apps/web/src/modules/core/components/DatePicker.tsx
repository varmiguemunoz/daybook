import { useState, type ReactNode, type SyntheticEvent } from 'react';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { Popover } from './Popover';
import { Icon } from './Icon';
import { translate } from '@/modules/core/i18n/i18n';

interface Props {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  className?: string;
  children?: ReactNode;
}

function toIso(date: Date | undefined): string {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function fromIso(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

const stop = (event: SyntheticEvent) => event.stopPropagation();

function Calendar({ value, onPick }: { value: string; onPick: (value: string) => void }) {
  return (
    <div onClick={stop} onPointerDown={stop}>
      <DayPicker mode="single" selected={fromIso(value)} onSelect={date => onPick(toIso(date))} />
      {value && (
        <button type="button" className="btn btn-ghost btn-sm dp-clear" onClick={() => onPick('')}>
          <Icon name="x" size={13} />
          {translate('drawer.clearDate')}
        </button>
      )}
    </div>
  );
}

export function DatePicker({ value, onChange, label = translate('tasks.dueDate'), className = 'btn btn-secondary btn-sm', children }: Props) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

  function pick(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        className={className}
        onClick={event => {
          event.stopPropagation();
          setOpen(current => !current);
        }}
        onPointerDown={stop}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {children ?? (
          <>
            <Icon name="calendar" size={13} />
            {value || translate('tasks.setDate')}
          </>
        )}
      </button>
      <Popover open={open} anchor={anchor} onClose={() => setOpen(false)}>
        <Calendar value={value} onPick={pick} />
      </Popover>
    </>
  );
}
