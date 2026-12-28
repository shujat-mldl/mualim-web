'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Laptop,
  Loader2,
  LogOut,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import '@/app/(public)/commercial.css';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Modal } from '@/components/ui/Modal';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';

function formatBoundDate(iso: string | null | undefined): string {
  if (!iso) return 'Previously linked';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'Previously linked';
  return new Date(parsed).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// ============================================================================
// 1. PersonalDeviceBlockedGate (Shown if 2nd personal browser hits student route)
// ============================================================================
export interface PersonalDeviceBlockedGateProps {
  boundDeviceLabel: string;
  boundAt: string;
  schoolName: string;
  error: string;
}

export function PersonalDeviceBlockedGate({
  boundDeviceLabel,
  boundAt,
  schoolName,
  error,
}: PersonalDeviceBlockedGateProps) {
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut();
      }
    } catch {
      // Redirect cleanly to /login even if session expired.
    } finally {
      window.location.replace('/login');
    }
  }

  return (
    <main className="device-blocked-shell">
      <section
        className="device-blocked-card"
        aria-label="Personal device limit reached"
      >
        <div className="device-blocked-brand">
          <BrandLogo variant="lockup" size={34} surface="light" priority />
        </div>

        <div className="device-blocked-badge">
          <ShieldAlert size={15} aria-hidden="true" />
          <span>1 Personal Device Policy</span>
        </div>

        <h1>Personal Device Limit Reached</h1>
        <p className="device-blocked-lead">{error}</p>

        <div className="device-blocked-bound-box">
          <div className="device-blocked-bound-row">
            <Laptop size={16} aria-hidden="true" />
            <div>
              <div className="device-blocked-bound-label">
                Currently Linked Personal Device
              </div>
              <div className="device-blocked-bound-val">
                {boundDeviceLabel} · Linked {formatBoundDate(boundAt)}
              </div>
            </div>
          </div>
          <div className="device-blocked-school-meta">{schoolName}</div>
        </div>

        <ul className="device-blocked-rules">
          <li>
            <Monitor size={15} aria-hidden="true" />
            <span>
              You can always sign in freely on any authorized School Computer
              Lab PC without using your personal device slot.
            </span>
          </li>
          <li>
            <ShieldCheck size={15} aria-hidden="true" />
            <span>
              Switched phones or laptops? Only the Mualim Administrator can
              reset your bound personal device from the Administration Portal.
            </span>
          </li>
        </ul>

        <button
          type="button"
          className="admin-btn-primary device-blocked-signout-btn"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
        >
          {signingOut ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <LogOut size={16} aria-hidden="true" />
          )}
          <span>Sign Out &amp; Return to Login</span>
        </button>
      </section>
    </main>
  );
}

// ============================================================================
// 2. PersonalDeviceClaimBridge (Silent single-flight cookie claim after reset)
// ============================================================================
export function PersonalDeviceClaimBridge() {
  const claimedRef = useRef(false);

  useEffect(() => {
    if (claimedRef.current) return;
    claimedRef.current = true;

    void fetch('/api/auth/session-destination', {
      method: 'POST',
      cache: 'no-store',
    }).catch(() => {
      // Non-fatal background cookie claim; next sign-in retries cleanly.
    });
  }, []);

  return null;
}

// ============================================================================
// 3. LabWorkstationSetupModal (Opened on-demand by School IT / Teachers on /login)
// ============================================================================
export interface LabWorkstationSetupModalProps {
  open: boolean;
  onClose: () => void;
}

interface LabStatusState {
  checked: boolean;
  isAuthorizedLabPc: boolean;
  stationLabel?: string;
}

