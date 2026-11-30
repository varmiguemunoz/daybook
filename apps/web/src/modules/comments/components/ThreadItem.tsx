import type { Comment, Member } from '@daybook/domain';
import { translate } from '@/modules/core/i18n/i18n';
import type { CommentActions } from './CommentItem';
import { CommentComposer } from './CommentComposer';
import { CommentItem } from './CommentItem';

export interface ThreadView {
  taskId: string;
  meId: string;
  memberById: Map<string, Member>;
  editingId: string | null;
  replyTo: string | null;
  focusId: string | undefined;
  pending: string[];
  actionsFor: (comment: Comment) => CommentActions;
  onReplyDone: (parentId: string) => void;
}

function ReplyArea({ comment, replies, authorName, view }: { comment: Comment; replies: Comment[]; authorName: string; view: ThreadView }) {
  const replying = view.replyTo === comment.id;
  if (!replies.length && !replying) return null;
  return (
    <div className="cm-thread">
      {replies.length > 0 && (
        <ol className="cm-replies" aria-label={translate('comments.replies', { name: authorName })}>
          {replies.map(reply => (
            <ThreadItem key={reply.id} comment={reply} view={view} />
          ))}
        </ol>
      )}
      {replying && (
        <CommentComposer
          taskId={view.taskId}
          parentId={comment.id}
          label={translate('comments.replyLabel', { name: authorName })}
          placeholder={translate('comments.replyPlaceholder')}
          autoFocus
          onDone={() => view.onReplyDone(comment.id)}
        />
      )}
    </div>
  );
}

/** One comment with its replies; replies are passed only for top-level comments. */
export function ThreadItem({ comment, replies, view }: { comment: Comment; replies?: Comment[]; view: ThreadView }) {
  const author = view.memberById.get(comment.authorId);
  const authorName = author?.name ?? translate('comments.someone');
  return (
    <CommentItem
      comment={comment}
      author={author}
      me={view.meId}
      editing={view.editingId === comment.id}
      removing={view.pending.includes(comment.id)}
      focusable={view.focusId === comment.id}
      actions={view.actionsFor(comment)}
    >
      {replies && <ReplyArea comment={comment} replies={replies} authorName={authorName} view={view} />}
    </CommentItem>
  );
}
