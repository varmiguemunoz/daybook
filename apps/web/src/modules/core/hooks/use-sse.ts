import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest } from '../services/api-client';
import { useUiStore } from '../states/ui-store';
import { applyServerEvent } from '../services/realtime-events';

const FIRST_RETRY_MS = 2_000;
const MAX_RETRY_MS = 60_000;

type EventSink = (type: string, payload: unknown) => void;

function parseFrame(frame: string): { type?: string; payload?: unknown } {
  const type = /^event: (.+)$/m.exec(frame)?.[1];
  const data = /^data: (.+)$/m.exec(frame)?.[1];
  if (!type || !data) return { type };
  try {
    return { type, payload: (JSON.parse(data) as { payload?: unknown }).payload };
  } catch {
    return { type };
  }
}

async function listen(signal: AbortSignal, onOpen: () => void, onEvent: EventSink): Promise<void> {
  const response = await apiRequest('/api/events/stream', { signal, headers: { accept: 'text/event-stream' } });
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  onOpen();

  while (reader) {
    const { value, done } = await reader.read();
    if (done) return;
    const frames = (buffer + value).split('\n\n');
    buffer = frames.pop() ?? '';
    frames.forEach(frame => {
      const { type, payload } = parseFrame(frame);
      if (type) onEvent(type, payload);
    });
  }
}

interface StreamHandlers {
  onEvent: EventSink;
  onResync: () => void;
  onRejected: (error: ApiError) => void;
}

async function stream(signal: AbortSignal, { onEvent, onResync, onRejected }: StreamHandlers): Promise<void> {
  let delay = FIRST_RETRY_MS;
  let missedEvents = false;
  const setLive = useUiStore.getState().setLive;
  while (!signal.aborted) {
    try {
      await listen(
        signal,
        () => {
          delay = FIRST_RETRY_MS;
          setLive(true);
          if (missedEvents) onResync();
        },
        onEvent,
      );
    } catch (error) {
      setLive(false);
      missedEvents = true;
      if (error instanceof ApiError && error.status < 500) return onRejected(error);
    }
    await new Promise(resolve => setTimeout(resolve, delay));
    delay = Math.min(delay * 2, MAX_RETRY_MS);
  }
}

export function useSSE(workspaceId: string | undefined, onRejected: (error: ApiError) => void): void {
  const client = useQueryClient();

  useEffect(() => {
    if (!workspaceId) return;
    const controller = new AbortController();
    const onEvent: EventSink = (type, payload) => applyServerEvent(client, type, payload);
    const onResync = () => void client.invalidateQueries({ type: 'active' });
    void stream(controller.signal, { onEvent, onResync, onRejected });
    return () => controller.abort();
  }, [workspaceId, client, onRejected]);
}
