import { useState, type KeyboardEvent } from 'react';
import type { Label, LabelColor } from '@daybook/domain';
import { ConfirmDialog } from '@/modules/core/components/ConfirmDialog';
import { Icon } from '@/modules/core/components/Icon';
import { showToast } from '@/modules/core/components/Toast';
import { translate } from '@/modules/core/i18n/i18n';
import { taskCount } from '@/modules/core/i18n/vocab-names';
import { failureMessage } from '@/modules/core/services/api-client';
import { useDeleteLabel, useUpdateLabel } from '../services/queries';
import { LabelColorPicker } from './LabelColorPicker';

function LabelName({ label }: { label: Label }) {
  const [name, setName] = useState(label.name);
  const update = useUpdateLabel();

  function commit() {
    const next = name.trim();
    if (!next || next === label.name) return setName(label.name);
    update.mutate(
      { id: label.id, patch: { name: next } },
      {
        onError: error => {
          setName(label.name);
          showToast(failureMessage(error, translate('labels.saveFailed')), 'error');
        },
      },
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') event.currentTarget.blur();
    if (event.key === 'Escape') {
      setName(label.name);
      event.currentTarget.blur();
    }
  }

  return (
    <input
      className="lbl-name"
      value={name}
      onChange={event => setName(event.target.value)}
      onBlur={commit}
      onKeyDown={onKeyDown}
      maxLength={40}
      aria-label={translate('labels.rename', { name: label.name })}
    />
  );
}

interface RowProps {
  label: Label;
  count: number;
  first: boolean;
  last: boolean;
  onMove: (step: -1 | 1) => void;
}

function RowButton({
  icon,
  label,
  tip,
  disabled,
  danger,
  onClick,
}: {
  icon: string;
  label: string;
  tip: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`ibtn ibtn-sm ${danger ? 'danger' : ''}`.trim()} onClick={onClick} disabled={disabled} aria-label={label} data-tip={tip}>
      <Icon name={icon} size={14} />
    </button>
  );
}

function showFailure(key: 'labels.saveFailed' | 'labels.deleteFailed') {
  return (error: unknown) => showToast(failureMessage(error, translate(key)), 'error');
}

function DeleteLabel({ label, count }: { label: Label; count: number }) {
  const remove = useDeleteLabel();
  const [confirming, setConfirming] = useState(false);

  function confirmDelete() {
    remove.mutate(label.id, {
      onSuccess: () => showToast(translate('labels.deleted', { name: label.name }), 'success'),
      onError: showFailure('labels.deleteFailed'),
    });
  }

  return (
    <>
      <RowButton
        icon="trash-2"
        label={translate('labels.delete', { name: label.name })}
        tip={translate('dialog.delete')}
        danger
        onClick={() => setConfirming(true)}
      />
      <ConfirmDialog
        open={confirming}
        title={translate('labels.deleteTitle', { name: label.name })}
        message={count ? translate('labels.deleteUsed', { count: taskCount(count) }) : translate('labels.deleteUnused')}
        onConfirm={confirmDelete}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}

export function LabelRow({ label, count, first, last, onMove }: RowProps) {
  const update = useUpdateLabel();
  const recolor = (color: LabelColor) => update.mutate({ id: label.id, patch: { color } }, { onError: showFailure('labels.saveFailed') });

  return (
    <li className="lbl-row">
      <LabelColorPicker value={label.color} onChange={recolor} />
      <LabelName key={label.name} label={label} />
      <span className="lbl-count num">{taskCount(count)}</span>
      <span className="lbl-actions">
        <RowButton
          icon="arrow-up"
          label={translate('labels.moveUp', { name: label.name })}
          tip={translate('labels.moveUpShort')}
          disabled={first}
          onClick={() => onMove(-1)}
        />
        <RowButton
          icon="arrow-down"
          label={translate('labels.moveDown', { name: label.name })}
          tip={translate('labels.moveDownShort')}
          disabled={last}
          onClick={() => onMove(1)}
        />
        <DeleteLabel label={label} count={count} />
      </span>
    </li>
  );
}
