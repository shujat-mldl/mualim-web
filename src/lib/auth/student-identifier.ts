import { z } from 'zod';

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Shared school-lab NAT rate-limit bounds (15-minute sliding window per IP).
 * Sized so 40–60 lab workstations sharing one outbound school IP can sign in
 * or self-register simultaneously without false HTTP 429 lockouts while
 * keeping automated brute-force enumeration bounded.
 */
export const MAX_SCHOOL_LOOKUPS_PER_WINDOW = 250;
export const SCHOOL_LOOKUP_WINDOW_MS = 15 * 60 * 1000;
export const MAX_REGISTRATIONS_PER_WINDOW = 150;
export const REGISTRATION_WINDOW_MS = 15 * 60 * 1000;

/**
 * Pure client-side guard that suppresses redundant `/api/auth/verify-school`
 * network lookups on `#schoolCodeInput` blur events (e.g. partial <3-char
 * input, an already in-flight lookup, an already-verified code, or an
 * unedited code that just failed validation/lookup).
 */
export function shouldSkipBlurSchoolVerify(input: {
  rawCode: string;
  verifiedCode: string | null;
  lastFailedCode: string | null;
  isVerifying: boolean;
}): boolean {
  const normalized = input.rawCode.trim().toUpperCase();
  if (normalized.length < 3) {
    return true;
  }
  if (input.isVerifying) {
    return true;
  }
  if (
    input.verifiedCode !== null &&
    input.verifiedCode.trim().toUpperCase() === normalized
  ) {
    return true;
  }
  if (
    input.lastFailedCode !== null &&
    input.lastFailedCode.trim().toUpperCase() === normalized
  ) {
    return true;
  }
  return false;
}

/**
 * Validates and normalizes a direct real email address for Independent
 * Learners, Teachers, Mualim Staff, and Super Admins who sign in or register
 * without a school code.
 */
export function validateDirectEmailAddress(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@') || !BASIC_EMAIL_REGEX.test(trimmed)) {
    throw new Error('Please enter a valid email address.');
  }
  return trimmed;
}

/**
 * Normalizes a student login identifier (either a real school email or a Roll ID)
 * into a deterministic Supabase Auth email scoped to the verified school code.
 *
 * - Real emails (containing `@`) are trimmed, lowercased, and returned as-is
 *   so existing accounts (e.g. `pilot@mualim.edu.pk`) continue working unchanged.
 * - Roll IDs (without `@`) are sanitized to `[a-z0-9._-]` (min 3 characters) and
 *   mapped to `${sanitized}.${schoolCode.trim().toLowerCase()}@students.mualim.local`.
 */
export function normalizeStudentLoginEmail(
  identifier: string,
  schoolCode: string
): string {
  const trimmed = identifier.trim().toLowerCase();
  if (!trimmed) {
    throw new Error('Please enter your Student ID or school email.');
  }

  if (trimmed.includes('@')) {
    if (!BASIC_EMAIL_REGEX.test(trimmed)) {
      throw new Error('Please enter a valid school email address.');
    }
    return trimmed;
  }

  const sanitized = trimmed
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^\.+|\.+$/g, '')
    .replace(/\.{2,}/g, '.');

  if (sanitized.length < 3) {
    throw new Error(
      'Student ID must include at least 3 letters or numbers (e.g. 2026-042).'
    );
  }

  const normalizedSchoolCode = schoolCode
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^\.+|\.+$/g, '')
    .replace(/\.{2,}/g, '.');

  if (normalizedSchoolCode.length < 2) {
    throw new Error(
      'A valid school code is required to sign in with a Student ID.'
    );
  }

  return `${sanitized}.${normalizedSchoolCode}@students.mualim.local`;
}

export const registerStudentRequestSchema = z
  .object({
    accountType: z.enum(['school_student', 'independent_learner']).optional(),
    schoolCode: z
      .string()
      .trim()
      .max(32, 'School code is too long.')
      .optional()
      .transform((value) => (value ? value.toUpperCase() : undefined)),
    fullName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name (at least 2 characters).')
      .max(80, 'Full name must be 80 characters or fewer.'),
    cohortLabel: z
      .string()
      .trim()
      .min(1, 'Cohort or section cannot be empty.')
      .max(32, 'Cohort or section must be 32 characters or fewer.')
      .default('Cohort A'),
    identifier: z
      .string()
      .trim()
      .min(3, 'Student ID or school email must be at least 3 characters.')
      .max(120, 'Student ID or school email is too long.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long.')
      .max(72, 'Password must be 72 characters or fewer.'),
  })
  .superRefine((data, ctx) => {
    const effectiveAccountType = data.accountType ?? 'school_student';

    if (effectiveAccountType === 'independent_learner') {
      try {
        validateDirectEmailAddress(data.identifier);
      } catch (error) {
        ctx.addIssue({
          code: 'custom',
          path: ['identifier'],
          message:
            error instanceof Error
              ? error.message
              : 'Please enter a valid email address.',
        });
      }
      return;
    }

    if (!data.schoolCode || data.schoolCode.length < 3) {
      ctx.addIssue({
        code: 'custom',
        path: ['schoolCode'],
        message: 'Enter a valid school code (e.g. LHR-094).',
      });
      return;
    }

    try {
      normalizeStudentLoginEmail(data.identifier, data.schoolCode);
    } catch (error) {
      ctx.addIssue({
        code: 'custom',
        path: ['identifier'],
        message:
          error instanceof Error
            ? error.message
            : 'Please enter a valid Student ID or school email.',
      });
    }
  });

export type RegisterStudentRequest = z.infer<
  typeof registerStudentRequestSchema
>;
