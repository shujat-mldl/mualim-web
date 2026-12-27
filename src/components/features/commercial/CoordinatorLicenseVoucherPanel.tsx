'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Ban,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import '@/app/(public)/commercial.css';
import { useToast } from '@/components/ui/Toast';
import {
  issueSchoolVoucherBatchAction,
  revokeSchoolAccessVoucherAction,
} from '@/lib/commercial/actions';
import {
  COMMERCIAL_VOUCHER_BUNDLES,
  CURRICULUM_PILLAR_LABELS,
  INSTITUTIONAL_LICENSE_PACKAGES,
  buildIssuedVouchersCsv,
  getAllowedVoucherBundlesForPillars,
  type InstitutionalCommercialSummary,
  type InstitutionalVoucherLedgerItem,
  type IssuedOneTimeVoucherRow,
  type LicenseStatus,
  type VoucherBundleId,
  type VoucherStatus,
} from '@/types/commercial';

const LICENSE_STATUS_LABELS: Readonly<Record<LicenseStatus, string>> = {
  active: 'Active License',
  grace_period: 'Grace Period',
  expired: 'Expired',
  suspended: 'Suspended',
};

const VOUCHER_STATUS_LABELS: Readonly<Record<VoucherStatus, string>> = {
  active: 'Active',
  exhausted: 'Exhausted',
  revoked: 'Revoked',
};

