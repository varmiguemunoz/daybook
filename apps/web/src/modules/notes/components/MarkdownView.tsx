import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { remarkWikiLinks } from '../lib/remark-wikilinks';
import { translate } from '@/modules/core/i18n/i18n';
import { MarkdownAnchor } from './WikiContext';

const PLUGINS = [remarkGfm, remarkWikiLinks];
// Raw HTML stays inert because rehype-raw is never added.
const COMPONENTS: Components = { a: MarkdownAnchor };

export function MarkdownBody({ body }: { body: string }) {
  return (
    <div className="markdown">
      <Markdown remarkPlugins={PLUGINS} components={COMPONENTS}>
        {body}
      </Markdown>
    </div>
  );
}

export function MarkdownView({ body, onEdit }: { body: string; onEdit: () => void }) {
  if (!body.trim()) {
    return (
      <button type="button" className="md-empty" onClick={onEdit}>
        {translate('notesUi.emptyNote')}
      </button>
    );
  }

  return (
    <div className="md-wrap" onDoubleClick={onEdit}>
      <MarkdownBody body={body} />
    </div>
  );
}
