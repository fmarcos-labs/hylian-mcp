import { createHash, timingSafeEqual } from 'node:crypto';
import { BEARER_PATTERN } from './constants.js';

const sha256 = (value: string): Buffer =>
  createHash('sha256').update(value).digest();

export function extractBearerToken(
  authorizationHeader: string | undefined,
): string | undefined {
  if (authorizationHeader === undefined) {
    return undefined;
  }
  return BEARER_PATTERN.exec(authorizationHeader)?.[1];
}

// Constant-time comparison. SHA-256 digests are always 32 bytes, so the token length does not leak
// through timing and `timingSafeEqual` never gets buffers of different sizes.
export function isAuthorized(
  authorizationHeader: string | undefined,
  expectedToken: string,
): boolean {
  const providedToken = extractBearerToken(authorizationHeader);
  if (providedToken === undefined) {
    return false;
  }
  return timingSafeEqual(sha256(providedToken), sha256(expectedToken));
}
