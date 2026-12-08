import { test, expect, type Page } from '@playwright/test';

/**
 * Build a schedule through the real landing flow: pick a plan, enter a
 * recent result (Build stays disabled until the time parses), then build.
 * Waits are assertion-driven (expect / expect.poll) — never fixed sleeps —
 * and locators use role/testid hooks, not styling classes, so a restyle
 * cannot break the suite.
 */
async function buildSchedule(page: Page, planId = 'frr_5k_01') {
  await page.goto('/');
  await expect(page.getByTestId('landing-thesis')).toBeVisible();
  await page.getByTestId(`plan-card-${planId}`).click();
  await page.getByLabel('Finish time').fill('22:00');
  await page.getByRole('button', { name: /build my schedule/i }).click();
  await expect(page.getByTestId('today-plan-name')).toBeVisible();
}

test.describe('RacePlans E2E Core Journeys', () => {

  test('1. Initial Setup Flow', async ({ page }) => {
    await buildSchedule(page);

    // Verify schedule is rendered with correct plan name
    await expect(page.getByTestId('today-plan-name')).toContainText('5K Schedule 1');
    await expect(page.getByText('Training paces')).toBeVisible();
  });

  test('2. Rescheduling Flow (Drag & Drop)', async ({ page }) => {
    await buildSchedule(page);

    // Day rows carry stable DOM ids (week-{w}-day-{d}) — the drag ids
    // dnd-kit and the "jump to week" anchor already depend on them.
    const card1 = page.locator('#week-0-day-1');
    const card2 = page.locator('#week-0-day-2');
    const titleOf = (card: typeof card1) => card.getByTestId('workout-title');
    await expect(card1).toBeVisible();
    await expect(card2).toBeVisible();

    const title1Before = await titleOf(card1).textContent();
    const title2Before = await titleOf(card2).textContent();
    expect(title1Before).not.toBe(title2Before);

    // Scroll first, THEN measure: bounding boxes are viewport-relative, so
    // coordinates taken before the scroll are stale after it.
    await card1.scrollIntoViewIfNeeded();

    // Drag starts from the grip handle (the row's only drag activator),
    // so press there, not mid-card.
    const grip = card1.getByRole('button', { name: /drag to reschedule/i });
    const gripBox = await grip.boundingBox();
    if (!gripBox) throw new Error('Drag grip not found on first card');
    const startX = gripBox.x + gripBox.width / 2;
    const startY = gripBox.y + gripBox.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    // Move past the 10px activation constraint, then to the target center
    // (re-measured after drag-start layout shifts).
    await page.mouse.move(startX + 25, startY, { steps: 5 });
    const targetBox = await card2.boundingBox();
    if (!targetBox) throw new Error('Second card not found after drag start');
    await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 10 });
    await page.mouse.up();

    // Titles swap — poll instead of sleeping a fixed duration.
    await expect.poll(() => titleOf(card1).textContent(), { timeout: 10_000 }).toBe(title2Before);
    await expect.poll(() => titleOf(card2).textContent(), { timeout: 10_000 }).toBe(title1Before);
  });

  test('3. Settings Toggle (Units mi/km)', async ({ page }) => {
    await buildSchedule(page);

    const card = page.locator('#week-0-day-1');
    await expect(card).toBeVisible();

    const unitsBtn = page.getByRole('button', { name: 'Toggle units of measurement' });
    await expect(unitsBtn).toBeVisible();
    const initialUnit = (await unitsBtn.textContent())?.trim();
    const expectedUnit = initialUnit === 'km' ? 'mi' : 'km';

    await unitsBtn.click();

    await expect(unitsBtn).toHaveText(expectedUnit);
    // The distance badge in the day card follows the toggle.
    await expect
      .poll(async () => (await card.getByTestId('workout-distance').textContent()) ?? '', { timeout: 10_000 })
      .toContain(expectedUnit);
  });

  test('4. Deep Linking (URL Sync)', async ({ page }) => {
    // Race date must stay in the future whenever this runs: TodayBand renders
    // nothing once the race has passed, so a hardcoded past date would make
    // today-plan-name disappear. Derive a date ~10 weeks out instead.
    const raceDate = new Date();
    raceDate.setDate(raceDate.getDate() + 7 * 10);
    const pad = (n: number) => String(n).padStart(2, '0');
    const isoDate = `${raceDate.getFullYear()}-${pad(raceDate.getMonth() + 1)}-${pad(raceDate.getDate())}`;
    const chipText = raceDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    // RaceBibHeader renders the long form: "Tuesday, February 16, 2027".
    const bandText = raceDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    // Navigate with predefined URL parameters
    await page.goto(`/?plan=frr_5k_01&date=${isoDate}&dist=5K&time=0%3A18%3A45&units=mi`);

    // The app should automatically bypass setup screen and render schedule
    await expect(page.getByTestId('today-plan-name')).toContainText('5K Schedule 1');

    // Verify target race date matches (chip shows "Oct 11, 2026", band shows "Sun, Oct 11")
    await expect(page.getByText(chipText)).toBeVisible();
    // Scoped to the countdown bib: the print-only running head renders the
    // same date line, which would trip strict-mode otherwise.
    await expect(page.getByLabel('Race countdown').getByText(bandText)).toBeVisible();

    // Verify units match 'mi'
    await expect(page.getByRole('button', { name: 'Toggle units of measurement' })).toHaveText('mi');
  });

});
