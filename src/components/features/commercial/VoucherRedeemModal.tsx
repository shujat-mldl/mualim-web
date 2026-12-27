'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import {
  redeemAccessVoucherAction,
  type RedeemAccessVoucherResult,
} from '@/lib/commercial/actions';
import type { VoucherValidationResult } from '@/lib/commercial/voucher-codec';
import { COMMERCIAL_VOUCHER_BUNDLES } from '@/types/commercial';

const VOUCHER_CROCKFORD_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const VOUCHER_PREFIX = 'SPK';
const VOUCHER_PAYLOAD_LENGTH = 11;
const VOUCHER_BODY_LENGTH = 12;
const AMBIGUOUS_VOUCHER_CHARS = new Set(['0', 'O', '1', 'I']);
const GF32_POSITION_WEIGHTS: readonly number[] = [
  2, 4, 8, 16, 5, 10, 20, 13, 26, 17, 7,
];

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

function gf32Multiply(a: number, b: number): number {
  let x = a & 31;
  let y = b & 31;
  let acc = 0;
  for (let bit = 0; bit < 5; bit += 1) {
    if ((y & 1) !== 0) acc ^= x;
    const carry = (x & 16) !== 0;
    x = (x << 1) & 31;
    if (carry) x ^= 0x05;
    y >>= 1;
  }
  return acc & 31;
}

/**
 * Auto-formats user typing or pasting into canonical `SPK-XXXX-XXXX-XXXX` groups
 * while preserving typed characters so ambiguous chars (`0/O/1/I`) remain visible
 * for instant checksum diagnostics.
 */
export function formatVoucherCodeInput(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return '';

  let body = cleaned;
  let hasPrefix = false;
  if (cleaned.startsWith(VOUCHER_PREFIX)) {
    hasPrefix = true;
    body = cleaned.slice(VOUCHER_PREFIX.length, VOUCHER_PREFIX.length + VOUCHER_BODY_LENGTH);
  } else if (cleaned.length <= 3 && VOUCHER_PREFIX.startsWith(cleaned)) {
    return cleaned;
  } else {
    hasPrefix = true;
    body = cleaned.slice(0, VOUCHER_BODY_LENGTH);
  }

  if (!hasPrefix) return cleaned;
  if (!body) return `${VOUCHER_PREFIX}-`;

  const groups: string[] = [];
  for (let i = 0; i < body.length; i += 4) {
    groups.push(body.slice(i, i + 4));
  }
  return `${VOUCHER_PREFIX}-${groups.join('-')}`;
}

/**
 * Browser-safe Crockford GF(32) checksum validator mirroring
 * `src/lib/commercial/voucher-codec.ts` without server-only hashing modules.
 */