export function LabWorkstationSetupModal({
  open,
  onClose,
}: LabWorkstationSetupModalProps) {
  const [schoolCode, setSchoolCode] = useState('');
  const [labSetupPin, setLabSetupPin] = useState('');
  const [stationLabel, setStationLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [unstamping, setUnstamping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [labStatus, setLabStatus] = useState<LabStatusState>({
    checked: false,
    isAuthorizedLabPc: false,
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch('/api/auth/lab-workstation', {
          method: 'GET',
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          ok?: boolean;
          isAuthorizedLabPc?: boolean;
          stationLabel?: string;
        };
        if (!cancelled) {
          setLabStatus({
            checked: true,
            isAuthorizedLabPc: Boolean(data.isAuthorizedLabPc),
            stationLabel: data.stationLabel,
          });
        }
      } catch {
        if (!cancelled) {
          setLabStatus({ checked: true, isAuthorizedLabPc: false });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  async function handleAuthorize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/lab-workstation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolCode: schoolCode.trim().toUpperCase(),
          labSetupPin: labSetupPin.trim().toUpperCase(),
          stationLabel: stationLabel.trim(),
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        schoolCode?: string;
        stationLabel?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMsg(
          payload.error ?? 'Unable to authorize this school lab computer.'
        );
        return;
      }

      const resolvedLabel = payload.stationLabel ?? stationLabel.trim();
      const resolvedCode = payload.schoolCode ?? schoolCode.trim().toUpperCase();
      setLabStatus({
        checked: true,
        isAuthorizedLabPc: true,
        stationLabel: resolvedLabel,
      });
      setSuccessMsg(
        `This computer is now authorized as ${resolvedLabel}. Students of ${resolvedCode} can sign in here freely without using their personal device slot.`
      );
      setLabSetupPin('');
    } catch {
      setErrorMsg('Network issue while authorizing this lab workstation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnstampBrowser() {
    setUnstamping(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await fetch('/api/auth/lab-workstation', { method: 'DELETE' });
      setLabStatus({ checked: true, isAuthorizedLabPc: false });
    } catch {
      setErrorMsg('Unable to clear local lab stamp right now.');
    } finally {
      setUnstamping(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Authorize School Lab Computer"
      onClose={onClose}
      size="md"
      footer={
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onClose}
        >
          Close
        </button>
      }
    >
      <div className="lab-setup-modal-stack">
        <p className="lab-setup-modal-intro">
          Stamp a physical school computer-lab PC once using your school&apos;s
          Lab Setup PIN from Mualim Administration. Authorized lab PCs stay
          active across student sign-outs without consuming personal device
          slots.
        </p>

        {labStatus.checked && labStatus.isAuthorizedLabPc ? (
          <div className="lab-setup-active-banner" role="status">
            <div className="lab-setup-active-copy">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>
                Active Lab Workstation:{' '}
                <strong>{labStatus.stationLabel ?? 'Authorized PC'}</strong>
              </span>
            </div>
            <button
              type="button"
              className="admin-btn-danger"
              disabled={unstamping}
              onClick={() => void handleUnstampBrowser()}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Clear Stamp</span>
            </button>
          </div>
        ) : null}

        <form
          onSubmit={(event) => void handleAuthorize(event)}
          className="admin-form-stack"
        >
          <div className="admin-field-group">
            <label htmlFor="labModalSchoolCode" className="admin-field-label">
              School Code
            </label>
            <input
              id="labModalSchoolCode"
              type="text"
              className="admin-field-input mono"
              placeholder="e.g. LHR-094"
              value={schoolCode}
              onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
              maxLength={24}
              required
            />
          </div>

          <div className="admin-field-group">
            <label htmlFor="labModalSetupPin" className="admin-field-label">
              School Lab Setup PIN
            </label>
            <input
              id="labModalSetupPin"
              type="text"
              className="admin-field-input mono"
              placeholder="e.g. LAB-7K4M-9P2Q"
              value={labSetupPin}
              onChange={(e) => setLabSetupPin(e.target.value.toUpperCase())}
              maxLength={32}
              required
            />
          </div>

          <div className="admin-field-group">
            <label htmlFor="labModalStationLabel" className="admin-field-label">
              Computer Label
            </label>
            <input
              id="labModalStationLabel"
              type="text"
              className="admin-field-input"
              placeholder="e.g. Lab-PC-01"
              value={stationLabel}
              onChange={(e) => setStationLabel(e.target.value)}
              maxLength={64}
              required
            />
          </div>

          {errorMsg ? (
            <div className="admin-error-banner" role="alert">
              {errorMsg}
            </div>
          ) : null}

          {successMsg ? (
            <div className="lab-setup-success-box" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          ) : null}

          <button
            type="submit"
            className="admin-btn-primary"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <Monitor size={15} aria-hidden="true" />
            )}
            <span>Authorize This Lab Computer</span>
          </button>
        </form>
      </div>
    </Modal>
  );
}
