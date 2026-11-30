import type { KeyboardEvent } from 'react';
import type { Task } from '@daybook/domain';
import { translate } from '@/modules/core/i18n/i18n';
import { isComposing } from '@/modules/core/utils/keyboard';
import { useUpdateTask } from '../../services/queries';
import { useInlineDraft } from '../../hooks/use-inline-draft';

export function TaskTitle({ task }: { task: Task }) {
  const update = useUpdateTask();
  const title = useInlineDraft(task.title, value => {
    const next = value.trim();
    if (next && next !== task.title) update.mutate({ id: task.id, patch: { title: next } });
  });

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!isComposing(event)) event.currentTarget.blur();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      const field = event.currentTarget;
      title.cancel();
      requestAnimationFrame(() => field.blur());
    }
  }

  return (
    <textarea
      className="td-title"
      rows={1}
      maxLength={200}
      aria-label={translate('drawer.titleLabel')}
      value={title.value}
      onFocus={title.start}
      onChange={event => title.change(event.target.value.replace(/\n/g, ' '))}
      onBlur={title.finish}
      onKeyDown={onKeyDown}
      spellCheck
    />
  );
}
