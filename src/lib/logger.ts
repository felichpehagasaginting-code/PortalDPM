/**
 * Structured PII-free server error logger captured by Cloudflare Workers Logs.
 * Never pass raw NIMs, passwords, session tokens, emails, or aspiration descriptions in meta.
 */
export function logServerError(
  route: string,
  error: unknown,
  meta?: Record<string, string | number | boolean | null | undefined>,
): void {
  const message = error instanceof Error ? error.message : String(error);
  const name = error instanceof Error ? error.name : 'UnknownError';
  console.error(
    JSON.stringify({
      level: 'error',
      route,
      name,
      message: message.slice(0, 300),
      ...(meta ? { meta } : {}),
      at: new Date().toISOString(),
    }),
  );
}
