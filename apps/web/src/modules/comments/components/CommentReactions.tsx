import { useState } from 'react';
import type { Comment } from '@daybook/domain';
import { Icon } from '@/modules/core/components/Icon';
import { Popover } from '@/modules/core/components/Popover';
import { translate } from '@/modules/core/i18n/i18n';
import { useToggleReaction } from '../services/queries';

const QUICK_REACTIONS = ['👍', '🎉', '❤️', '👀', '🚀', '😄'];

interface Props {
  comment: Comment;
  me: string;
}

export function ReactionPicker({ comment }: { comment: Comment }) {
  const toggle = useToggleReaction(comment.taskId);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

  function pick(emoji: string) {
    setAnchor(null);
    toggle.mutate({ id: comment.id, emoji });
  }

  return (
    <>
      <button
        type="button"
        className="ibtn ibtn-xs cm-act"
        aria-label={translate('comments.react')}
        data-tip={translate('comments.react')}
        aria-expanded={Boolean(anchor)}
        onClick={event => setAnchor(anchor ? null : event.currentTarget)}
      >
        <Icon name="smile-plus" size={14} />
      </button>
      <Popover open={Boolean(anchor)} anchor={anchor} onClose={() => setAnchor(null)} className="pop enter cm-picker">
        {QUICK_REACTIONS.map((emoji, index) => (
          <button
            key={emoji}
            type="button"
            className="cm-emoji"
            onClick={() => pick(emoji)}
            aria-label={translate('comments.reactWith', { emoji })}
            autoFocus={index === 0}
          >
            {emoji}
          </button>
        ))}
      </Popover>
    </>
  );
}

export function CommentReactions({ comment, me }: Props) {
  const toggle = useToggleReaction(comment.taskId);
  const entries = Object.entries(comment.reactions ?? {}).filter(([, members]) => members.length > 0);
  if (entries.length === 0) return null;

  return (
    <div className="cm-reactions">
      {entries.map(([emoji, members]) => (
        <button
          key={emoji}
          type="button"
          className={`react ${members.includes(me) ? 'mine' : ''}`.trim()}
          aria-pressed={members.includes(me)}
          aria-label={translate('comments.reactionCount', { emoji, count: members.length })}
          onClick={() => toggle.mutate({ id: comment.id, emoji })}
        >
          <span aria-hidden="true">{emoji}</span>
          <span className="numeral">{members.length}</span>
        </button>
      ))}
    </div>
  );
}
