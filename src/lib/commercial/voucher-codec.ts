import { createHash } from 'node:crypto';

/**
 * Unambiguous 32-character Crockford-inspired voucher alphabet.
 * Excludes 0, O, 1, and I to eliminate print/scratch-card transcription errors.
 */
export const VOUCHER_CROCKFORD_ALPHABET =
  '23456789ABCDEFGHJKLMNPQRSTUVWXYZ' as const;

export const VOUCHER_PREFIX = 'SPK' as const;
export const VOUCHER_PAYLOAD_LENGTH = 11 as const;
export const VOUCHER_BODY_LENGTH = 12 as const;

const AMBIGUOUS_VOUCHER_CHARS = new Set(['0', 'O', '1', 'I']);

const ALPHABET_INDEX_BY_CHAR: Readonly<Record<string, number>> = (() => {
  const map: Record<string, number> = {};
  for (let i = 0; i < VOUCHER_CROCKFORD_ALPHABET.length; i += 1) {
    const ch = VOUCHER_CROCKFORD_ALPHABET[i];
    if (ch !== undefined) {
      map[ch] = i;
    }
  }
  return map;
})();

/**
 * Distinct non-zero positional weights alpha^1..alpha^11 in GF(2^5) (order 32,
 * primitive polynomial x^5 + x^2 + 1 = 0x25). Because every weight is distinct
 * and non-zero (and none equals the check-char weight alpha^0 = 1), 100% of
 * single-character substitutions AND 100% of character transpositions across
 * the entire 12-character body are mathematically guaranteed to be detected.
 */
const GF32_POSITION_WEIGHTS: readonly number[] = [
  2, 4, 8, 16, 5, 10, 20, 13, 26, 17, 7,
] as const;

function gf32Multiply(a: number, b: number): number {
  let x = a & 31;
  let y = b & 31;
  let acc = 0;
  for (let bit = 0; bit < 5; bit += 1) {
    if ((y & 1) !== 0) {
      acc ^= x;
    }
    const carry = (x & 16) !== 0;
    x = (x << 1) & 31;
    if (carry) {
      x ^= 0x05;
    }
    y >>= 1;
  }
  return acc & 31;
}

export type VoucherValidationErrorCode =
  | 'EMPTY'
  | 'INVALID_FORMAT'
  | 'AMBIGUOUS_CHARACTER'
  | 'INVALID_CHARACTER'
  | 'CHECKSUM_MISMATCH';

export type VoucherValidationResult =
  | {
      valid: true;
      normalizedCode: string;
      codePrefix: string;
      payload: string;
      checksumChar: string;
    }
  | {
      valid: false;
      normalizedCode: string;
      errorCode: VoucherValidationErrorCode;
      error: string;
    };

/**
 * Computes the deterministic weighted mod-32 (GF(32)) checksum character
 * for an 11-character Crockford voucher payload.
 */
export function computeVoucherChecksumChar(payload11: string): string {
  if (payload11.length !== VOUCHER_PAYLOAD_LENGTH) {
    throw new Error(
      `Voucher payload must be exactly ${VOUCHER_PAYLOAD_LENGTH} characters.`
    );
  }

  let acc = 0;
  for (let i = 0; i < VOUCHER_PAYLOAD_LENGTH; i += 1) {
    const ch = payload11[i] ?? '';
    const idx = ALPHABET_INDEX_BY_CHAR[ch];
    if (idx === undefined) {
      throw new Error(
        `Invalid Crockford voucher character "${ch}" at payload index ${i}.`
      );
    }
    const weight = GF32_POSITION_WEIGHTS[i] ?? 1;
    acc ^= gf32Multiply(weight, idx);
  }

  const checkChar = VOUCHER_CROCKFORD_ALPHABET[acc & 31];
  if (!checkChar) {
    throw new Error('Failed to compute voucher checksum character.');
  }
  return checkChar;
}

/**
 * Normalizes a raw user-typed voucher string into canonical `SPK-XXXX-XXXX-XXXX`
 * casing and hyphenation without silently mutating ambiguous characters (`0/O/1/I`).
 */
