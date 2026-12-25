import { expect, test, type Page } from '@playwright/test';

/**
 * Valid 60-byte silent PCM WAV buffer so intercepted `/api/speech/tts` calls
 * resolve instantaneously in Chromium without touching external TTS APIs.
 */
function createSilentWavBuffer(): Buffer {
  const dataSize = 16;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8, 'ascii');
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24);
  buffer.writeUInt32LE(16000, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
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

async function dismissTourIfVisible(page: Page): Promise<void> {
  const dismissBtn = page.getByRole('button', { name: /Close page guide/i });
  if (await dismissBtn.isVisible({ timeout: 1200 }).catch(() => false)) {
    await dismissBtn.click();
  }
}

test.describe('SpeakUp by Mualim — IELTS Preparation Module (M1–M8) E2E Journeys', () => {
  test('1. Unlocked /ielts Hub, Track Switcher & Interactive M7 Theme Dossier Reader Modal', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await stubTts(page);
    await page.goto('/ielts');
    await dismissTourIfVisible(page);

    // Advisory Readiness Banner & 100% open access with 40 live lessons
    await expect(
      page.locator('[data-tour="ielts-advisory-banner"]')
    ).toBeVisible();
    await expect(
      page.getByText(/100% Open Access — Nothing Is Locked/i)
    ).toBeVisible();
    await expect(page.getByText(/40 live 5-stage lessons/i)).toBeVisible();

    // I1–I2 declutter & above-the-fold Module 1 geometry check
    await expect(page.locator('.ielts-advisory-banner')).toHaveCount(0);
    await expect(page.locator('.ielts-hero-urdu')).toHaveCount(0);
    await expect(page.locator('.accordion-utility-bar')).toHaveCount(0);
    const m1Box = await page.locator('#ielts-mod-m1').boundingBox();
    expect(m1Box).not.toBeNull();
    expect(m1Box!.y).toBeLessThan(430);

    // Smart default expansion: M1 auto-expands on arrival while M2–M7 start collapsed
    const moduleTriggers = page.locator('.ielts-module-accordion-trigger');
    await expect(moduleTriggers).toHaveCount(8);
    await expect(moduleTriggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    for (let i = 1; i <= 6; i += 1) {
      await expect(moduleTriggers.nth(i)).toHaveAttribute(
        'aria-expanded',
        'false'
      );
    }

    // Use the 4-pill Quick-Jump bar to expand M8 Grand Capstone Arena and verify Tier 1 Spaced Vault hero stays horizontal (<= 190px)
    const quickJumpBar = page.locator('.ielts-quick-jump-bar');
    await expect(quickJumpBar).toBeVisible();
    await quickJumpBar
      .getByRole('button', { name: /M8 Spaced Recall/i })
      .click();
    const m8Trigger = page.locator(
      '.ielts-module-theme-m8-capstone .ielts-module-accordion-trigger'
    );
    await expect(m8Trigger).toHaveAttribute('aria-expanded', 'true');

    // Desktop 1440x900 geometry check: M8 Tier 1 Spaced Vault hero must stay horizontal (<= 190px)
    const vaultHero = page.locator('.ielts-m8-vault-hero');
    await expect(vaultHero).toBeVisible();
    const vaultHeroBox = await vaultHero.boundingBox();
    expect(vaultHeroBox).not.toBeNull();
    expect(vaultHeroBox!.height).toBeLessThanOrEqual(190);

    // Toggle General Training & Academic Track Switcher dropdown & verify live added/dropped visual diff cues
    const trackSelect = page.getByLabel('Select IELTS Track');
    await expect(trackSelect).toBeEnabled();
    await trackSelect.selectOption('general_training');
    await expect(trackSelect).toHaveValue('general_training');
    await expect(page.locator('.ielts-filter-diff-banner')).toBeVisible();
    await expect(page.locator('.ielts-diff-pill.is-added').first()).toBeVisible();
    await expect(page.locator('.ielts-diff-pill.is-dropped').first()).toBeVisible();
    await expect(trackSelect).toBeEnabled();
    await trackSelect.selectOption('academic');
    await expect(trackSelect).toHaveValue('academic');

    // Use the Quick-Jump bar to expand M7 Global Lexis Treasury and open Theme 1 interactive Dossier Reader Modal
    await quickJumpBar
      .getByRole('button', { name: /M7 Lexis Dossiers/i })
      .click();
    const m7Trigger = page.locator(
      '.ielts-module-theme-m7 .ielts-module-accordion-trigger'
    );
    await expect(m7Trigger).toHaveAttribute('aria-expanded', 'true');

    const openDossierLink = page
      .getByRole('link', { name: /Open Dossier/i })
      .first();
    await expect(openDossierLink).toBeVisible();
    await expect(openDossierLink).toHaveAttribute('target', '_blank');

    const quickReaderBtns = page.getByRole('button', {
      name: /Quick Reader/i,
    });
    await expect(quickReaderBtns.first()).toBeVisible();
    await quickReaderBtns.first().click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.ielts-dossier-modal-urdu')).toBeVisible();

    // Switch through Collocations, Thesis Debate Vault, and Speaking Part 3 tabs
    await dialog
      .getByRole('tab', { name: /Thesis Debate Vault/i })
      .click();
    await expect(
      dialog.getByText(/Band 8\.0 Qualified Synthesis/i).first()
    ).toBeVisible();

    await dialog
      .getByRole('tab', { name: /Speaking Part 3 Questions/i })
      .click();
    await expect(
      dialog.getByRole('button', { name: /Listen to Question/i }).first()
    ).toBeVisible();

    // Open 4th tab: Active Synthesis Forge, deploy 2 dossier collocations in a 65+ word concession-refutation draft & verify
    await dialog
      .getByRole('tab', { name: /Active Synthesis Forge/i })
      .click();
    const forgeTextarea = dialog.getByLabel(
      /Concession-refutation synthesis draft/i
    );
    await expect(forgeTextarea).toBeVisible();
    await forgeTextarea.fill(
      'Although rapid industrial investment generates immediate urban employment and modernizes regional infrastructure across developing cities, municipal planners must still prioritize long-term ecological safeguards. While short-term subsidies often appear attractive to budget committees, sustainable civic prosperity depends on pairing clean public transit with transparent accountability so residents gain durable health benefits alongside measurable economic resilience over the coming decade. Such balanced fiscal planning steadily integrates '
    );
    const collocationChips = dialog.locator('button.badge');
    await collocationChips.nth(0).click();
    await collocationChips.nth(1).click();
    await dialog
      .getByRole('button', { name: /Verify Band 8\.0 Synthesis/i })
      .click();
    await expect(
      dialog.getByText(/Band 8\.0 Concession–Refutation Synthesis Verified!/i)
    ).toBeVisible();

    // Close modal cleanly via Escape
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('2. 5-Stage IELTS Lesson Workspace & Closed-Book Stage 5 Recall Lock (/ielts/lessons/ielts-m1-l1)', async ({
    page,
  }) => {
    await stubTts(page);
    await page.goto('/ielts/lessons/ielts-m1-l1');
    await dismissTourIfVisible(page);

    const stepper = page.locator('[data-tour="ielts-five-stage-stepper"]');
    await expect(stepper).toBeVisible();

    // Stage 1 interactive Strategy Micro-Check gates "Mark Overview Understood & Continue →"
    const stage1MicroCheck = page.locator('.ielts-overview-microcheck');
    await expect(stage1MicroCheck).toBeVisible();
    const markOverviewBtn = page.getByRole('button', {
      name: /Mark Overview Understood & Continue/i,
    });
    await expect(markOverviewBtn).toBeDisabled();
    await stage1MicroCheck.locator('[data-strategy-kind="shift"]').click();
    await expect(
      stage1MicroCheck.getByText(/Band 7\.5\+ Strategy Move Locked In/i)
    ).toBeVisible();
    await expect(markOverviewBtn).toBeEnabled();

    // Navigate freely through Stages 1 -> 2 -> 3 -> 4 -> 5 prior to starting Recall
    await stepper.getByRole('tab', { name: /ELI5/i }).click();
    await expect(page.locator('[data-tour="ielts-eli5-card"]')).toBeVisible();

    const coreTabBefore = stepper.getByRole('tab', { name: /Core/i });
    await coreTabBefore.click();
    await expect(
      page.getByText(/Stage 3 of 5 · Core Concept/i)
    ).toBeVisible();
    await expect(coreTabBefore).not.toContainText('✓');
    await expect(
      page.getByRole('button', { name: /Continue to Stage 4: Mastery/i })
    ).toBeDisabled();
    await expect(page.locator('.ielts-contrast-grid')).toBeVisible();
    await expect(
      page.locator('[data-tour="ielts-clause-noticing"]')
    ).toBeVisible();
    await page
      .locator('[data-tour="ielts-clause-noticing"] button[data-clause-slip="true"]')
      .first()
      .click();
    await expect(
      page.locator('.ielts-contrast-grid').getByText(/Band 7\.0 Plateau/i).first()
    ).toBeVisible();
    // Only 1 of 2 Stage 3 tasks done -> Core tab must STILL not show ✓
    await expect(coreTabBefore).not.toContainText('✓');
    await expect(
      page.getByRole('button', { name: /Continue to Stage 4: Mastery/i })
    ).toBeDisabled();

    // Complete Task 2 (Band-8 Micro-Check) -> 2/2 (100%) turns Core tab green ✓
    await page
      .locator('.ielts-microcheck-options button.ielts-choice-card')
      .first()
      .click();
    await expect(page.getByText(/Band 8\.0 Precision Verified!/i)).toBeVisible();
    await expect(coreTabBefore).toContainText('✓');
    await expect(
      page.getByRole('button', { name: /Continue to Stage 4: Mastery/i })
    ).toBeEnabled();

    await stepper.getByRole('tab', { name: /Mastery/i }).click();
    await expect(
      page.locator('[data-tour="ielts-mastery-stage"]')
    ).toBeVisible();

    await stepper.getByRole('tab', { name: /Recall/i }).click();
    await expect(
      page.locator('[data-tour="ielts-recall-stage"]')
    ).toBeVisible();

    // Start Closed-Book Recall Sprint and verify Stages 1–4 stepper tabs lock (disabled)
    await page
      .getByRole('button', { name: /Start Closed-Book Recall Sprint/i })
      .click();

    await expect(
      page.getByText(/Closed-Book Sprint Active:/i)
    ).toBeVisible();

    const overviewTab = stepper.getByRole('tab', { name: /Overview/i });
    const eli5Tab = stepper.getByRole('tab', { name: /ELI5/i });
    const coreTab = stepper.getByRole('tab', { name: /Core/i });
    const masteryTab = stepper.getByRole('tab', { name: /Mastery/i });
    await expect(overviewTab).toBeDisabled();
    await expect(eli5Tab).toBeDisabled();
    await expect(coreTab).toBeDisabled();
    await expect(masteryTab).toBeDisabled();

    // Select an option on each closed-book recall card and submit
    const recallCards = page.locator(
      '[data-tour="ielts-recall-stage"] article.ielts-question-card'
    );
    const cardCount = await recallCards.count();
    expect(cardCount).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < cardCount; i += 1) {
      await recallCards.nth(i).locator('button.ielts-option-btn').first().click();
    }

    await page
      .getByRole('button', { name: /Submit Closed-Book Recall/i })
      .click();

    await expect(page.getByText(/Recall Sprint Score:/i)).toBeVisible();
  });

  test('3. M8 Spaced Recall Vault (1d/3d/7d/14d) & Listening One-Skill Retake Simulator with North-Up Map & Band Report', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await stubTts(page);

    // Part A: Spaced Recall Vault (/ielts/simulations/ielts-m8-s1)
    await page.goto('/ielts/simulations/ielts-m8-s1');
    await dismissTourIfVisible(page);

    const simHeader = page.locator('[data-tour="ielts-sim-header"]');
    await expect(page.locator('.ielts-vault-unified-card')).toBeVisible();
    await expect(simHeader).toBeVisible();
    await expect(page.locator('[data-tour="ielts-sim-papers"]')).toBeVisible();
    await expect(
      page.locator('[data-tour="ielts-sim-workspace"]')
    ).toBeVisible();

    // Verify upsized tactile queue mode tab (>= 40px)
    const modeTabBox = await page
      .locator('.ielts-vault-mode-btn')
      .first()
      .boundingBox();
    expect(modeTabBox).not.toBeNull();
    expect(modeTabBox!.height).toBeGreaterThanOrEqual(40);

    // (a) Global .badge-gold computed style check
    const goldBadgeStyle = await page
      .locator('.badge-gold')
      .first()
      .evaluate((el) => {
        const s = window.getComputedStyle(el);
        return {
          borderTopWidth: s.borderTopWidth,
          backgroundImage: s.backgroundImage,
          backgroundColor: s.backgroundColor,
        };
      });
    expect(goldBadgeStyle.borderTopWidth).not.toBe('0px');
    expect(
      goldBadgeStyle.backgroundImage !== 'none' ||
        goldBadgeStyle.backgroundColor !== 'rgba(0, 0, 0, 0)'
    ).toBe(true);

    // (b) Vault header top stacks full-width title ABOVE bottom clock toolbar (Wave UI-CLICKUP-POLISH z8rctf8myr)
    const vaultTitleBox = await page
      .locator('.ielts-vault-header-top > div:first-child')
      .boundingBox();
    const vaultClockBox = await page
      .locator('.ielts-vault-header-top > .ielts-vault-clock-box')
      .boundingBox();
    const vaultHeaderBox = await simHeader.boundingBox();
    expect(vaultTitleBox).not.toBeNull();
    expect(vaultClockBox).not.toBeNull();
    expect(vaultHeaderBox).not.toBeNull();
    expect(vaultClockBox!.y).toBeGreaterThan(vaultTitleBox!.y);
    expect(vaultHeaderBox!.height).toBeLessThanOrEqual(300);

    // Switch to the 12-Item Cross-Paper Diagnostic Vault to guarantee deterministic cards
    await page
      .getByRole('tab', { name: /12-Item Cross-Paper Diagnostic Vault/i })
      .click();

    // Verify upsized Error-Genome family pills (>= 35px)
    const familyPillBox = await page
      .locator('.ielts-vault-family-pill')
      .first()
      .boundingBox();
    expect(familyPillBox).not.toBeNull();
    expect(familyPillBox!.height).toBeGreaterThanOrEqual(35);

    const firstCard = page.locator('article.ielts-vault-card').first();
    await expect(firstCard).toBeVisible();

    // (c) First recall card starts right below workspace head & is cleanly above the 1440x900 desktop fold
    const workspaceHeadBox = await page
      .locator('.ielts-vault-workspace-head')
      .boundingBox();
    const firstCardBox = await firstCard.boundingBox();
    expect(workspaceHeadBox).not.toBeNull();
    expect(firstCardBox).not.toBeNull();
    expect(
      firstCardBox!.y - workspaceHeadBox!.y - workspaceHeadBox!.height
    ).toBeLessThanOrEqual(28);
    expect(firstCardBox!.y).toBeLessThan(640);
    expect(firstCardBox!.height).toBeLessThanOrEqual(300);

    // Pick the first 3 cards (selecting their options) and submit a batch
    const cards = page.locator('article.ielts-vault-card');
    for (let i = 0; i < 3; i += 1) {
      await cards.nth(i).locator('button.ielts-vault-option-btn').first().click();
    }

    await page
      .getByRole('button', { name: /Submit Closed-Book Batch/i })
      .click();

    await expect(
      page.getByText(/Promoted to Day 3|Reset to Day 1/i).first()
    ).toBeVisible();

    // Part B: Listening One-Skill Retake Simulator (/ielts/simulations/ielts-m8-s4)
    await page.goto('/ielts/simulations/ielts-m8-s4');
    await dismissTourIfVisible(page);

    const mockHeader = page.locator('[data-tour="ielts-sim-header"]');
    await expect(mockHeader).toBeVisible();

    // (d) Mock header main stacks full-width title ABOVE bottom controls toolbar (Wave UI-CLICKUP-POLISH z8rctf8myr)
    const mockTitleBox = await page
      .locator('.ielts-mock-header-main > div:first-child')
      .boundingBox();
    const mockControlsBox = await page
      .locator('.ielts-mock-header-main > .ielts-mock-header-controls')
      .boundingBox();
    const mockHeaderBox = await mockHeader.boundingBox();
    expect(mockTitleBox).not.toBeNull();
    expect(mockControlsBox).not.toBeNull();
    expect(mockHeaderBox).not.toBeNull();
    expect(mockControlsBox!.y).toBeGreaterThan(mockTitleBox!.y);
    expect(mockHeaderBox!.height).toBeLessThanOrEqual(220);

    // Wave B: Verify 40-item Listening Endurance density (10 items/section), 90s/Item badge & Commonwealth Ear Guide
    await expect(
      page.getByRole('tab', { name: /Listening.*\/40/i })
    ).toBeVisible();
    await expect(
      page.getByRole('tab', { name: /Section 1 \(0\/10\)/i })
    ).toBeVisible();
    await expect(
      page.getByText(/40 Items · 90s\/Item Target/i)
    ).toBeVisible();
    await page
      .getByRole('button', { name: /Commonwealth Ear & UK Format Guide/i })
      .click();
    await expect(page.getByText(/MK42 8JP/i)).toBeVisible();

    // Switch to Section 2 and verify North-Up Floor Plan SVG canvas renders
    await page.getByRole('tab', { name: /Section 2/i }).click();
    const mapSvg = page.locator('svg.ielts-listening-map-svg');
    await expect(mapSvg).toBeVisible();
    await expect(
      page.getByText('North-Up Floor Plan', { exact: true })
    ).toBeVisible();

    // Pick a zone letter on Section 2 map labelling question & verify styled border
    const firstZoneBtn = page.locator('button.ielts-listening-zone-btn').first();
    const zoneBorderWidth = await firstZoneBtn.evaluate(
      (el) => window.getComputedStyle(el).borderTopWidth
    );
    expect(zoneBorderWidth).not.toBe('0px');
    await firstZoneBtn.click();

    // Submit Exam & Generate Official Band Report
    await page
      .locator('[data-tour="ielts-sim-scorecard"]')
      .getByRole('button', {
        name: /Submit Exam & Generate Official Band Report/i,
      })
      .click();

    const scorecard = page.locator('[data-tour="ielts-sim-scorecard"]');
    await expect(
      scorecard.getByText(/Official IELTS 9-Band Test Report Form/i)
    ).toBeVisible();
    await expect(scorecard.getByText(/Overall Band 0\.0/i)).toBeVisible();
    await expect(scorecard).not.toContainText(/\+\d+\s*Fluency XP/i);
    await expect(
      scorecard.locator('.ielts-mock-trf-band-plaque')
    ).toHaveClass(/is-low/);
  });
});
