import { expect, test, type Page } from '@playwright/test';

async function dismissTourIfVisible(page: Page): Promise<void> {
  const dismissBtn = page.getByRole('button', { name: /Close page guide/i });
  if (await dismissBtn.isVisible({ timeout: 1200 }).catch(() => false)) {
    await dismissBtn.click();
  }
}

async function submitQuietLabTurn(page: Page, text: string): Promise<void> {
  const toggleBtn = page.getByRole('button', { name: /Quiet-Lab Typed Turn/i });
  await expect(toggleBtn).toBeVisible({ timeout: 10_000 });
  await toggleBtn.click();

  const textarea = page.getByLabel('Type your speaking turn for Quiet-Lab mode');
  await expect(textarea).toBeVisible();
  await textarea.fill(text);

  await page.getByRole('button', { name: /^Submit Turn$/i }).click();
}

test.describe('SpeakUp by Mualim — Cross-Account Temporary Pair Key Online Co-Op E2E', () => {
  test('connects two independent browser contexts via temporary Pair Key and completes all 4 alternating rounds (+25 XP)', async ({
    browser,
  }) => {
    const hostContext = await browser.newContext({
      viewport: { width: 1366, height: 900 },
    });
    const guestContext = await browser.newContext({
      viewport: { width: 1366, height: 900 },
    });

    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      await Promise.all([
        hostPage.goto('/speaking-studio?mode=partner'),
        guestPage.goto('/speaking-studio?mode=partner'),
      ]);

      await Promise.all([
        dismissTourIfVisible(hostPage),
        dismissTourIfVisible(guestPage),
      ]);

      // Online-only Pair Key lobby opens directly with no Shared-PC toggle or redundant AI Coach footer button
      await expect(
        hostPage.getByRole('button', { name: /Shared PC/i })
      ).toHaveCount(0);
      await expect(
        hostPage.getByRole('button', { name: /Continue with 1-on-1 AI Coach/i })
      ).toHaveCount(0);

      // Host enters name 'Hamza' and generates a 6-character temporary Pair Key
      await hostPage.getByLabel('Your display name as Host').fill('Hamza');
      await hostPage.getByRole('button', { name: /Generate Pair Key/i }).click();

      const pairCodeEl = hostPage.getByTestId('partner-pair-code-display');
      await expect(pairCodeEl).toBeVisible({ timeout: 8000 });
      const pairCode = ((await pairCodeEl.textContent()) ?? '').trim();
      expect(pairCode).toMatch(/^[2-9A-HJ-KM-NP-Z]{3}-[2-9A-HJ-KM-NP-Z]{3}$/);

      // Guest enters name 'Bilal', types the exact Pair Key, and clicks Pair & Join
      await guestPage.getByLabel('Your display name as Guest').fill('Bilal');
      await guestPage.getByLabel('Enter 6-character Pair Key').fill(pairCode);
      await guestPage.getByRole('button', { name: /Pair & Join/i }).click();

      // Verify both browser windows transition to Connected Online showing Hamza & Bilal
      await expect(guestPage.locator('.partner-live-connected-bar')).toContainText(
        /Connected Online/i,
        { timeout: 8000 }
      );
      await expect(guestPage.locator('.partner-live-connected-bar')).toContainText(
        'Hamza'
      );
      await expect(guestPage.locator('.partner-live-connected-bar')).toContainText(
        'Bilal'
      );

      await expect(hostPage.locator('.partner-live-connected-bar')).toContainText(
        /Connected Online/i,
        { timeout: 10_000 }
      );
      await expect(hostPage.locator('.partner-live-connected-bar')).toContainText(
        'Hamza'
      );
      await expect(hostPage.locator('.partner-live-connected-bar')).toContainText(
        'Bilal'
      );

      // Verify Round 1 gating: Host owns Seat A; Guest sees Waiting indicator; Starter Idea clutter is removed
      await expect(hostPage.getByText('Starter Idea')).toHaveCount(0);
      await expect(
        hostPage.getByRole('button', { name: /Practice Starter/i })
      ).toHaveCount(0);
      await expect(
        guestPage.locator('.partner-online-waiting-turn')
      ).toContainText(/Waiting for Hamza to submit Round 1/i);

      // Round 1 (Host - Seat A)
      const r1Text =
        'In my view, practicing spoken English every day helps students speak clearly with confidence.';
      await submitQuietLabTurn(hostPage, r1Text);

      // Guest receives Round 1 live and submits Round 2 (Seat B)
      await expect(
        guestPage.locator('.partner-dialogue-timeline')
      ).toContainText(r1Text, { timeout: 10_000 });
      const r2Text =
        'I agree with your point about confidence. Why do you think short daily practice works better than long sessions?';
      await submitQuietLabTurn(guestPage, r2Text);

      // Host receives Round 2 live and submits Round 3 (Seat A)
      await expect(
        hostPage.locator('.partner-dialogue-timeline')
      ).toContainText(r2Text, { timeout: 10_000 });
      const r3Text =
        'For example, last week at our school we practiced for five minutes each morning and everyone spoke smoothly.';
      await submitQuietLabTurn(hostPage, r3Text);

      // Guest receives Round 3 live and submits Round 4 (Seat B)
      await expect(
        guestPage.locator('.partner-dialogue-timeline')
      ).toContainText(r3Text, { timeout: 10_000 });
      const r4Text =
        'Together we both agree that short daily speaking rounds with a classmate build lasting fluency.';
      await submitQuietLabTurn(guestPage, r4Text);

      // Verify both browser windows display the 4/4 Co-Op Trophy scorecard & +25 Fluency XP badge
      await expect(guestPage.locator('.partner-trophy-banner')).toContainText(
        /4\/4 Co-Op Trophy/i,
        { timeout: 10_000 }
      );
      await expect(guestPage.locator('.partner-trophy-banner')).toContainText(
        /\+25 Fluency XP/i
      );

      await expect(hostPage.locator('.partner-trophy-banner')).toContainText(
        /4\/4 Co-Op Trophy/i,
        { timeout: 10_000 }
      );
      await expect(hostPage.locator('.partner-trophy-banner')).toContainText(
        /\+25 Fluency XP/i
      );
    } finally {
      await hostContext.close();
      await guestContext.close();
    }
  });
});
