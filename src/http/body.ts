import type { IncomingMessage } from 'node:http';
import { tryParseJson } from '@common/json.js';
import { parseError, payloadTooLarge } from './errors.js';

const totalBytes = (chunks: readonly Buffer[]): number =>
  chunks.reduce((sum, chunk) => sum + chunk.length, 0);

function parseJson(raw: string): unknown {
  const parsed = tryParseJson(raw);
  if (!parsed.ok) {
    throw parseError();
  }
  return parsed.value;
}

// Reads the whole body up to a limit and parses it. An invalid or empty body is a 400, not an uncaught error.
export async function readJsonBody(
  req: IncomingMessage,
  maxBytes: number,
): Promise<unknown> {
  const declaredLength = Number(req.headers['content-length']);
  if (declaredLength > maxBytes) {
    throw payloadTooLarge();
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(chunk as Buffer);
    if (totalBytes(chunks) > maxBytes) {
      throw payloadTooLarge();
    }
  }

  return parseJson(Buffer.concat(chunks).toString('utf8'));
}
