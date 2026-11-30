import type { ReactNode } from 'react';
import { Icon } from '@/modules/core/components/Icon';
import { RichText } from '@/modules/core/i18n/components/RichText';
import { showToast } from '@/modules/core/components/Toast';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { MCP_URL } from '@/modules/core/services/api-client';

async function copy(value: string, what: string) {
  try {
    await navigator.clipboard.writeText(value);
    showToast(translate('settings.copied', { what }), 'success');
  } catch {
    showToast(translate('settings.copyFailed'), 'error');
  }
}

function CopyField({ value, what }: { value: string; what: string }) {
  return (
    <div className="ai-copy">
      <code>{value}</code>
      <button className="btn btn-secondary btn-sm" type="button" onClick={() => void copy(value, what)} aria-label={translate('settings.copyLabel', { what: what.toLowerCase() })}>
        <Icon name="copy" size={13} />
        {translate('settings.copy')}
      </button>
    </div>
  );
}

interface ClientInfo {
  name: string;
  steps: ReactNode[];
  note: MessageKey;
}

function Client({ name, steps, note }: ClientInfo) {
  return (
    <section className="sblock">
      <h2>{name}</h2>
      <ol className="ai-steps">
        {steps.map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
      <p className="ai-note">{translate(note)}</p>
    </section>
  );
}

const rich = (key: MessageKey) => <RichText text={translate(key)} />;

function clients(): ClientInfo[] {
  const command = translate('settings.command');
  return [
    { name: 'Claude', steps: [rich('settings.claudeStep1'), rich('settings.claudeStep2'), rich('settings.claudeStep3')], note: 'settings.claudeNote' },
    { name: 'ChatGPT', steps: [rich('settings.chatgptStep1'), rich('settings.chatgptStep2'), rich('settings.chatgptStep3')], note: 'settings.chatgptNote' },
    {
      name: 'Codex',
      steps: [
        <>
          {translate('settings.codexStep1')}
          <CopyField value={`codex mcp add daybook --url ${MCP_URL}`} what={command} />
        </>,
        <>
          {translate('settings.codexStep2')}
          <CopyField value="codex mcp login daybook" what={command} />
        </>,
      ],
      note: 'settings.codexNote',
    },
  ];
}

export function AssistantsSection() {
  return (
    <>
      <h1>{translate('settings.assistantsTitle')}</h1>
      <p className="lead">{translate('settings.assistantsLead')}</p>
      <section className="sblock" style={{ marginTop: 0 }}>
        <h2>{translate('settings.serverUrl')}</h2>
        <CopyField value={MCP_URL} what={translate('settings.serverUrl')} />
        <p className="ai-note">{translate('settings.serverNote')}</p>
      </section>
      {clients().map(client => (
        <Client key={client.name} {...client} />
      ))}
      <section className="sblock">
        <h2>{translate('settings.canDoTitle')}</h2>
        <p className="ai-body">
          <RichText text={translate('settings.canDoBody')} />
        </p>
      </section>
    </>
  );
}
