import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  normalizeStudentLoginEmail,
  registerStudentRequestSchema,
} from '../src/lib/auth/student-identifier.ts';
import { registerStudentRequestSchema as groqSchemasRegisterExport } from '../src/lib/groq/schemas.ts';

describe('Student Identifier Normalization (normalizeStudentLoginEmail)', () => {
  it('preserves real email addresses verbatim after trimming and lowercasing', () => {
    assert.equal(
      normalizeStudentLoginEmail('pilot@mualim.edu.pk', 'LHR-094'),
      'pilot@mualim.edu.pk'
    );
    assert.equal(
      normalizeStudentLoginEmail('  Amina.Tariq@School.Edu.PK  ', 'LHR-094'),
      'amina.tariq@school.edu.pk'
    );
  });

  it('normalizes Roll IDs scoped to the verified school code', () => {
    assert.equal(
      normalizeStudentLoginEmail('2026-042', 'LHR-094'),
      '2026-042.lhr-094@students.mualim.local'
    );
    assert.equal(
      normalizeStudentLoginEmail('  ROLL_2026-042  ', '  LHR-094 '),
      'roll_2026-042.lhr-094@students.mualim.local'
    );
  });

  it('sanitizes unsupported characters while preserving [a-z0-9._-]', () => {
    assert.equal(
      normalizeStudentLoginEmail('CS / 2026#099', 'KHI-102'),
      'cs2026099.khi-102@students.mualim.local'
    );
    assert.equal(
      normalizeStudentLoginEmail('..a..b_1-2..', 'ISB-205'),
      'a.b_1-2.isb-205@students.mualim.local'
    );
  });

  it('rejects empty, overly short, or malformed identifiers and missing school codes', () => {
    for (const invalidId of [
      '',
      '   ',
      'a',
      'ab',
      'a!b',
      '!!!',
      '...',
      '@mualim.edu.pk',
      'student@',
      'bad email@school.edu.pk',
    ]) {
      assert.throws(
        () => normalizeStudentLoginEmail(invalidId, 'LHR-094'),
        /Student ID|school email/i,
        `Expected invalid identifier "${invalidId}" to throw`
      );
    }

    assert.throws(
      () => normalizeStudentLoginEmail('2026-042', ''),
      /school code/i
    );
  });
});

describe('Student Registration Request Schema (registerStudentRequestSchema)', () => {
  it('exports the same canonical schema from src/lib/groq/schemas.ts', () => {
    assert.equal(groqSchemasRegisterExport, registerStudentRequestSchema);
  });

  it('validates a Roll ID registration payload and defaults cohortLabel to Cohort A', () => {
    const parsed = registerStudentRequestSchema.safeParse({
      schoolCode: '  lhr-094 ',
      fullName: '  Amina Tariq  ',
      identifier: '  2026-042 ',
      password: 'strong-password-2026',
    });

    assert.equal(parsed.success, true);
    if (!parsed.success) return;

    assert.deepEqual(parsed.data, {
      schoolCode: 'LHR-094',
      fullName: 'Amina Tariq',
      cohortLabel: 'Cohort A',
      identifier: '2026-042',
      password: 'strong-password-2026',
    });
  });

  it('validates a real school email payload with explicit cohortLabel', () => {
    const parsed = registerStudentRequestSchema.safeParse({
      schoolCode: 'LHR-094',
      fullName: 'Bilal Ahmed',
      cohortLabel: 'Section B',
      identifier: 'bilal.ahmed@mualim.edu.pk',
      password: 'my secure passphrase',
    });

    assert.equal(parsed.success, true);
    if (!parsed.success) return;

    assert.equal(parsed.data.cohortLabel, 'Section B');
    assert.equal(parsed.data.identifier, 'bilal.ahmed@mualim.edu.pk');
    assert.equal(parsed.data.password, 'my secure passphrase');
  });

  it('rejects out-of-bounds schoolCode, fullName, cohortLabel, identifier, and password', () => {
    const validBase = {
      schoolCode: 'LHR-094',
      fullName: 'Amina Tariq',
      cohortLabel: 'Cohort A',
      identifier: '2026-042',
      password: 'password123',
    };

    const invalidCases: Array<[string, Partial<typeof validBase>]> = [
      ['short schoolCode', { schoolCode: 'LH' }],
      ['long schoolCode', { schoolCode: 'A'.repeat(33) }],
      ['short fullName', { fullName: 'A' }],
      ['long fullName', { fullName: 'A'.repeat(81) }],
      ['empty cohortLabel', { cohortLabel: '   ' }],
      ['long cohortLabel', { cohortLabel: 'C'.repeat(33) }],
      ['short identifier', { identifier: 'ab' }],
      ['symbols-only identifier', { identifier: '!!!' }],
      ['long identifier', { identifier: `${'a'.repeat(116)}@m.pk` }],
      ['short password', { password: '1234567' }],
      ['long password', { password: 'p'.repeat(73) }],
    ];

    for (const [label, overrides] of invalidCases) {
      const result = registerStudentRequestSchema.safeParse({
        ...validBase,
        ...overrides,
      });
      assert.equal(
        result.success,
        false,
        `Expected "${label}" to fail schema validation`
      );
    }
  });
});

describe('Student Registration API & Login UI Security Contracts', () => {
  it('enforces server-only registration safeguards and profile upsert in /api/auth/register', () => {
    const routePath = path.resolve(
      process.cwd(),
      'src/app/api/auth/register/route.ts'
    );
    const source = fs.readFileSync(routePath, 'utf8');

    assert.match(source, /checkDistributedRateLimit\(/);
    assert.match(source, /`register:\$\{clientIp\}`/);
    assert.match(source, /status:\s*503/);
    assert.match(source, /email_confirm:\s*true/);
    assert.match(source, /status:\s*409/);
    assert.match(
      source,
      /An account with this Student ID or email already exists\. Switch to Sign In to log in\./
    );
    assert.match(source, /from\('profiles'\)\.upsert\(/);
    assert.match(source, /onConflict:\s*'id'/);
    assert.match(source, /ignoreDuplicates:\s*true/);
  });

  it('keeps /login client-safe, Cobalt-free, and wired to normalizeStudentLoginEmail', () => {
    const loginPath = path.resolve(
      process.cwd(),
      'src/app/(auth)/login/page.tsx'
    );
    const source = fs.readFileSync(loginPath, 'utf8');

    assert.match(source, /normalizeStudentLoginEmail/);
    assert.match(source, /Create Account/);
    assert.match(source, /Sign In/);
    assert.match(source, /\/api\/auth\/register/);
    assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY/);
    assert.doesNotMatch(source, /createSupabaseServiceRoleClient/);
    assert.doesNotMatch(source, /#1D4ED8|--cobalt-/i);
  });
});
