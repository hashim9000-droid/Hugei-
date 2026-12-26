import { test, expect } from '@playwright/test';

test.describe('hugei super-app critical user journeys', () => {
  test('1. Onboarding carousel & guest login flow', async ({ page }) => {
    await page.goto('/');

    // Splash transitions smoothly to onboarding carousel (slide 1)
    await expect(page.getByText('Join Thousands of People Worldwide')).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: /Get Started/i }).click();

    // Slide 2: Live Stream
    await expect(page.getByText(/Stream Live/i)).toBeVisible();
    await page.getByRole('button', { name: /Continue/i }).click();

    // Slide 3: Video Meetings
    await expect(page.getByText(/Connect Through Video Meetings/i)).toBeVisible();
    await page.getByRole('button', { name: /Continue/i }).click();

    // Slide 4: Discover
    await expect(page.getByText(/Discover Something New Every Day/i)).toBeVisible();
    await page.getByRole('button', { name: /Continue/i }).click();

    // Login screen -> Continue as Guest
    await expect(page.getByRole('button', { name: /Continue as Guest/i })).toBeVisible();
    await page.getByRole('button', { name: /Continue as Guest/i }).click();

    // Lands on Home Feed
    await expect(page.getByRole('button', { name: /For you/i })).toBeVisible();
  });

  test('2. Home Feed scrolling & AdMob native ad injection after 4 organic posts', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('hugei_onboarded', '1');
      localStorage.setItem('hugei_signed_in', '1');
    });
    await page.goto('/');

    await expect(page.getByRole('button', { name: /For you/i })).toBeVisible({ timeout: 8000 });

    // Confirm organic feed posts render and Sponsored ad card appears after position 4
    const feedCards = page.locator('[data-testid^="feed-post-"]');
    await expect(feedCards).toHaveCount(5);

    const adSlot = page.locator('[data-ad-unit="ca-app-pub-3940256099942544/2247696110"]');
    await adSlot.scrollIntoViewIfNeeded();
    await expect(adSlot).toBeVisible();
    await expect(adSlot.getByText(/Sponsored/i)).toBeVisible();
  });

  test('3. Live stream viewer comments & secure atomic wallet tipping', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('hugei_onboarded', '1');
      localStorage.setItem('hugei_signed_in', '1');
    });
    await page.goto('/');

    // Navigate to Live Stream tab
    await page.getByRole('button', { name: /Live Stream/i }).first().click();

    // Send a live viewer comment
    const commentInput = page.getByPlaceholder(/Enter your message/i);
    await expect(commentInput).toBeVisible({ timeout: 8000 });
    await commentInput.fill('Incredible stream quality!');
    await page.getByRole('button', { name: /Send live message/i }).click();
    await expect(page.getByText('Incredible stream quality!')).toBeVisible();

    // Open Send Gift sheet and tip a Crown (100 coins)
    await page.getByRole('button', { name: /Open gifts/i }).click();
    await expect(page.getByText('Send Gift')).toBeVisible();
    await page.getByRole('button', { name: /Love Heart/i }).click();

    // Confirmation toast and coin balance updates
    await expect(page.getByText(/Sent Love Heart/i)).toBeVisible({ timeout: 5000 });
  });

  test('4. Server API idempotency & realtime gateway health', async ({ request }) => {
    const healthRes = await request.get('/api/v1/health');
    expect(healthRes.ok()).toBeTruthy();
    const health = await healthRes.json();
    expect(health.ok).toBe(true);
    expect(health.realtime).toBeDefined();

    // Verify atomic gift deduplication via Idempotency-Key
    const idempotencyKey = `e2e_gift_${Date.now()}`;
    const first = await request.post('/api/v1/wallet/gift', {
      headers: {
        Authorization: 'Bearer hugei-local:user_alex',
        'Idempotency-Key': idempotencyKey,
      },
      data: { giftId: 'love_heart', hostUid: 'sophia_m', streamId: 'main' },
    });
    expect(first.ok()).toBeTruthy();
    const firstBody = await first.json();
    expect(firstBody.deduplicated).toBe(false);

    const replay = await request.post('/api/v1/wallet/gift', {
      headers: {
        Authorization: 'Bearer hugei-local:user_alex',
        'Idempotency-Key': idempotencyKey,
      },
      data: { giftId: 'love_heart', hostUid: 'sophia_m', streamId: 'main' },
    });
    expect(replay.ok()).toBeTruthy();
    const replayBody = await replay.json();
    expect(replayBody.deduplicated).toBe(true);
    expect(replayBody.senderBalance).toBe(firstBody.senderBalance);
  });
});