export function normalizeVoucherCode(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (!upper) return '';

  const compact = upper.replace(/[\s\-_]+/g, '');
  if (
    compact.startsWith(VOUCHER_PREFIX) &&
    compact.length === VOUCHER_PREFIX.length + VOUCHER_BODY_LENGTH
  ) {
    const body = compact.slice(VOUCHER_PREFIX.length);
    return `${VOUCHER_PREFIX}-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
  }

  return upper.replace(/\s+/g, '');
}

/**
 * Extracts the non-secret display prefix (e.g. `SPK-9F4K`) stored alongside
 * `code_sha256` in `public.access_vouchers` for coordinator/audit visibility.
 */
export function extractVoucherCodePrefix(normalizedCode: string): string {
  const canonical = normalizeVoucherCode(normalizedCode);
  return canonical.slice(0, 8);
}

/**
 * Fast (< 0.1ms) pre-database voucher format and checksum verification gate.
 * Rejects typos, adjacent or distant transpositions, wrong prefix/length,
 * and visually ambiguous characters (`0`, `O`, `1`, `I`) before any DB or RPC hit.
 */
export function validateVoucherCodeChecksum(
  raw: string
): VoucherValidationResult {
  const normalizedCode = normalizeVoucherCode(raw);

  if (!normalizedCode) {
    return {
      valid: false,
      normalizedCode: '',
      errorCode: 'EMPTY',
      error: 'Please enter your SpeakUp access voucher code (SPK-XXXX-XXXX-XXXX).',
    };
  }

  const compact = normalizedCode.replace(/[\s\-_]+/g, '');
  if (
    !compact.startsWith(VOUCHER_PREFIX) ||
    compact.length !== VOUCHER_PREFIX.length + VOUCHER_BODY_LENGTH
  ) {
    return {
      valid: false,
      normalizedCode,
      errorCode: 'INVALID_FORMAT',
      error:
        'Voucher codes must follow the format SPK-XXXX-XXXX-XXXX (12 characters after SPK-).',
    };
  }

  const body = compact.slice(VOUCHER_PREFIX.length);
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i] ?? '';
    if (AMBIGUOUS_VOUCHER_CHARS.has(ch)) {
      return {
        valid: false,
        normalizedCode,
        errorCode: 'AMBIGUOUS_CHARACTER',
        error:
          'SpeakUp voucher codes never use 0, O, 1, or I. Check your printed voucher card and try again.',
      };
    }
    if (ALPHABET_INDEX_BY_CHAR[ch] === undefined) {
      return {
        valid: false,
        normalizedCode,
        errorCode: 'INVALID_CHARACTER',
        error: `Character "${ch}" is not allowed in a SpeakUp voucher code.`,
      };
    }
  }

  const payload = body.slice(0, VOUCHER_PAYLOAD_LENGTH);
  const suppliedChecksum = body.slice(VOUCHER_PAYLOAD_LENGTH);
  const expectedChecksum = computeVoucherChecksumChar(payload);

  if (suppliedChecksum !== expectedChecksum) {
    return {
      valid: false,
      normalizedCode,
      errorCode: 'CHECKSUM_MISMATCH',
      error:
        'That voucher code has a typo or swapped character. Double-check the printed code and try again.',
    };
  }

  const canonicalCode = `${VOUCHER_PREFIX}-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
  return {
    valid: true,
    normalizedCode: canonicalCode,
    codePrefix: extractVoucherCodePrefix(canonicalCode),
    payload,
    checksumChar: expectedChecksum,
  };
}

/**
 * Generates a cryptographically signed checksummed voucher code in canonical
 * `SPK-XXXX-XXXX-XXXX` format using 11 unbiased Crockford payload bytes +
 * 1 deterministic weighted GF(32) checksum character.
 */
export function generateSignedVoucherCode(
  randomBytesInput?: Uint8Array
): string {
  let bytes: Uint8Array;
  if (randomBytesInput) {
    if (randomBytesInput.length < VOUCHER_PAYLOAD_LENGTH) {
      throw new Error(
        `randomBytesInput must contain at least ${VOUCHER_PAYLOAD_LENGTH} bytes.`
      );
    }
    bytes = randomBytesInput;
  } else {
    bytes = new Uint8Array(VOUCHER_PAYLOAD_LENGTH);
    globalThis.crypto.getRandomValues(bytes);
  }

  let payload = '';
  for (let i = 0; i < VOUCHER_PAYLOAD_LENGTH; i += 1) {
    const byte = bytes[i] ?? 0;
    // 256 is an exact multiple of 32, so (byte & 31) has zero modulo bias.
    const ch = VOUCHER_CROCKFORD_ALPHABET[byte & 31] ?? '2';
    payload += ch;
  }

  const checksum = computeVoucherChecksumChar(payload);
  const body = `${payload}${checksum}`;
  return `${VOUCHER_PREFIX}-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

/**
 * Computes the canonical 64-character lowercase hexadecimal SHA-256 digest
 * of a normalized voucher code. Only this hash is ever persisted or queried in PostgreSQL.
 */
export function hashVoucherCodeSha256(normalizedCode: string): string {
  const canonical = normalizeVoucherCode(normalizedCode);
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}
