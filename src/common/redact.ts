// Second line of defense: the code must not log secrets; if the env object or the headers slip in, pino censors them.
export const LOGGER_REDACT = {
  paths: [
    'authToken',
    'supabaseServiceKey',
    '*.authToken',
    '*.supabaseServiceKey',
    'headers.authorization',
    '*.headers.authorization',
  ],
  censor: '[REDACTED]',
} as const;