export function validateVoucherCodeChecksum(
  raw: string
): VoucherValidationResult {
  const compact = raw.trim().toUpperCase().replace(/[\s\-_]+/g, '');
  if (!compact) {
    return {
      valid: false,
      normalizedCode: '',
      errorCode: 'EMPTY',
      error: 'Enter your 16-character SpeakUp access voucher code.',
    };
  }

  if (
    !compact.startsWith(VOUCHER_PREFIX) ||
    compact.length !== VOUCHER_PREFIX.length + VOUCHER_BODY_LENGTH
  ) {
    return {
      valid: false,
      normalizedCode: raw.trim().toUpperCase(),
      errorCode: 'INVALID_FORMAT',
      error: 'Voucher codes use the format SPK-XXXX-XXXX-XXXX.',
    };
  }

  const body = compact.slice(VOUCHER_PREFIX.length);
  const canonicalCode = `${VOUCHER_PREFIX}-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i] ?? '';
    if (AMBIGUOUS_VOUCHER_CHARS.has(ch)) {
      return {
        valid: false,
        normalizedCode: canonicalCode,
        errorCode: 'AMBIGUOUS_CHARACTER',
        error:
          'Check for mistyped characters — codes never use 0, O, 1, or I.',
      };
    }
    if (ALPHABET_INDEX_BY_CHAR[ch] === undefined) {
      return {
        valid: false,
        normalizedCode: canonicalCode,
        errorCode: 'INVALID_CHARACTER',
        error: `Character "${ch}" is not allowed in a SpeakUp voucher code.`,
      };
    }
  }

  const payload = body.slice(0, VOUCHER_PAYLOAD_LENGTH);
  const suppliedChecksum = body.slice(VOUCHER_PAYLOAD_LENGTH);
  let acc = 0;
  for (let i = 0; i < VOUCHER_PAYLOAD_LENGTH; i += 1) {
    const idx = ALPHABET_INDEX_BY_CHAR[payload[i] ?? ''] ?? 0;
    const weight = GF32_POSITION_WEIGHTS[i] ?? 1;
    acc ^= gf32Multiply(weight, idx);
  }
  const expectedChecksum = VOUCHER_CROCKFORD_ALPHABET[acc & 31] ?? '2';

  if (suppliedChecksum !== expectedChecksum) {
    return {
      valid: false,
      normalizedCode: canonicalCode,
      errorCode: 'CHECKSUM_MISMATCH',
      error:
        'Check for mistyped or swapped characters — codes never use 0, O, 1, or I.',
    };
  }

  return {
    valid: true,
    normalizedCode: canonicalCode,
    codePrefix: canonicalCode.slice(0, 8),
    payload,
    checksumChar: expectedChecksum,
  };
}

export type SuccessfulVoucherRedemption = Extract<
  RedeemAccessVoucherResult,
  { ok: true }
>;

interface VoucherRedeemModalProps {
  open: boolean;
  onClose: () => void;
  onRedeemed: (result: SuccessfulVoucherRedemption) => void;
}

export function VoucherRedeemModal({
  open,
  onClose,
  onRedeemed,
}: VoucherRedeemModalProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const compactLength = useMemo(() => {
    const compact = codeInput.trim().toUpperCase().replace(/[\s\-_]+/g, '');
    return compact.startsWith(VOUCHER_PREFIX)
      ? compact.length - VOUCHER_PREFIX.length
      : compact.length;
  }, [codeInput]);

  const liveValidation = useMemo(() => {
    if (compactLength < VOUCHER_BODY_LENGTH) return null;
    return validateVoucherCodeChecksum(codeInput);
  }, [codeInput, compactLength]);

  function handleClose() {
    if (submitting) return;
    setServerError(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const validation = validateVoucherCodeChecksum(codeInput);
    if (!validation.valid) {
      setServerError(validation.error);
      return;
    }

    setSubmitting(true);
    try {
      const result = await redeemAccessVoucherAction({
        rawCode: validation.normalizedCode,
      });

      if (!result.ok) {
        setServerError(result.error);
        return;
      }

      const bundleMeta = COMMERCIAL_VOUCHER_BUNDLES[result.bundleId];
      showToast(
        `${bundleMeta.displayName} activated on your account!`,
        'success'
      );
      setCodeInput('');
      setServerError(null);
      onRedeemed(result);
      router.refresh();
      onClose();
    } catch {
      setServerError(
        'Unable to activate your voucher right now. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit =
    !submitting && Boolean(liveValidation && liveValidation.valid);

  return (
    <Modal
      open={open}
      title="Activate Access Voucher"
      onClose={handleClose}
      size="md"
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="voucherRedeemForm"
            className="btn btn-primary btn-sm"
            disabled={!canSubmit}
          >
            {submitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Activating…</span>
              </>
            ) : (
              <>
                <Sparkles size={14} aria-hidden="true" />
                <span>Activate Voucher</span>
              </>
            )}
          </button>
        </>
      }
    >
      <form
        id="voucherRedeemForm"
        className="voucher-modal-stack"
        onSubmit={handleSubmit}
        noValidate
      >
        <p className="voucher-modal-intro">
          Enter the 16-character SpeakUp voucher code from your school
          coordinator, academy card, or parent pass. Codes never contain{' '}
          <strong className="mono">0, O, 1, or I</strong>.
        </p>

        <div>
          <label className="voucher-modal-label" htmlFor="voucherCodeInput">
            Access Voucher Code
          </label>
          <input
            id="voucherCodeInput"
            type="text"
            className="voucher-modal-input mono"
            placeholder="SPK-9F4K-2M7X-8P3Q"
            value={codeInput}
            onChange={(event) => {
              setCodeInput(formatVoucherCodeInput(event.target.value));
              if (serverError) setServerError(null);
            }}
            autoComplete="off"
            spellCheck={false}
            maxLength={18}
            aria-invalid={Boolean(
              serverError || (liveValidation && !liveValidation.valid)
            )}
          />
        </div>

        {liveValidation && liveValidation.valid && !serverError ? (
          <div className="voucher-modal-status is-valid" role="status">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>Checksum verified — ready to activate</span>
          </div>
        ) : null}

        {liveValidation && !liveValidation.valid && !serverError ? (
          <div className="voucher-modal-status is-warn" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{liveValidation.error}</span>
          </div>
        ) : null}

        {serverError ? (
          <div className="voucher-modal-status is-error" role="alert">
            <KeyRound size={16} aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