function formatShortDate(iso: string | null): string {
  if (!iso) return 'No expiry';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getSeatFillStepClass(pct: number): string {
  const clamped = Math.min(100, Math.max(0, Math.round(pct / 5) * 5));
  return `coord-seat-fill-w-${clamped}`;
}

interface CoordinatorLicenseVoucherPanelProps {
  initialSummary: InstitutionalCommercialSummary;
}

export function CoordinatorLicenseVoucherPanel({
  initialSummary,
}: CoordinatorLicenseVoucherPanelProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const allowedBundles = useMemo(
    () => getAllowedVoucherBundlesForPillars(initialSummary.allowedPillars),
    [initialSummary.allowedPillars]
  );

  const defaultBundleId: VoucherBundleId =
    allowedBundles[0]?.bundleId ?? 'olevel_board_pass';

  const [selectedBundleId, setSelectedBundleId] =
    useState<VoucherBundleId>(defaultBundleId);
  const [quantity, setQuantity] = useState<number>(10);
  const [maxRedemptions, setMaxRedemptions] = useState<number>(1);
  const [durationDays, setDurationDays] = useState<number>(
    COMMERCIAL_VOUCHER_BUNDLES[defaultBundleId].defaultDurationDays
  );
  const [issuing, setIssuing] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [latestIssuedBatch, setLatestIssuedBatch] = useState<{
    schoolCode: string;
    schoolName: string;
    rows: readonly IssuedOneTimeVoucherRow[];
  } | null>(null);

  const [ledgerItems, setLedgerItems] = useState<
    readonly InstitutionalVoucherLedgerItem[]
  >(initialSummary.vouchers);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const packageMeta = INSTITUTIONAL_LICENSE_PACKAGES[initialSummary.planTier];
  const seatFillClass = getSeatFillStepClass(initialSummary.seatUtilizationPct);

  const activeVoucherCount = useMemo(
    () => ledgerItems.filter((item) => item.status === 'active').length,
    [ledgerItems]
  );
  const totalVoucherRedemptions = useMemo(
    () => ledgerItems.reduce((sum, item) => sum + item.redemptionsCount, 0),
    [ledgerItems]
  );

  const canSubmitBatch =
    initialSummary.canManageVouchers &&
    allowedBundles.length > 0 &&
    (initialSummary.licenseStatus === 'active' ||
      initialSummary.licenseStatus === 'grace_period') &&
    !issuing;

  function handleBundleChange(nextBundleId: VoucherBundleId) {
    setSelectedBundleId(nextBundleId);
    setDurationDays(COMMERCIAL_VOUCHER_BUNDLES[nextBundleId].defaultDurationDays);
    if (issueError) setIssueError(null);
  }

  async function handleIssueBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmitBatch) return;

    setIssueError(null);
    setIssuing(true);
    try {
      const result = await issueSchoolVoucherBatchAction({
        bundleId: selectedBundleId,
        quantity,
        maxRedemptions,
        durationDays,
      });

      if (!result.ok) {
        setIssueError(result.error);
        return;
      }

      setLatestIssuedBatch({
        schoolCode: result.schoolCode,
        schoolName: result.schoolName,
        rows: result.rows,
      });
      setLedgerItems((prev) => {
        const existingIds = new Set(result.ledgerItems.map((item) => item.id));
        return [
          ...result.ledgerItems,
          ...prev.filter((item) => !existingIds.has(item.id)),
        ];
      });
      showToast(
        `Issued ${result.issuedCount} checksummed ${result.issuedCount === 1 ? 'voucher' : 'vouchers'} for ${result.schoolCode}. Download or copy now.`,
        'success'
      );
      router.refresh();
    } catch {
      setIssueError(
        'Unable to generate vouchers right now. Check your connection and try again.'
      );
    } finally {
      setIssuing(false);
    }
  }

  function handleDownloadBatchCsv() {
    if (!latestIssuedBatch || latestIssuedBatch.rows.length === 0) return;

    const csv = buildIssuedVouchersCsv({
      schoolCode: latestIssuedBatch.schoolCode,
      schoolName: latestIssuedBatch.schoolName,
      rows: latestIssuedBatch.rows,
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const todayIso = new Date().toISOString().slice(0, 10);
    const safeSchoolCode = latestIssuedBatch.schoolCode
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    const fileName = `speakup-vouchers-${safeSchoolCode}-${todayIso}.csv`;

    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(url);
    }

    showToast(
      `Downloaded ${latestIssuedBatch.rows.length} voucher codes to ${fileName}`,
      'success'
    );
  }

  async function handleCopyAllCodes() {
    if (!latestIssuedBatch || latestIssuedBatch.rows.length === 0) return;
    const text = latestIssuedBatch.rows.map((row) => row.code).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast(
        `Copied ${latestIssuedBatch.rows.length} voucher codes to clipboard.`,
        'success'
      );
    } catch {
      showToast(
        'Clipboard access was blocked. Use Download Batch CSV instead.',
        'warn'
      );
    }
  }

  async function handleRevokeVoucher(voucherId: string, codePrefix: string) {
    if (revokingId) return;
    setRevokingId(voucherId);
    try {
      const result = await revokeSchoolAccessVoucherAction({ voucherId });
      if (!result.ok) {
        showToast(result.error, 'warn');
        return;
      }

      setLedgerItems((prev) =>
        prev.map((item) =>
          item.id === voucherId ? { ...item, status: 'revoked' } : item
        )
      );
      showToast(`Revoked voucher ${codePrefix}-••••-••••.`, 'success');
      router.refresh();
    } catch {
      showToast(
        'Unable to revoke that voucher right now. Please try again.',
        'warn'
      );
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <section
      className="mualim-card coord-console-card"
      aria-label="Campus License, Seat Utilization and Access Vouchers"
    >
      <div className="coord-console-head">
        <div>
          <div className="coord-console-eyebrow">
            <Building2 size={14} aria-hidden="true" />
            <span>Campus Licensing &amp; Voucher Operations</span>
          </div>
          <h2>Campus License, Seat Capacity &amp; Access Vouchers</h2>
          <p className="coord-console-subtitle">
            {initialSummary.schoolName} (
            <span className="mono">{initialSummary.schoolCode}</span>) ·{' '}
            {packageMeta.displayName}
          </p>
        </div>

        <div className="coord-console-badges">
          <span
            className={`coord-status-badge is-${initialSummary.licenseStatus}`}
          >
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{LICENSE_STATUS_LABELS[initialSummary.licenseStatus]}</span>
          </span>
          <span className="coord-role-badge">
            {initialSummary.canManageVouchers
              ? 'Coordinator Write Access'
              : 'Faculty Read-Only'}
          </span>
        </div>
      </div>

      {/* Seat Utilization & Unlocked Studios Overview */}
      <div className="coord-license-grid">
        <div className="coord-seat-panel">
          <div className="coord-seat-panel-top">
            <div className="coord-seat-title">
              <Users size={16} aria-hidden="true" />
              <span>Campus Seat Utilization</span>
            </div>
            <div className="coord-seat-fraction mono">
              {initialSummary.seatsUsed.toLocaleString()} /{' '}
              {initialSummary.seatLimit.toLocaleString()} seats
            </div>
          </div>

          <div
            className="coord-seat-bar-track"
            role="progressbar"
            aria-valuenow={initialSummary.seatUtilizationPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Campus seat utilization percentage"
          >
            <div className={`coord-seat-bar-fill ${seatFillClass}`} />
          </div>

          <div className="coord-seat-meta-row">
            <span>
              <strong>{initialSummary.seatsRemaining.toLocaleString()}</strong>{' '}
              seats remaining ({initialSummary.seatUtilizationPct}% utilized)
            </span>
            <span>
              Valid through: {formatShortDate(initialSummary.licenseExpiresAt)}
            </span>
          </div>
        </div>

        <div className="coord-pillars-panel">
          <div className="coord-pillars-label">Licensed Campus Studios</div>
          <div className="coord-pillars-pills">
            {initialSummary.allowedPillars.map((pillar) => (
              <span key={pillar} className="coord-pillar-pill">
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>{CURRICULUM_PILLAR_LABELS[pillar]}</span>
              </span>
            ))}
          </div>
          {initialSummary.canManageVouchers ? (
            <div className="coord-kpi-inline">
              <span>
                Active Vouchers:{' '}
                <strong className="mono">{activeVoucherCount}</strong>
              </span>
              <span>
                Total Redemptions:{' '}
                <strong className="mono">{totalVoucherRedemptions}</strong>
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Role-Aware Voucher Issuance vs Faculty Read-Only Notice */}
      {initialSummary.canManageVouchers ? (
        <div className="coord-operations-stack">
          <form
            className="coord-generator-card"
            onSubmit={handleIssueBatch}
            noValidate
          >
            <div className="coord-generator-head">
              <div>
                <div className="coord-section-title">
                  <Sparkles size={16} aria-hidden="true" />
                  <span>Batch Checksummed Voucher Generator</span>
                </div>
                <p className="coord-section-sub">
                  Mint signed <span className="mono">SPK-XXXX-XXXX-XXXX</span>{' '}
                  student access cards. Only SHA-256 digests and 8-character
                  prefixes are saved in PostgreSQL.
                </p>
              </div>
            </div>

            <div className="coord-generator-fields">
              <div className="coord-field">
                <label className="coord-field-label" htmlFor="coordBundleSelect">
                  Exam Pass Bundle
                </label>
                <select
                  id="coordBundleSelect"
                  className="coord-input"
                  value={selectedBundleId}
                  onChange={(event) =>
                    handleBundleChange(event.target.value as VoucherBundleId)
                  }
                  disabled={issuing || allowedBundles.length === 0}
                >
                  {allowedBundles.map((bundle) => (
                    <option key={bundle.bundleId} value={bundle.bundleId}>
                      {bundle.displayName} ({bundle.shortLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="coord-field">
                <label className="coord-field-label" htmlFor="coordQuantityInput">
                  Batch Quantity (1–100)
                </label>
                <input
                  id="coordQuantityInput"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  className="coord-input mono"
                  value={quantity}
                  onChange={(event) => {
                    const parsed = Number.parseInt(event.target.value, 10);
                    setQuantity(
                      Number.isFinite(parsed)
                        ? Math.min(100, Math.max(1, parsed))
                        : 1
                    );
                  }}
                  disabled={issuing}
                />
              </div>

              <div className="coord-field">
                <label className="coord-field-label" htmlFor="coordMaxUsesInput">
                  Max Uses / Code
                </label>
                <input
                  id="coordMaxUsesInput"
                  type="number"
                  min={1}
                  max={5000}
                  step={1}
                  className="coord-input mono"
                  value={maxRedemptions}
                  onChange={(event) => {
                    const parsed = Number.parseInt(event.target.value, 10);
                    setMaxRedemptions(
                      Number.isFinite(parsed)
                        ? Math.min(5000, Math.max(1, parsed))
                        : 1
                    );
                  }}
                  disabled={issuing}
                />
              </div>

              <div className="coord-field">
                <label className="coord-field-label" htmlFor="coordDurationInput">
                  Validity Days (7–1095)
                </label>
                <input
                  id="coordDurationInput"
                  type="number"
                  min={7}
                  max={1095}
                  step={1}
                  className="coord-input mono"
                  value={durationDays}
                  onChange={(event) => {
                    const parsed = Number.parseInt(event.target.value, 10);
                    setDurationDays(
                      Number.isFinite(parsed)
                        ? Math.min(1095, Math.max(7, parsed))
                        : 180
                    );
                  }}
                  disabled={issuing}
                />
              </div>
            </div>

            {issueError ? (
              <div className="coord-inline-alert is-error" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{issueError}</span>
              </div>
            ) : null}

            <div className="coord-generator-actions">
              <button
                type="submit"
                className="coord-primary-btn"
                disabled={!canSubmitBatch}
              >
                {issuing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Generating Signed Codes…</span>
                  </>
                ) : (
                  <>
                    <KeyRound size={15} aria-hidden="true" />
                    <span>
                      Generate {quantity} Checksummed{' '}
                      {quantity === 1 ? 'Voucher' : 'Vouchers'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* One-Time Plaintext Distribution Card */}
          {latestIssuedBatch && latestIssuedBatch.rows.length > 0 ? (
            <div
              className="coord-onetime-card"
              role="region"
              aria-label="Newly Issued One-Time Voucher Codes"
            >
              <div className="coord-onetime-head">
                <div>
                  <div className="coord-section-title">
                    <Ticket size={16} aria-hidden="true" />
                    <span>
                      One-Time Distribution Sheet (
                      {latestIssuedBatch.rows.length}{' '}
                      {latestIssuedBatch.rows.length === 1 ? 'Code' : 'Codes'})
                    </span>
                  </div>
                  <p className="coord-onetime-warning">
                    Save these codes now. For security, full voucher codes are
                    never persisted in the database and cannot be viewed again
                    after you leave this page.
                  </p>
                </div>

                <div className="coord-onetime-actions">
                  <button
                    type="button"
                    className="coord-primary-btn"
                    onClick={handleDownloadBatchCsv}
                  >
                    <Download size={15} aria-hidden="true" />
                    <span>Download Batch CSV</span>
                  </button>
                  <button
                    type="button"
                    className="coord-secondary-btn"
                    onClick={handleCopyAllCodes}
                  >
                    <Copy size={15} aria-hidden="true" />
                    <span>Copy All Codes</span>
                  </button>
                </div>
              </div>

              <div className="coord-onetime-codes-grid">
                {latestIssuedBatch.rows.map((row) => (
                  <div key={row.id} className="coord-onetime-code-chip mono">
                    {row.code}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Campus Voucher Ledger */}
          <div className="coord-ledger-card">
            <div className="coord-ledger-head">
              <div className="coord-section-title">
                <KeyRound size={16} aria-hidden="true" />
                <span>Campus Voucher Ledger</span>
              </div>
              <span className="coord-ledger-count">
                {ledgerItems.length}{' '}
                {ledgerItems.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {ledgerItems.length === 0 ? (
              <p className="coord-ledger-empty">
                No campus access vouchers have been issued yet. Use the batch
                generator above to mint signed student pass cards.
              </p>
            ) : (
              <div className="coord-ledger-table-wrap">
                <table className="coord-ledger-table">
                  <thead>
                    <tr>
                      <th scope="col">Code Prefix</th>
                      <th scope="col">Exam Pass Bundle</th>
                      <th scope="col">Redemptions</th>
                      <th scope="col">Duration</th>
                      <th scope="col">Status</th>
                      <th scope="col">Created</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerItems.map((item) => {
                      const bundleMeta =
                        COMMERCIAL_VOUCHER_BUNDLES[item.bundleId];
                      const isRevoking = revokingId === item.id;
                      return (
                        <tr key={item.id}>
                          <td className="mono coord-ledger-prefix">
                            {item.codePrefix}-••••-••••
                          </td>
                          <td>{bundleMeta.shortLabel}</td>
                          <td className="mono">
                            {item.redemptionsCount} / {item.maxRedemptions}
                          </td>
                          <td className="mono">{item.durationDays}d</td>
                          <td>
                            <span
                              className={`coord-voucher-status is-${item.status}`}
                            >
                              {VOUCHER_STATUS_LABELS[item.status]}
                            </span>
                          </td>
                          <td>{formatShortDate(item.createdAt)}</td>
                          <td>
                            {item.status === 'active' ? (
                              <button
                                type="button"
                                className="coord-revoke-btn"
                                onClick={() =>
                                  handleRevokeVoucher(item.id, item.codePrefix)
                                }
                                disabled={isRevoking || revokingId !== null}
                              >
                                {isRevoking ? (
                                  <>
                                    <Loader2 size={13} className="animate-spin" />
                                    <span>Revoking…</span>
                                  </>
                                ) : (
                                  <>
                                    <Ban size={13} aria-hidden="true" />
                                    <span>Revoke</span>
                                  </>
                                )}
                              </button>
                            ) : (
                              <span className="coord-ledger-muted">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="coord-faculty-notice" role="status">
          <ShieldCheck size={18} aria-hidden="true" />
          <div>
            <div className="coord-faculty-notice-title">
              Faculty Read-Only License View
            </div>
            <p className="coord-faculty-notice-body">
              You are viewing your campus seat capacity and enabled mastery
              studios in faculty read-only mode. Contact your Campus Coordinator
              to generate or revoke batch student access vouchers.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
