import { z } from 'zod';

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    schoolCode: z
      .string()
      .trim()
      .min(3, 'Enter a valid school code (e.g. LHR-094).')
      .max(32, 'School code is too long.')
      .transform((value) => value.toUpperCase()),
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
