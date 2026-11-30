import { useState, type ReactNode } from 'react';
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

export function DatePicker({ value, onChange, label = translate('tasks.dueDate'), className = 'btn btn-secondary btn-sm', children }: Props) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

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
        onPointerDown={event => event.stopPropagation()}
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
        <div onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
          <DayPicker
            mode="single"
            selected={fromIso(value)}
            onSelect={date => {
              onChange(toIso(date));
              setOpen(false);
            }}
          />
          {value && (
            <button
              type="button"
              className="btn btn-ghost btn-sm dp-clear"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              <Icon name="x" size={13} />
              {translate('drawer.clearDate')}
            </button>
          )}
        </div>
      </Popover>
    </>
  );
}
