import { test, expect } from '@playwright/test';

test.describe('RacePlans E2E Core Journeys', () => {

  test('1. Initial Setup Flow', async ({ page }) => {
    // Load home page
    await page.goto('/');

    // Check onboarding screen shows (thesis heading in the landing hero)
    await expect(page.getByTestId('landing-thesis')).toBeVisible();

    // Select "Faster Road Racing: 5K Schedule 1" plan (short title shown, full name in aria-label)
    const planButton = page.getByTestId('plan-card-frr_5k_01');
    await expect(planButton).toBeVisible();
    await planButton.click();

    // Click Generate Schedule
    const generateBtn = page.locator('button:has-text("Build my schedule")');
    await expect(generateBtn).toBeVisible();
    await generateBtn.click();

    // Verify schedule is rendered with correct plan name
    await expect(page.getByTestId('today-plan-name')).toContainText('5K Schedule 1');
    await expect(page.locator('text=Training paces')).toBeVisible();
  });

  test('2. Rescheduling Flow (Drag & Drop)', async ({ page }) => {
    page.on('console', msg => console.log('BROWSER LOG:', msg.type(), msg.text()));
    await page.goto('/');

    // Generate schedule
    await page.getByTestId('plan-card-frr_5k_01').click();
    await page.locator('button:has-text("Build my schedule")').click();

    // Wait for the slide-in animation (duration-500) to finish completely
    await page.waitForTimeout(600);

    // Locate two day cards to swap (e.g., Day 1 and Day 2 of Week 0)
    const card1 = page.locator('[id="week-0-day-1"]');
    const card2 = page.locator('[id="week-0-day-2"]');
    
    await expect(card1).toBeVisible();
    await expect(card2).toBeVisible();

    // Get the workout titles before drag and drop.
    // Titles render as the text-sm truncate span inside the row's expand button
    // (a heading inside a <button> is invalid HTML, so it is no longer an <h4>).
    const titleOf = (card: ReturnType<typeof page.locator>) => card.locator('span.text-sm.truncate').first().textContent();
    const title1Before = await titleOf(card1);
    const title2Before = await titleOf(card2);

    // Scroll the week card/day cards into view to make sure they are in the viewport
    await card1.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);

    // Get viewport-relative coordinates of the day cards
    const rect1 = await card1.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
    const rect2 = await card2.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });

    console.log('Card 1 Viewport Rect:', rect1);
    console.log('Card 2 Viewport Rect:', rect2);

    if (rect1 && rect2) {
      // Drag starts from the grip handle (the row's only drag activator —
      // the rest of the row is the expand button), so press there, not mid-card.
      const grip = card1.getByRole('button', { name: /drag to reschedule/i });
      const gripBox = await grip.boundingBox();
      if (!gripBox) throw new Error('Drag grip not found on first card');
      const startX = gripBox.x + gripBox.width / 2;
      const startY = gripBox.y + gripBox.height / 2;

      await page.mouse.move(startX, startY);
      await page.mouse.down();

      // Move horizontally right past the 10px activation constraint threshold
      await page.mouse.move(startX + 25, startY, { steps: 5 });
      await page.waitForTimeout(200);

      // Get updated viewport coordinates of card 2 in case the drag-start shifted the layout
      const rect2Updated = await card2.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      });

      // Move horizontally to target card center
      await page.mouse.move(rect2Updated.x + rect2Updated.width / 2, rect2Updated.y + rect2Updated.height / 2, { steps: 10 });
      await page.waitForTimeout(200);
      
      await page.mouse.up();
      await page.waitForTimeout(150);
    }

    // Verify titles have swapped
    const title1After = await titleOf(card1);
    const title2After = await titleOf(card2);
    console.log('After Swap - Card 1 Title:', title1After);
    console.log('After Swap - Card 2 Title:', title2After);

    expect(title1After).toBe(title2Before);
    expect(title2After).toBe(title1Before);
  });

  test('3. Settings Toggle (Units mi/km)', async ({ page }) => {
    await page.goto('/');

    // Generate schedule
    await page.getByTestId('plan-card-frr_5k_01').click();
    await page.locator('button:has-text("Build my schedule")').click();

    // Check initial unit display in a day card (usually km by default in store)
    const card = page.locator('[id="week-0-day-1"]');
    await expect(card).toBeVisible();
    
    // Toggle units on the header
    const unitsBtn = page.locator('button[title="Toggle Units"]');
    await expect(unitsBtn).toBeVisible();
    const initialUnit = await unitsBtn.textContent();
    
    await unitsBtn.click();
    
    const toggledUnit = await unitsBtn.textContent();
    expect(toggledUnit).not.toBe(initialUnit);

    // Verify that the distance badge in the day card updated
    // (the distance value is the only font-data, text-sm, font-bold element in the row)
    const distText = await card.locator('.font-data.text-sm.font-bold').textContent();
    expect(distText).toContain(toggledUnit?.trim());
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
    const bandText = raceDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    // Navigate with predefined URL parameters
    await page.goto(`/?plan=frr_5k_01&date=${isoDate}&dist=5K&time=0%3A18%3A45&units=mi`);

    // The app should automatically bypass setup screen and render schedule
    await expect(page.getByTestId('today-plan-name')).toContainText('5K Schedule 1');

    // Verify target race date matches (chip shows "Oct 11, 2026", band shows "Sun, Oct 11")
    await expect(page.getByText(chipText)).toBeVisible();
    await expect(page.getByText(bandText)).toBeVisible();

    // Verify units match 'mi'
    const unitsBtn = page.locator('button[title="Toggle Units"]');
    await expect(unitsBtn).toHaveText('mi');
  });

});
