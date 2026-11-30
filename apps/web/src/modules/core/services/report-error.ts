type Reporter = (error: unknown, context: Record<string, unknown>) => void;

let reporter: Reporter = (error, context) => console.error('[sprintos]', context, error);

export function setErrorReporter(next: Reporter): void {
  reporter = next;
}

export function reportError(error: unknown, context: Record<string, unknown> = {}): void {
  reporter(error, context);
}
