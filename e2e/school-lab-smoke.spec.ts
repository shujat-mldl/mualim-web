import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/**
 * Generates a valid 60-byte silent PCM WAV buffer (8 kHz, 16-bit mono) so
 * intercepted `/api/speech/tts` calls resolve instantaneously in Chromium
 * without touching external Groq endpoints or logging playback errors.
 */
function createSilentWavBuffer(): Buffer {
  const dataSize = 16;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8, 'ascii');
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16); // PCM subchunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(8000, 24); // Sample rate
  buffer.writeUInt32LE(16000, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataSize, 40);
  return buffer;
}

const SILENT_WAV = createSilentWavBuffer();

async function stubTts(page: Page): Promise<void> {
  await page.route('**/api/speech/tts', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'audio/wav',
      body: SILENT_WAV,
    });
  });
}

function parseXpCount(text: string | null): number {
  const digits = (text ?? '').replace(/[^0-9]/g, '');
  return digits ? Number.parseInt(digits, 10) : 0;
}

test.describe('SpeakUp by Mualim — School-Lab E2E Smoke Suite', () => {
  test('1. Brand assets, single-flight school lookup dedupe & Roll-ID self-signup (/login -> /dashboard)', async ({
    page,
  }) => {
    let verifySchoolCalls = 0;
    let registerStatus = 0;

    page.on('request', (request) => {
      if (
        request.method() === 'POST' &&
        request.url().includes('/api/auth/verify-school')
      ) {
        verifySchoolCalls += 1;
      }
    });

    page.on('response', (response) => {
      if (
        response.request().method() === 'POST' &&
        response.url().includes('/api/auth/register')
      ) {
        registerStatus = response.status();
      }
    });

    await page.goto('/login');
    await expect(page).toHaveTitle(/SpeakUp by Mualim/);

    // Verify every visible official SpeakUp by Mualim brand logo image loads cleanly
    const brandLogos = page.locator('img[alt="SpeakUp by Mualim"]:visible');
    const visibleLogoCount = await brandLogos.count();
    expect(visibleLogoCount).toBeGreaterThanOrEqual(1);
    const loadedStates = await brandLogos.evaluateAll((imgs) =>
      imgs.map((el) => {
        const img = el as HTMLImageElement;
        return {
          visible: img.offsetWidth > 0 && img.offsetHeight > 0,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
        };
      })
    );
    for (const state of loadedStates) {
      expect(state.visible).toBe(true);
      expect(state.complete).toBe(true);
      expect(state.naturalWidth).toBeGreaterThan(0);
    }

    // Verify upgraded Daylight Game Studio login showcase illustrations load cleanly
    for (const altText of [
      '3D AI English Coach mascot',
      'Two classmates practicing English side by side',
    ]) {
      const illus = page.locator(`img[alt="${altText}"]`);
      await expect(illus).toBeVisible();
      const ready = await illus.evaluate((el) => {
        const img = el as HTMLImageElement;
        return img.complete && img.naturalWidth > 0;
      });
      expect(ready).toBe(true);
    }

    // Partial <3-char school code blur must NOT hit /api/auth/verify-school
    const schoolCodeInput = page.locator('#schoolCodeInput');
    await schoolCodeInput.fill('LH');
    await schoolCodeInput.blur();
    await page.waitForTimeout(250);
    expect(verifySchoolCalls).toBe(0);

    // Switch to Create Account tab
    await page.getByRole('tab', { name: 'Create Account' }).click();
    await expect(
      page.getByRole('heading', { name: /Create your (studio|SpeakUp) account/i })
    ).toBeVisible();

    // Fill student fields first, then fill LHR-094 and click submit immediately so
    // blur + submit race directly exercises single-flight deduplication
    await page.locator('#fullNameInput').fill('Amina Tariq');
    await page.locator('#cohortLabelInput').fill('Cohort A');
    await page.locator('#studentIdInput').fill('2026-042');
    await page.locator('#passwordInput').fill('speakup-lab-2026');
    await schoolCodeInput.fill('LHR-094');

    await page.getByRole('button', { name: 'Create Student Account' }).click();

    await page.waitForURL('**/dashboard');
    expect(verifySchoolCalls).toBeLessThanOrEqual(1);
    expect(verifySchoolCalls).toBe(1);
    expect(registerStatus).toBe(201);

    await expect(page.locator('.today-mission-hero')).toBeVisible();
    await expect(
      page.locator('main').getByText(/Foundation/i).first()
    ).toBeVisible();
    await expect(page.getByLabel('Select study unit')).toBeVisible();
  });

  test('2. Unified Daylight Navigation Header, Guided Today Studio & Universal Slide-Over Menu Drawer', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/dashboard');

    const sidebar = page.locator('#mainSidebar');
    await expect(sidebar).not.toHaveClass(/\bmobile-open\b/);

    const missionHero = page.locator('.today-mission-hero');
    const lessonSpine = page.locator('.today-lesson-spine-card');
    await expect(missionHero).toBeVisible();
    await expect(lessonSpine).toBeVisible();

    // Verify Topbar primary nav and right HUD cluster NEVER overlap across desktop, 125%-scaled school lab PC (1092px), and 1024px tablet
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 1092, height: 768 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(vp);
      await expect(page.locator('.topbar-primary-nav')).toBeVisible();
      const navBox = await page.locator('.topbar-primary-nav').boundingBox();
      const rightBox = await page.locator('.topbar-right').boundingBox();
      expect(navBox).not.toBeNull();
      expect(rightBox).not.toBeNull();
      expect(navBox!.x + navBox!.width).toBeLessThanOrEqual(rightBox!.x - 4);
    }
    await page.setViewportSize({ width: 1280, height: 800 });

    // Verify domain-named "Speaking" dropdown opens 1-on-1 AI Coach, 2-Up Classmate Partner & Speaking Feedback and closes on Escape
    const speakingDropdownTrigger = page.getByRole('button', {
      name: /^Speaking$/i,
    });
    await expect(speakingDropdownTrigger).toBeVisible();
    await speakingDropdownTrigger.click();
    const speakingDropdownMenu = page.getByRole('menu', { name: 'Speaking' });
    await expect(speakingDropdownMenu).toBeVisible();
    for (const [itemLabel, expectedHref] of [
      ['1-on-1 AI Coach', '/speaking-studio'],
      ['2-Up Classmate Partner', '/speaking-studio?mode=partner'],
      ['Speaking Feedback', '/feedback/latest'],
    ] as const) {
      const menuItem = speakingDropdownMenu.getByRole('menuitem', {
        name: new RegExp(itemLabel, 'i'),
      });
      await expect(menuItem).toBeVisible();
      await expect(menuItem).toHaveAttribute('href', expectedHref);
    }
    await page.keyboard.press('Escape');
    await expect(speakingDropdownMenu).toBeHidden();

    // Verify domain-named "Practice" dropdown opens all 4 practice studios and closes on Escape
    const practiceDropdownTrigger = page.getByRole('button', {
      name: /^Practice$/i,
    });
    await expect(practiceDropdownTrigger).toBeVisible();
    await practiceDropdownTrigger.click();
    const practiceDropdownMenu = page.getByRole('menu', { name: 'Practice' });
    await expect(practiceDropdownMenu).toBeVisible();
    for (const [itemLabel, expectedHref] of [
      ['Vocabulary Flashcards', '/practice/vocabulary'],
      ['Sound & Stress Gym', '/practice/vocabulary?view=workout'],
      ['Skill Gym', '/practice/writing-grammar'],
      ['Listening Quests', '/practice/listening'],
    ] as const) {
      const menuItem = practiceDropdownMenu.getByRole('menuitem', {
        name: new RegExp(itemLabel, 'i'),
      });
      await expect(menuItem).toBeVisible();
      await expect(menuItem).toHaveAttribute('href', expectedHref);
    }
    await page.keyboard.press('Escape');
    await expect(practiceDropdownMenu).toBeHidden();

    // Verify warm-gold "IELTS & Beyond" Exam Mastery dropdown opens with IELTS (#1), OET Healthcare (#2), and Career & Interviews (#3), then closes on Escape
    const examsDropdownTrigger = page.getByRole('button', {
      name: /^IELTS & Beyond$/i,
    });
    await expect(examsDropdownTrigger).toBeVisible();
    await examsDropdownTrigger.click();
    const examsDropdownMenu = page.getByRole('menu', {
      name: 'IELTS & Beyond',
    });
    await expect(examsDropdownMenu).toBeVisible();
    const examMenuItems = examsDropdownMenu.getByRole('menuitem');
    await expect(examMenuItems).toHaveCount(3);
    await expect(examMenuItems.nth(0)).toContainText(/IELTS/i);
    await expect(examMenuItems.nth(0)).toHaveAttribute('href', '/ielts');
    await expect(examMenuItems.nth(1)).toContainText(/OET Healthcare/i);
    await expect(examMenuItems.nth(1)).toHaveAttribute('href', '/oet');
    await expect(examMenuItems.nth(2)).toContainText(/Career & Interviews/i);
    await expect(examMenuItems.nth(2)).toHaveAttribute('href', '/career');
    await page.keyboard.press('Escape');
    await expect(examsDropdownMenu).toBeHidden();

    // Verify Topbar Fluency XP pill is a 1-tap clickable link to /progress
    const xpProgressLink = page.locator('a.xp-pill-top');
    await expect(xpProgressLink).toBeVisible();
    await expect(xpProgressLink).toHaveAttribute('href', '/progress');

    // Verify toggling default Urdu: OFF -> Urdu: ON -> Urdu: OFF cleanly in Topbar HUD
    const urduToggle = page.locator('.urdu-hud-pill');
    await expect(urduToggle).toContainText('Urdu: OFF');
    await urduToggle.click();
    await expect(urduToggle).toContainText('Urdu: ON');
    await urduToggle.click();
    await expect(urduToggle).toContainText('Urdu: OFF');

    // Verify SS1–SS4 Today Home Screen simplifications (no Band 3, Today Vocab, Urdu/readiness boxes, or Unit Overview button)
    await expect(page.locator('.today-band-3')).toHaveCount(0);
    await expect(page.locator('.today-vocab-card')).toHaveCount(0);
    await expect(missionHero.locator('.today-mission-urdu-wrap')).toHaveCount(0);
    await expect(missionHero.locator('.today-readiness-box')).toHaveCount(0);
    await expect(
      missionHero.getByRole('link', { name: /Unit Overview/i })
    ).toHaveCount(0);

    // Verify Wave 5 Quick-Launch strip & merged Unit Selector inside Guided Unit Spine header
    await expect(page.locator('.today-quick-launch-bar')).toBeVisible();
    await expect(page.locator('.today-unit-context-bar')).toHaveCount(0);
    await expect(lessonSpine.getByLabel('Select study unit')).toBeVisible();

    // Verify SS5 viewport efficiency: Guided Lesson Spine starts well above the fold on desktop (< 390px excluding optional 1-time placement banner)
    const placementBanner = page.getByRole('region', {
      name: 'Optional 3-Minute Spoken Placement Check',
    });
    const placementBox = (await placementBanner.isVisible())
      ? await placementBanner.boundingBox()
      : null;
    const spineBox = await lessonSpine.boundingBox();
    expect(spineBox).not.toBeNull();
    const effectiveSpineTop =
      spineBox!.y - (placementBox ? placementBox.height + 12 : 0);
    expect(effectiveSpineTop).toBeLessThan(390);

    // Switch to Unit 1 via the grouped 24-unit selector and open Lesson 1 from the Guided Unit Spine
    await lessonSpine.getByLabel('Select study unit').selectOption('u1');
    await expect(lessonSpine).toContainText(/Unit 1:/);

    const lessonLink = lessonSpine.locator('a[href="/lessons/u1-l1"]');
    await expect(lessonLink).toBeVisible();
    await lessonLink.click();
    await page.waitForURL('**/lessons/u1-l1');

    // Unified Daylight Navigation Header provides a visible 1-click return link to /dashboard (Today)
    const backToToday = page
      .locator('header')
      .getByRole('link', { name: 'Today', exact: true });
    await expect(backToToday).toBeVisible();
    await expect(backToToday).toHaveAttribute('href', '/dashboard');

    // Universal Slide-Over Menu Drawer on desktop (1280x800) + Escape close
    const drawerToggle = page.getByRole('button', {
      name: /Expand sidebar|Collapse sidebar/,
    });
    await drawerToggle.click();

    await expect(sidebar).toHaveClass(/\bmobile-open\b/);
    await expect(
      sidebar.locator(
        '.brand-surface-pill img[src="/brand/speakup-by-mualim-lockup.png"]'
      )
    ).toBeVisible();
    await expect(
      sidebar.locator('.nav-label', { hasText: 'All Units' })
    ).toBeVisible();
    await expect(
      sidebar.locator('.nav-label', { hasText: 'Speaking' }).first()
    ).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(sidebar).not.toHaveClass(/\bmobile-open\b/);

    // Switch to mobile viewport (390x844) and verify slide-over Menu Drawer
    await page.setViewportSize({ width: 390, height: 844 });
    await drawerToggle.click();

    await expect(sidebar).toHaveClass(/\bmobile-open\b/);
    await expect(
      sidebar.locator(
        '.brand-surface-pill img[src="/brand/speakup-by-mualim-lockup.png"]'
      )
    ).toBeVisible();
    await expect(
      sidebar.locator('.nav-label', { hasText: 'All Units' })
    ).toBeVisible();
    await expect(
      sidebar.locator('.nav-label', { hasText: 'Speaking' }).first()
    ).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(sidebar).not.toHaveClass(/\bmobile-open\b/);
  });

  test('3. 5-step lesson mastery gates & live Topbar XP sync (/lessons/u4-l3)', async ({
    page,
  }) => {
    await stubTts(page);

    const transcribeUploads: string[] = [];
    await page.route('**/api/speaking/transcribe', async (route) => {
      const request = route.request();
      const contentType = request.headers()['content-type'] ?? '';
      expect(request.method()).toBe('POST');
      expect(contentType).toContain('multipart/form-data');

      const bodyText = request.postDataBuffer()?.toString('latin1') ?? '';
      expect(bodyText).toContain('name="audio"');
      transcribeUploads.push(bodyText);

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transcript:
            'Lahore Fort was built and expanded during the Mughal era. Its famous Alamgiri Gate was constructed in 1673, the halls were decorated with mirrors, and today the monument is preserved as national heritage.',
          verifiedDurationSec: 16,
        }),
      });
    });

    await page.goto('/lessons/u4-l3');
    await expect(
      page.getByRole('heading', {
        name: /Unit 13 · Describing How Things Were Built/,
      })
    ).toBeVisible();

    const xpPill = page.locator('.xp-pill-top');
    const initialXp = parseXpCount(await xpPill.textContent());

    // --- Step 1: Interactive Whole-Sentence Spot the Slip (error modal w/ zero spoilers -> inline success w/ zero modal) + 15-Second Spoken Warm-Up ---
    const spotSlipCard = page.locator('[data-tour="step1-spot-slip"]');
    await expect(spotSlipCard).toBeVisible();
    const slipTextarea = spotSlipCard.locator('textarea.slip-rewrite-input');
    const checkSlipBtn = spotSlipCard.getByRole('button', {
      name: /Check My Fix/i,
    });

    // Branch A (Incorrect / Unfixed Slip): opens zero-spoiler diagnostic modal and NEVER leaks the answer
    await slipTextarea.fill(
      'The gate was build in 1673 and the walls preserved well.'
    );
    await checkSlipBtn.click();

    const slipDialog = page.getByRole('dialog');
    await expect(slipDialog).toBeVisible();
    await expect(slipDialog).toContainText('How to Spot & Fix It');
    await expect(slipDialog).not.toContainText(
      'The gate was built in 1673 and the walls were preserved well.'
    );

    await slipDialog
      .getByRole('button', { name: 'Edit My Sentence & Try Again' })
      .click();
    await expect(slipDialog).toBeHidden();

    // Branch B (Correct Whole-Sentence Fix): strictly inline emerald feedback with NO modal popup
    await slipTextarea.fill(
      'The gate was built in 1673 and the walls were preserved well.'
    );
    await checkSlipBtn.click();

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(spotSlipCard.getByText('Slip Spotted & Fixed!')).toBeVisible();
    await expect(
      spotSlipCard.getByRole('button', { name: 'Hear Natural Fix' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Record 15-Sec Warm-Up' }).click();
    await expect(
      page.getByText('Listening to your 15-second warm-up…')
    ).toBeVisible();
    await page.waitForTimeout(350);

    await page.getByRole('button', { name: 'Finish & Verify Warm-Up' }).click();
    await expect(page.getByText('Mastered (+10 XP)')).toBeVisible();
    await expect
      .poll(async () => parseXpCount(await xpPill.textContent()))
      .toBe(initialXp + 10);
    expect(transcribeUploads).toHaveLength(1);

    // --- Step 2: Phonology-First Beat 1 (Stress & Pronunciation) -> Beat 2 (Rule & Model Voices) ---
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(
      page.getByText('Step 2 · Key Concept & Model Examples')
    ).toBeVisible();

    const beatDock = page.locator('.beat-switcher-dock');
    await expect(beatDock).toBeVisible();
    await expect(beatDock).toContainText('0 / 4 completed');
    await expect(
      beatDock.locator('.beat-pill-status.is-completed')
    ).toHaveCount(0);

    const stressBeatBtn = page.getByRole('button', {
      name: '1. Stress & Pronunciation',
    });
    await expect(stressBeatBtn).toBeVisible();
    await expect(stressBeatBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('button', { name: 'Say Word' }).first()
    ).toBeVisible();

    const modelsBeatBtn = page.getByRole('button', {
      name: '2. Rule & Model Voices',
    });
    await modelsBeatBtn.click();
    await expect(modelsBeatBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(beatDock).toContainText('0 / 4 completed');
    await expect(
      beatDock.locator('.beat-pill-status.is-completed')
    ).toHaveCount(0);

    const repeatModel1Btn = page.getByRole('button', {
      name: 'Repeat model example 1',
    });
    await expect(repeatModel1Btn).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Listen to model example 1' })
    ).toBeVisible();

    // Exercise whole-sentence Repeat diagnostic feedback modal on Model Sentence 1
    await repeatModel1Btn.click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Stop & Check' }).click();
    await expect(
      page.getByRole('heading', {
        name: 'Pronunciation Check · Model Sentence 1',
      })
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Word-by-word pronunciation check' })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(
      page.getByRole('heading', {
        name: 'Pronunciation Check · Model Sentence 1',
      })
    ).toBeHidden();
    expect(transcribeUploads).toHaveLength(2);

    // Clicking Tab 4 and Tab 3 without solving tasks must keep 0 / 4 completed and ZERO checkmarks
    const dialogueBeatBtn = page.getByRole('button', {
      name: '4. Karaoke Dialogue',
    });
    await dialogueBeatBtn.click();
    await expect(dialogueBeatBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(beatDock).toContainText('0 / 4 completed');
    await expect(
      beatDock.locator('.beat-pill-status.is-completed')
    ).toHaveCount(0);

    const slipsBeatBtn = page.getByRole('button', {
      name: '3. Common Speaking Slips',
    });
    await slipsBeatBtn.click();
    await expect(slipsBeatBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(beatDock).toContainText('0 / 4 completed');
    await expect(
      beatDock.locator('.beat-pill-status.is-completed')
    ).toHaveCount(0);

    // Solve Slip 1 -> Tab 3 badge advances to 1/2 (still 0 / 4 completed, 0 checkmarks)
    const slipInputs = page.locator('.slips-flip-grid textarea.slip-rewrite-input');
    const slipCheckBtns = page.locator('.slips-flip-grid').getByRole('button', {
      name: /Check My Fix/i,
    });
    await slipInputs.nth(0).fill('The gate was built in 1673.');
    await slipCheckBtns.nth(0).click();
    await expect(slipsBeatBtn.locator('.beat-pill-status')).toHaveText('1/2');
    await expect(beatDock).toContainText('0 / 4 completed');
    await expect(
      beatDock.locator('.beat-pill-status.is-completed')
    ).toHaveCount(0);

    // Solve Slip 2 (2/2 = 100%) -> Tab 3 turns green ✓ (1 / 4 completed)
    await slipInputs.nth(1).fill('The fort was constructed by artisans.');
    await slipCheckBtns.nth(1).click();
    await expect(
      slipsBeatBtn.locator('.beat-pill-status.is-completed')
    ).toBeVisible();
    await expect(beatDock).toContainText('1 / 4 completed');
    await expect(
      beatDock.locator('.beat-pill-status.is-completed')
    ).toHaveCount(1);

    // All 4 tabs visited + 2/2 slips solved + no-speakers read-aloud fallback -> Step 2 Mastered
    await page
      .locator('.no-speakers-fallback-row input[type="checkbox"]')
      .check();
    await expect(page.getByText('Step 2 Pass Criteria')).toBeVisible();
    await expect(
      page
        .getByRole('region', { name: 'Step mastery criteria' })
        .getByText('Step Mastered')
    ).toBeVisible();

    // --- Step 3: Guided Speaking 30-Second Rehearsal ---
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(
      page.getByText('Step 3 · Guided Speaking (30-Second Rehearsal)')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Start 30-Second Rehearsal' }).click();
    await expect(page.getByText('Recording Guided Rehearsal')).toBeVisible();
    await page.waitForTimeout(350);

    await page
      .getByRole('button', { name: 'Finish & Verify Rehearsal' })
      .click();
    await expect(
      page.getByText('16s of clear speech verified (+20 Fluency XP)')
    ).toBeVisible();
    await expect
      .poll(async () => parseXpCount(await xpPill.textContent()))
      .toBe(initialXp + 30);
    expect(transcribeUploads).toHaveLength(3);

    // --- Step 4: Grammar MCQ (honest Crimson fail -> Retry Missed -> Pass) + Writing Lab ---
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(
      page.getByRole('heading', { name: 'Grammar & Writing Practice' })
    ).toBeVisible();

    // Submit 3 intentionally wrong + 2 correct answers (40% < 80%) on canonical 5-question u4-l3 Full Sheet
    for (const opt of [
      'was building',
      'was carved',
      'was constructed / moreover',
      'loudness',
      'That is a wonderful question — these arches were constructed by local artisans and are carefully preserved today.',
    ]) {
      await page.getByRole('button', { name: opt, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Check My Answers' }).click();

    await expect(page.getByText(/80% needed to pass/).first()).toBeVisible();
    const retryMissedBtn = page.getByRole('button', {
      name: /Retry Missed Questions \(3\)/,
    });
    await expect(retryMissedBtn).toBeVisible();

    // Retry the 3 missed questions with correct answers for u4-l3
    await retryMissedBtn.click();
    for (const correctOpt of ['was built', 'were carved', 'inscription']) {
      await page.getByRole('button', { name: correctOpt, exact: true }).click();
    }
    await page
      .getByRole('button', { name: /^(Check My Answers|Re-Check Answers)$/ })
      .click();
    await expect(page.getByText(/Score: 5 \/ 5 \(100%\)/)).toBeVisible();

    // Switch to Writing tab and pass deterministic rubric evaluation (>= 40 words, >= 2 keywords)
    await page.getByRole('tab', { name: /^Writing/ }).click();
    const writingDraft =
      'Lahore Fort was built and expanded over several centuries during the Mughal era. Its famous Alamgiri Gate was constructed in 1673, and the halls of Sheesh Mahal were decorated with intricate mirrors. Today, the monument is preserved as a proud national heritage site.';
    await page.locator('#lessonWritingInput').fill(writingDraft);
    await page.getByRole('button', { name: 'Check My Writing' }).click();
    await expect(page.getByText('✓ Writing Check Passed')).toBeVisible();

    // --- Step 5: Summary Milestone (+50 XP) & Speaking Studio Handoff ---
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(
      page.getByText('Lesson Milestone Reached · +50 Fluency XP')
    ).toBeVisible();
    await expect(page.getByText('5 / 5')).toBeVisible();
    await expect
      .poll(async () => parseXpCount(await xpPill.textContent()))
      .toBe(initialXp + 80);

    const studioLink = page.getByRole('link', {
      name: 'Open AI Speaking Studio',
    });
    await expect(studioLink).toBeVisible();
    await expect(studioLink).toHaveAttribute('href', /^\/speaking-studio\?/);
  });

  test('4. AI Speaking Studio conversation loop & 6-dimension feedback (/speaking-studio -> /feedback/[sessionId])', async ({
    page,
  }) => {
    await stubTts(page);

    let studioTranscribeCount = 0;
    await page.route('**/api/speaking/transcribe', async (route) => {
      const request = route.request();
      expect(request.method()).toBe('POST');
      expect(request.headers()['content-type'] ?? '').toContain(
        'multipart/form-data'
      );
      studioTranscribeCount += 1;

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transcript:
            'Last week our school science group collaborated on a clean energy solar water heater and explained every step clearly during our presentation.',
          verifiedDurationSec: 12,
        }),
      });
    });

    const sessionPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/api/speaking/session') &&
        res.status() === 201
    );

    await page.goto('/speaking-studio');
    await sessionPromise;

    const coachBubbles = page.locator('.msg-bubble.ai');
    await expect(coachBubbles.first()).toContainText('SpeakUp AI Coach');

    // Decluttered AI Coach HUD & left rail assertions
    await expect(page.locator('.studio-goal-mini-card')).toHaveCount(0);
    await expect(
      page.locator('.studio-top-hud').getByText(/Today's Studio/i)
    ).toHaveCount(0);

    // Open and cleanly close School Lab Mic & Headset Check modal
    await page.getByRole('button', { name: 'Mic & Speakers Check' }).click();
    await expect(
      page.getByRole('heading', { name: 'School Lab Mic & Headset Check' })
    ).toBeVisible();
    await page
      .getByRole('button', { name: 'All Set — Ready to Speak' })
      .click();
    await expect(
      page.getByRole('heading', { name: 'School Lab Mic & Headset Check' })
    ).toBeHidden();
    await expect(page.getByText('✓ Mic Ready')).toBeVisible();

    // Record a real MediaRecorder turn and verify student + follow-up AI Coach bubbles append
    const micButton = page.locator('.studio-mic-btn');
    await expect(micButton).toHaveAttribute('aria-label', 'Click to Speak');
    await micButton.click();

    await expect(micButton).toHaveClass(/\brecording\b/);
    await expect(micButton).toHaveAttribute('aria-label', 'Stop & Send Turn');
    await page.waitForTimeout(400);

    const turnPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/api/speaking/turn') &&
        res.status() === 200
    );
    await micButton.click();
    await turnPromise;
    expect(studioTranscribeCount).toBe(1);

    await expect(page.locator('.msg-bubble.student')).toHaveCount(1);
    await expect(
      page.getByRole('button', { name: 'Play your recorded voice' })
    ).toBeVisible();
    await expect(coachBubbles).toHaveCount(2);

    // Generate 6-dimension feedback and navigate to /feedback/[sessionId]
    const feedbackPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/api/speaking/feedback') &&
        res.status() === 200
    );
    await page.getByRole('button', { name: 'View Feedback' }).click();
    await feedbackPromise;
    await page.waitForURL('**/feedback/**');

    for (const dimension of [
      'Grammar Accuracy',
      'Clear Pronunciation',
      'Sentence Structure',
      'Vocabulary Choice',
      'Fluency & Pacing',
      'Staying on Topic',
    ]) {
      await expect(
        page.locator('.skill-row').getByText(dimension, { exact: true })
      ).toBeVisible();
    }

    await expect(
      page.getByText(/SpeakUp by Mualim focuses on clear pronunciation/i)
    ).toBeVisible();
    await expect(
      page.locator('.feedback-hero-banner').getByText(/Today's Studio/i)
    ).toHaveCount(0);
    await expect(
      page.locator('[data-tour="feedback-rubric"] .micro-tile')
    ).toHaveCount(2);
    await expect(
      page.getByRole('heading', { name: 'Sentences to Practice Again' })
    ).toBeVisible();
    await expect(page.locator('.coaching-card').first()).toBeVisible();
    await expect(
      page.getByText('1. What You Said').first()
    ).toBeVisible();
    await expect(
      page.getByText('2. Try Saying It Like This').first()
    ).toBeVisible();
  });

  test('5. Shared Computer Lab Mode warning modal & full sign-out workstation wipe', async ({
    page,
  }) => {
    await page.goto('/dashboard');

    await page.evaluate(() => {
      window.localStorage.setItem(
        'mualim_draft_lesson_u1-l1',
        'secret student draft'
      );
      window.localStorage.setItem(
        'mualim_extra_draft_u1',
        'extra writing draft'
      );
    });

    // Open Shared Computer Lab Mode info modal -> preview 2-minute inactivity reminder -> extend
    await page.getByRole('button', { name: 'Shared Lab Mode' }).click();
    await expect(
      page.getByRole('heading', { name: 'Shared Computer Lab Mode Active' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Preview 2-Min Warning' }).click();
    await expect(
      page.getByRole('heading', {
        name: 'Still working? (2 minutes remaining)',
      })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Stay Signed In' }).click();
    await expect(
      page.getByRole('heading', {
        name: 'Still working? (2 minutes remaining)',
      })
    ).toBeHidden();

    // Sign out and assert hard redirect to /login + full localStorage workstation wipe
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.waitForURL('**/login');

    const storageAfterSignOut = await page.evaluate(() => ({
      lessonDraft: window.localStorage.getItem('mualim_draft_lesson_u1-l1'),
      extraDraft: window.localStorage.getItem('mualim_extra_draft_u1'),
    }));
    expect(storageAfterSignOut.lessonDraft).toBeNull();
    expect(storageAfterSignOut.extraDraft).toBeNull();
  });

  test('6. Teacher & Lab Coordinator analytics portal, cohort/at-risk filtering & CSV export (/teacher)', async ({
    page,
  }) => {
    await page.goto('/teacher');

    // School header & read-only context
    await expect(
      page.getByRole('heading', {
        name: /Model Secondary School, Lahore — Cohort & Lab Analytics/,
      })
    ).toBeVisible();
    await expect(page.getByText('LHR-094', { exact: true })).toBeVisible();
    await expect(
      page.getByText('School Analytics · Read-Only', { exact: true })
    ).toBeVisible();

    // All 4 cohort KPI cards render cleanly
    for (const kpiTitle of [
      'Active Learners (7d PKT)',
      'Verified Lab Speaking',
      'Lessons Mastered',
      'Avg Speaking Rubric',
    ]) {
      await expect(
        page.locator('.kpi-eyebrow').getByText(kpiTitle, { exact: true })
      ).toBeVisible();
    }
    await expect(page.getByText('8 / 10', { exact: true })).toBeVisible();
    await expect(page.getByText('2 need attention', { exact: true })).toBeVisible();

    // Top Coaching Focus Areas & Proficiency Stage Distribution cards
    await expect(
      page.getByRole('heading', { name: 'Top Coaching Focus Areas' })
    ).toBeVisible();
    for (const focusArea of [
      'Past-Tense Consistency',
      'Redundant Prepositions',
      'Article Precision',
      'Topic Signposting',
    ]) {
      await expect(page.getByText(focusArea, { exact: true })).toBeVisible();
    }

    await expect(
      page.getByRole('heading', { name: 'Proficiency Stage Distribution' })
    ).toBeVisible();
    for (const stage of [
      'Foundation',
      'Developing',
      'Intermediate',
      'Advanced',
    ]) {
      await expect(
        page.locator('.skill-row').getByText(stage, { exact: true })
      ).toBeVisible();
    }

    // 10-student preview roster renders (staff profile excluded from student rows)
    const rosterTable = page.getByRole('table', {
      name: 'School cohort learner progress',
    });
    const rosterRows = rosterTable.locator('tbody tr');
    await expect(rosterRows).toHaveCount(10);
    await expect(rosterTable).not.toContainText('Prof. Nadia Qureshi');

    // Exercise Cohort filtering -> Cohort A has 5 students
    const cohortSelect = page.getByLabel('Filter by cohort');
    await cohortSelect.selectOption('Cohort A');
    await expect(rosterRows).toHaveCount(5);
    await expect(rosterTable).toContainText('Amina Tariq');
    await expect(rosterTable).toContainText('Zainab Raza');
    await expect(rosterTable).not.toContainText('Hamza Nawaz');

    // Combine with Needs Attention (0 min / 7d) -> 1 Cohort A learner (Zainab Raza)
    await page.getByRole('button', { name: /Needs Attention \(2\)/ }).click();
    await expect(rosterRows).toHaveCount(1);
    await expect(rosterTable).toContainText('Zainab Raza');
    await expect(rosterTable).not.toContainText('Danish Ali');

    // Broaden back to All Cohorts while Needs Attention remains active -> both inactive learners
    await cohortSelect.selectOption('ALL');
    await expect(rosterRows).toHaveCount(2);
    await expect(rosterTable).toContainText('Zainab Raza');
    await expect(rosterTable).toContainText('Danish Ali');

    // Reset Filters restores full 10-student preview roster
    const resetBtn = page.getByRole('button', { name: 'Reset Filters' });
    await expect(resetBtn).toBeVisible();
    await resetBtn.click();
    await expect(rosterRows).toHaveCount(10);
    await expect(cohortSelect).toHaveValue('ALL');
    await expect(resetBtn).toBeHidden();

    // Trigger Export Cohort CSV and validate filename + RFC-4180 CSV contents
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export Cohort CSV' }).click(),
    ]);

    expect(download.suggestedFilename()).toMatch(
      /^speakup-lhr-094-cohort-\d{4}-\d{2}-\d{2}\.csv$/
    );

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const csvContent = readFileSync(downloadPath!, 'utf8');
    const csvLines = csvContent.split(/\r?\n/);

    expect(csvLines).toHaveLength(11);
    expect(csvLines[0]).toBe(
      'Student Name,Cohort,Proficiency Stage,Verified Speaking Min (7d PKT),Verified Speaking Min (Total),Lessons Mastered,Lessons In Progress,Avg Speaking Score,Daily Streak (PKT),Last Active (PKT),Vocab Verified,Writing Evaluated,Pending Coaching Retries,Activity Status'
    );
    expect(csvContent).toContain('Amina Tariq,Cohort A,Advanced,');
    expect(csvContent).toContain('Active (7d)');
    expect(csvContent).toContain('Zainab Raza,Cohort A,Foundation,0,');
    expect(csvContent).toContain('Danish Ali,Cohort B,Developing,0,');
    expect(csvContent).toContain('Needs Attention (0 min / 7d)');
    expect(csvContent).not.toContain('Prof. Nadia Qureshi');
  });

  test('7. Optional 3-minute spoken placement check & Intermediate stage unlock (/dashboard -> /placement -> /learning-path)', async ({
    page,
  }) => {
    await stubTts(page);

    // Ensure clean dev_preview placement state so Journey 7 is idempotent on retries
    await page.request.post('/api/placement/skip', {
      data: { resetDevPreview: true },
    });

    const placementTranscripts = [
      'On a typical school morning, I wake up early, review my timetable, and arrive before assembly. First, we attend science class, and one lab activity I genuinely enjoy is practicing clear spoken English presentations with classmates.',
      'Last term, our team built a solar water filter for the campus exhibition. First, we gathered clean sand, charcoal, and plastic bottles; then we tested drainage speed carefully, and as a result our demonstration earned enthusiastic applause.',
      'In my view, dedicating half of each English period to speaking aloud is essential because regular conversation builds real confidence quickly. Furthermore, while silent worksheets reinforce spelling rules, guided speaking prepares students for university interviews and teamwork.',
    ];
    let transcribeIndex = 0;

    await page.route('**/api/speaking/transcribe', async (route) => {
      const request = route.request();
      expect(request.method()).toBe('POST');
      expect(request.headers()['content-type'] ?? '').toContain(
        'multipart/form-data'
      );

      const transcript =
        placementTranscripts[
          Math.min(transcribeIndex, placementTranscripts.length - 1)
        ]!;
      transcribeIndex += 1;

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transcript,
          verifiedDurationSec: 18,
        }),
      });
    });

    // 1. Verify optional placement invite banner renders on /dashboard and opens /placement
    await page.goto('/dashboard');
    const inviteLink = page.getByRole('link', {
      name: /Take 3-Min Spoken Check \(\+30 XP\)/,
    });
    await expect(inviteLink).toBeVisible();
    await inviteLink.click();
    await page.waitForURL('**/placement');

    await expect(
      page.getByRole('heading', { name: 'Adaptive Spoken Placement Check' })
    ).toBeVisible();

    const xpPill = page.locator('.xp-pill-top');
    const initialXp = parseXpCount(await xpPill.textContent());

    // 2. Record all 3 graduated spoken prompts via fake mic stream
    for (let promptIdx = 0; promptIdx < 3; promptIdx += 1) {
      await expect(
        page.getByText(`Question ${promptIdx + 1} of 3`, { exact: true })
      ).toBeVisible();

      const startBtn = page.getByRole('button', { name: 'Start Recording' });
      await startBtn.click();

      const stopBtn = page.getByRole('button', {
        name: 'Stop & Verify Speech',
      });
      await expect(stopBtn).toHaveClass(/\brecording\b/);
      await page.waitForTimeout(350);
      await stopBtn.click();

      await expect(page.getByText(/18s verified/)).toBeVisible();

      if (promptIdx < 2) {
        await page.getByRole('button', { name: 'Next Question →' }).click();
      }
    }

    expect(transcribeIndex).toBe(3);

    // 3. Submit placement evaluation and assert Intermediate Stage recommendation + +30 XP
    const evalPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/api/placement/evaluate') &&
        res.status() === 200
    );
    await page
      .getByRole('button', { name: 'Finish & Get My Stage Recommendation' })
      .click();
    await evalPromise;

    await expect(
      page.getByRole('heading', { name: 'Intermediate Stage Unlocked' })
    ).toBeVisible();
    await expect(page.getByText('+30 XP', { exact: true })).toBeVisible();
    await expect
      .poll(async () => parseXpCount(await xpPill.textContent()))
      .toBe(initialXp + 30);

    for (const barLabel of [
      'Fluency & Pacing',
      'Grammar & Tense Control',
      'Vocabulary Range',
    ]) {
      await expect(
        page.locator('.skill-row').getByText(barLabel, { exact: true })
      ).toBeVisible();
    }

    const startStageLink = page.getByRole('link', {
      name: /Start Intermediate Stage \(Unit \d+ ·/,
    });
    await expect(startStageLink).toBeVisible();
    await expect(startStageLink).toHaveAttribute('href', '/units/u4');

    // 4. Verify Learning Path reflects Intermediate (u4) as Active & earlier stages open while Advanced stays locked
    await page.getByRole('link', { name: 'Browse All Units' }).click();
    await page.waitForURL('**/learning-path');

    await expect(
      page.getByRole('button', { name: 'Intermediate · Current' })
    ).toBeVisible();

    // Current active stage (Intermediate, nth 2) auto-expands on arrival while Foundation/Developing/Advanced start collapsed
    const stageTriggers = page.locator('.stage-accordion-trigger');
    await expect(stageTriggers).toHaveCount(4);
    await expect(stageTriggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(stageTriggers.nth(1)).toHaveAttribute('aria-expanded', 'false');
    await expect(stageTriggers.nth(2)).toHaveAttribute('aria-expanded', 'true');
    await expect(stageTriggers.nth(3)).toHaveAttribute('aria-expanded', 'false');

    const continueCurrentUnit = page.getByRole('link', {
      name: /Continue Unit 13/i,
    });
    await expect(continueCurrentUnit).toBeVisible();
    await expect(continueCurrentUnit).toHaveAttribute('href', '/units/u4');

    // P1–P5 declutter assertions on /learning-path
    await expect(page.locator('.ielts-pathway-launch-card')).toHaveCount(0);
    await expect(page.locator('.accordion-utility-bar')).toHaveCount(0);
    await expect(page.locator('.checkpoint-banner')).toHaveCount(0);
    await expect(page.locator('.stage-checkpoint-chip')).toHaveCount(2);
    await expect(page.locator('.stage-go-active-btn')).toHaveCount(0);

    await page.getByRole('button', { name: 'Expand All' }).click();
    await expect(
      page.getByRole('button', { name: 'Collapse All' })
    ).toBeVisible();

    const activeNode = page.locator(
      '#stage-units-Intermediate .roadmap-node.active'
    );
    await expect(activeNode).toHaveCount(1);
    await expect(activeNode.locator('.quest-lesson-segment')).toHaveCount(7);
    await expect(page.getByText('Open Quest')).toHaveCount(0);
    await expect(
      activeNode.getByRole('link', { name: 'Continue Unit →' })
    ).toHaveAttribute('href', '/units/u4');

    // Foundation (u1), Developing (u2), AND Advanced units are all open-access (zero locked units)
    await expect(
      page.locator('.roadmap-node:not(.locked) a[href="/units/u1"]')
    ).toBeVisible();
    await expect(
      page.locator('.roadmap-node:not(.locked) a[href="/units/u2"]')
    ).toBeVisible();

    const lockedNodes = page.locator('.roadmap-node.locked');
    await expect(lockedNodes).toHaveCount(0);
    await expect(
      page.locator('#stage-units-Advanced .roadmap-node:not(.locked)').first()
    ).toBeVisible();

    // P6: Syllabus (?view=structured) defaults to 1 expanded unit drawer & switching back to Map cleans ?view=structured
    await page.getByRole('button', { name: /^Syllabus$/i }).click();
    await expect(page).toHaveURL(/view=structured/);
    await expect(page.locator('.structured-unit-grid')).toHaveCount(1);
    await page.getByRole('button', { name: /^Map$/i }).click();
    await expect(page).not.toHaveURL(/view=structured/);

    // 5. Returning to /dashboard hides the placement invite banner (persisted dev_preview state) & Guided Lesson Spine sits directly < 390px
    await page.goto('/dashboard');
    await expect(
      page.getByRole('link', { name: /Take 3-Min Spoken Check \(\+30 XP\)/ })
    ).toBeHidden();
    const placedSpine = page.locator('section.today-lesson-spine-card');
    await expect(placedSpine).toBeVisible();
    const placedSpineBox = await placedSpine.boundingBox();
    expect(placedSpineBox).not.toBeNull();
    expect(placedSpineBox!.y).toBeLessThan(390);
  });

  test('8. Zero-progress contextual onboarding, non-blocking spotlight tour, sub-beat progressive disclosure & session-reset guarantee', async ({
    page,
  }) => {
    await stubTts(page);

    // 1. Open Today's Studio in deterministic zero-progress preview (?onboarding=1)
    await page.goto('/dashboard?onboarding=1');

    await expect(page.locator('.first-steps-quest-card')).toHaveCount(0);
    const tourDock = page.getByRole('region', {
      name: 'Interactive page guide',
    });

    await expect(tourDock).toBeVisible();
    await expect(tourDock).toContainText('Step 1 of 4');
    await expect(page.locator('.tour-leader-arrow-svg')).toBeVisible();
    await expect(page.locator('.tour-target-pointer-tag')).toBeVisible();

    // 1b. Mouse-movable onboarding guide proof: drag dock via header, keep SVG arrow live, then reset cleanly
    const beforeBox = await tourDock.boundingBox();
    const headBox = await tourDock
      .locator('.contextual-tour-head')
      .boundingBox();
    expect(beforeBox).not.toBeNull();
    expect(headBox).not.toBeNull();

    const dragStartX = headBox!.x + Math.min(80, headBox!.width / 3);
    const dragStartY = headBox!.y + Math.min(20, headBox!.height / 2);
    const dragDeltaX = beforeBox!.x > 500 ? -220 : 220;
    const dragDeltaY = beforeBox!.y > 260 ? -60 : 60;

    await page.mouse.move(dragStartX, dragStartY);
    await page.mouse.down();
    await page.mouse.move(dragStartX + dragDeltaX, dragStartY + dragDeltaY, {
      steps: 10,
    });
    await page.mouse.up();

    const afterBox = await tourDock.boundingBox();
    expect(afterBox).not.toBeNull();
    expect(Math.abs(afterBox!.x - beforeBox!.x)).toBeGreaterThan(100);
    await expect(page.locator('.tour-leader-arrow-svg')).toBeVisible();

    const resetPosBtn = tourDock.getByRole('button', {
      name: 'Reset guide position',
    });
    await expect(resetPosBtn).toBeVisible();
    await resetPosBtn.click();
    await expect(resetPosBtn).toBeHidden();
    await expect
      .poll(async () => {
        const box = await tourDock.boundingBox();
        return box ? Math.abs(box.x - beforeBox!.x) : 9999;
      })
      .toBeLessThanOrEqual(25);

    // 2. Non-blocking Learn-by-Doing proof: interact directly with unit selector while tour + SVG arrow are open
    const lessonSpine = page.locator('.today-lesson-spine-card');
    await page.getByLabel('Select study unit').selectOption('u9');
    await expect(lessonSpine).toContainText(/Unit 2:/);
    await expect(tourDock).toBeVisible();

    // 3. Step through all 4 focused steps (verifying Inside-Unit Guided Lesson Spine step) and finish
    await tourDock.getByRole('button', { name: 'Next Step →' }).click();
    await expect(tourDock).toContainText('Step 2 of 4');
    await tourDock.getByRole('button', { name: 'Next Step →' }).click();
    await expect(tourDock).toContainText('Step 3 of 4');
    await expect(tourDock).toContainText(
      'Inside Your Unit: The Guided Lesson Spine'
    );
    await tourDock.getByRole('button', { name: 'Next Step →' }).click();
    await expect(tourDock).toContainText('Step 4 of 4');
    await tourDock.getByRole('button', { name: 'Finish Guide ✓' }).click();
    await expect(tourDock).toBeHidden();

    // 4. Topbar Guide launcher replays the 4-step page tour cleanly from Step 1 of 4
    await page.getByRole('button', { name: 'Open page guide' }).click();
    await expect(tourDock).toBeVisible();
    await expect(tourDock).toContainText('Step 1 of 4');

    // 5. Dismiss tour, then verify sign-out session reset brings the spotlight tour back automatically
    await tourDock.getByRole('button', { name: 'Skip Guide' }).click();
    await expect(tourDock).toBeHidden();

    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('mualim:signout'));
    });
    await page.goto('/dashboard?onboarding=1');
    await expect(tourDock).toBeVisible();
    await expect(tourDock).toContainText('Step 1 of 4');

    // 6. Unit Classroom 6-Step Inside-Unit Guide (/units/u1?onboarding=1)
    await page.goto('/units/u1?onboarding=1');
    await expect(tourDock).toBeVisible();
    await expect(tourDock).toContainText('Unit Classroom · Step 1 of 6');

    // 7. Deep Lesson Sub-Beat Progressive Disclosure & Dynamic Step 1..5 + Writing Spotlight Tours (/lessons/u5-l1?onboarding=1)
    await page.goto('/lessons/u5-l1?onboarding=1');
    const lessonGuide = page.getByRole('region', {
      name: 'Lesson step progressive guide',
    });
    await expect(lessonGuide).toBeVisible();
    await expect(lessonGuide).toContainText('15-Sec Voice Warm-Up');
    await expect(tourDock).toBeVisible();
    await expect(tourDock).toContainText('Step 1 · Goal & Warm-Up · Step 1 of 5');
    await expect(page.locator('.tour-leader-arrow-svg')).toBeVisible();

    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(lessonGuide).toContainText('Step 2');
    await expect(lessonGuide).toContainText('100% of Tasks Across All 4 Tabs');
    await expect(tourDock).toContainText(
      'Step 2 · Concept & Examples · Step 1 of 5'
    );

    await page.getByRole('tab', { name: /Guided Speaking/ }).click();
    await expect(lessonGuide).toContainText('3-Step Frame');
    await expect(tourDock).toContainText(
      'Step 3 · Guided Speaking · Step 1 of 5'
    );

    await page.getByRole('tab', { name: /Grammar & Writing/ }).click();
    await expect(lessonGuide).toContainText('Step 4');
    await expect(lessonGuide).toContainText('Full Sheet');
    await expect(
      page.getByRole('button', { name: 'Full Sheet' })
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(tourDock).toContainText(
      'Step 4 · Grammar Practice · Step 1 of 5'
    );

    await page.getByRole('tab', { name: /^Writing/ }).click();
    await expect(lessonGuide).toContainText('Word Gauge');
    await expect(tourDock).toContainText(
      'Step 4 · Guided Writing · Step 1 of 4'
    );

    await page.getByRole('tab', { name: /Summary & Speaking/ }).click();
    await expect(lessonGuide).toContainText('Step 5');
    await expect(tourDock).toContainText(
      'Step 5 · Summary & Speaking · Step 1 of 4'
    );

    // 8. Speaking Studio Progressive Disclosure + Dedicated 5-Step 2-Up Partner Lab Tour (/speaking-studio?onboarding=1)
    await page.goto('/speaking-studio?onboarding=1');
    const studioGuide = page.getByRole('region', {
      name: 'Speaking studio progressive guide',
    });
    await expect(studioGuide).toBeVisible();
    await expect(studioGuide).toContainText('Before Your First Turn');
    await expect(
      page.locator('[data-tour="studio-mode-switch"]')
    ).toHaveCount(0);

    // Navigate to standalone 2-Up Classmate Partner via Topbar "Speaking" dropdown
    await page.getByRole('button', { name: /^Speaking$/i }).click();
    await page
      .getByRole('menu', { name: 'Speaking' })
      .getByRole('menuitem', { name: /2-Up Classmate Partner/i })
      .click();
    await expect(page).toHaveURL(/\/speaking-studio\?mode=partner/);
    await expect(
      page.locator('[data-tour="partner-arena-header"]')
    ).toBeVisible();
    await expect(
      page.locator('.partner-arena-banner .urdu-text')
    ).toHaveCount(0);
    await expect(
      page.getByText('No Permanent Friends List Required')
    ).toHaveCount(0);

    // Open forced onboarding preview on standalone 2-Up Classmate Partner route
    await page.goto('/speaking-studio?mode=partner&onboarding=1');
    await expect(studioGuide).toContainText(
      '2-Up Classmate Partner Online Co-Op Guide'
    );

    // Active contextual tour causes Topbar Guide button to blink (.is-active) and toggle closed on 1 click
    const guidePill = page.locator('.guide-hud-pill');
    await expect(tourDock).toBeVisible();
    await expect(guidePill).toHaveClass(/is-active/);
    await page.getByRole('button', { name: 'Close active page guide' }).click();
    await expect(tourDock).toBeHidden();
    await expect(guidePill).not.toHaveClass(/is-active/);

    await page.getByRole('button', { name: 'Open page guide' }).click();
    await expect(tourDock).toBeVisible();
    await expect(guidePill).toHaveClass(/is-active/);
    await expect(tourDock).toContainText('2-Up Partner Lab · Step 1 of 5');
    await tourDock.getByRole('button', { name: 'Next Step →' }).click();
    await expect(tourDock).toContainText('Step 2 of 5');
    await expect(tourDock).toContainText(
      'Pair Two Accounts with a Temporary Key'
    );
    await tourDock.getByRole('button', { name: 'Next Step →' }).click();
    await expect(tourDock).toContainText('Step 3 of 5');
    await expect(tourDock).toContainText('4-Round Speaking Baton');
  });

  test('9. Vocabulary whole-sentence repetition gate, diagnostic popup coaching & in-modal mastery (/practice/vocabulary)', async ({
    page,
  }) => {
    await stubTts(page);

    let uploadCount = 0;
    await page.route('**/api/speaking/transcribe', async (route) => {
      const request = route.request();
      expect(request.method()).toBe('POST');
      expect(request.headers()['content-type'] ?? '').toContain(
        'multipart/form-data'
      );
      uploadCount += 1;

      if (uploadCount === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            transcript: 'in my view',
            verifiedDurationSec: 2,
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transcript:
            'In my view, sharing verified facts keeps every class chat calm and helpful.',
          verifiedDurationSec: 6,
        }),
      });
    });

    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto('/practice/vocabulary?unit=u2&q=in%20my%20view');
    const practiceSubnav = page.locator('.practice-subnav');
    await expect(practiceSubnav).toBeVisible();
    await expect(practiceSubnav.getByRole('link')).toHaveCount(4);
    await expect(
      practiceSubnav.getByRole('link', { name: /Today['’]s Studio/i })
    ).toHaveCount(0);
    await practiceSubnav
      .getByRole('link', { name: /Sound & Stress Gym/i })
      .click();
    await expect(page).toHaveURL(/view=workout/);
    await practiceSubnav
      .getByRole('link', { name: /Vocabulary Flashcards/i })
      .click();

    const allCardsGridBtn = page.getByRole('button', {
      name: 'All Cards Grid',
    });
    const flashcardDeckBtn = page.getByRole('button', {
      name: 'Flashcard Deck',
    });
    await expect(allCardsGridBtn).toHaveAttribute('aria-pressed', 'true');
    await flashcardDeckBtn.click();
    await expect(flashcardDeckBtn).toHaveAttribute('aria-pressed', 'true');

    await expect(
      page.getByRole('heading', { name: 'in my view', exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Warm Up Word' })
    ).toBeVisible();

    const xpPill = page.locator('.xp-pill-top');
    const initialXp = parseXpCount(await xpPill.textContent());

    // Upload #1: Headword-only partial transcript must NOT verify or award XP; opens diagnostic popup modal
    await page
      .getByRole('button', { name: 'Repeat Whole Sentence (+5 XP)' })
      .click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Stop & Check' }).click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(
      modal.getByRole('heading', {
        name: 'Pronunciation Check · Whole-Sentence Check · in my view',
      })
    ).toBeVisible();
    await expect(
      modal.getByText(
        'Almost there — repeat the whole sentence from start to finish'
      )
    ).toBeVisible();
    await expect(
      modal.getByRole('region', { name: 'Word-by-word pronunciation check' })
    ).toBeVisible();
    expect(parseXpCount(await xpPill.textContent())).toBe(initialXp);

    // Upload #2: Full context sentence retry inside modal passes, awards +5 XP, and marks Spoken Verified
    await modal.getByRole('button', { name: 'Record Again' }).click();
    await page.waitForTimeout(300);
    await modal.getByRole('button', { name: 'Stop & Check' }).click();

    await expect(
      modal.getByText('Full sentence verified — great rhythm and clarity!')
    ).toBeVisible();
    await expect
      .poll(async () => parseXpCount(await xpPill.textContent()))
      .toBe(initialXp + 5);
    expect(uploadCount).toBe(2);

    await modal.getByRole('button', { name: 'Done — Continue' }).click();
    await expect(modal).toBeHidden();
    await expect(page.getByText('Spoken Verified')).toBeVisible();

    // Above-the-fold desktop compaction checks across Vocabulary, Skill Gym & Listening Quests
    await page.setViewportSize({ width: 1280, height: 800 });
    const vocabStage = page.locator('[data-tour="vocab-stage"]');
    await expect(vocabStage).toBeVisible();
    const vocabStageBox = await vocabStage.boundingBox();
    expect(vocabStageBox).not.toBeNull();
    expect(vocabStageBox!.y).toBeLessThan(360);

    await page.goto('/practice/writing-grammar?unit=u2');
    const gymGrammarPanel = page.locator('#gym-panel-grammar');
    await expect(gymGrammarPanel).toBeVisible();
    await expect(
      page.locator('.skill-gym-hero').getByRole('link', { name: /Unit Vocab Deck/i })
    ).toHaveCount(0);
    const gymGrammarBox = await gymGrammarPanel.boundingBox();
    expect(gymGrammarBox).not.toBeNull();
    expect(gymGrammarBox!.y).toBeLessThan(340);

    await page.goto('/practice/listening?unit=u2');
    const listeningAudioStage = page.locator(
      '[data-tour="listening-audio-stage"]'
    );
    await expect(listeningAudioStage).toBeVisible();
    await expect(
      page.getByText(/My lab PC has no speakers/i)
    ).toHaveCount(0);
    const listeningAudioBox = await listeningAudioStage.boundingBox();
    expect(listeningAudioBox).not.toBeNull();
    expect(listeningAudioBox!.y).toBeLessThan(340);
  });
});
