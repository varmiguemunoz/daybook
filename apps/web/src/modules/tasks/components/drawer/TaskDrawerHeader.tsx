import { useEffect, useState } from 'react';
import type { Task } from '@daybook/domain';
import { ConfirmDialog } from '@/modules/core/components/ConfirmDialog';
import { Icon } from '@/modules/core/components/Icon';
import { announce } from '@/modules/core/components/Announcer';
import { showToast } from '@/modules/core/components/Toast';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { useDeleteTasks } from '../../services/queries';
import { taskLink } from '../../hooks/use-task-link';
import { useSaveState, type SaveState } from '../../hooks/use-save-state';
import type { Step } from '../../lib/task-neighbors';

interface Props {
  task: Task;
  canStep: Record<Step, boolean>;
  onStep: (step: Step) => void;
  onClose: () => void;
}

const SAVE_LABEL: Record<Exclude<SaveState, 'idle'>, MessageKey> = {
  saving: 'drawer.saving',
  saved: 'drawer.saved',
  failed: 'drawer.saveFailed',
};

function SaveIndicator() {
  const state = useSaveState();
  return (
    <span className={`td-save ${state}`} role="status">
      {state === 'saving' && <span className="td-save-dot" aria-hidden="true" />}
      {state === 'saved' && <Icon name="check" size={13} />}
      {state === 'failed' && <Icon name="circle-alert" size={13} />}
      {state !== 'idle' && translate(SAVE_LABEL[state])}
    </span>
  );
}

function CopyLinkButton({ taskKey }: { taskKey: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1_600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function copy() {
    navigator.clipboard
      .writeText(taskLink(taskKey))
      .then(() => {
        setCopied(true);
        announce(translate('drawer.linkCopied'));
      })
      .catch(() => undefined);
  }

  const label = translate(copied ? 'drawer.linkCopied' : 'drawer.copyLink');
  return (
    <button type="button" className={`ibtn ${copied ? 'td-copied' : ''}`.trim()} onClick={copy} aria-label={label} data-tip={label}>
      <Icon name={copied ? 'check' : 'link'} size={15} />
    </button>
  );
}

function DeleteTaskButton({ task, onClose }: { task: Task; onClose: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const remove = useDeleteTasks();

  function destroy() {
    onClose();
    remove
      .mutateAsync([task.id])
      .then(() => showToast(translate('drawer.deleted', { key: task.key }), 'success'))
      .catch(() => undefined);
  }

  return (
    <>
      <button type="button" className="ibtn td-danger" onClick={() => setConfirming(true)} aria-label={translate('drawer.delete')} data-tip={translate('drawer.delete')}>
        <Icon name="trash-2" size={15} />
      </button>
      <ConfirmDialog
        open={confirming}
        title={translate('drawer.delete')}
        message={translate('drawer.deleteMessage', { key: task.key, title: task.title })}
        onConfirm={destroy}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}

function StepButton({ step, enabled, onStep }: { step: Step; enabled: boolean; onStep: (step: Step) => void }) {
  const label = translate(step < 0 ? 'drawer.previous' : 'drawer.next');
  return (
    <button type="button" className="ibtn" disabled={!enabled} onClick={() => onStep(step)} aria-label={label} data-tip={label} aria-keyshortcuts={step < 0 ? 'ArrowLeft' : 'ArrowRight'}>
      <Icon name={step < 0 ? 'chevron-up' : 'chevron-down'} size={16} />
    </button>
  );
}

export function TaskDrawerHeader({ task, canStep, onStep, onClose }: Props) {
  return (
    <header className="drawer-h td-head">
      <span className="td-key">{task.key}</span>
      <SaveIndicator />
      <span className="sp" />
      <div className="td-tools">
        <StepButton step={-1} enabled={canStep[-1]} onStep={onStep} />
        <StepButton step={1} enabled={canStep[1]} onStep={onStep} />
        <span className="td-sep" aria-hidden="true" />
        <CopyLinkButton taskKey={task.key} />
        <DeleteTaskButton task={task} onClose={onClose} />
        <button type="button" className="ibtn" onClick={onClose} aria-label={translate('dialog.close')} aria-keyshortcuts="Escape">
          <Icon name="x" size={16} />
        </button>
      </div>
    </header>
  );
}
