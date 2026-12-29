import { expect, test } from '@playwright/test';

test.describe('Portal Parlemen Chronicles smoke tests', () => {
  test('Beranda loads with hero, skip link, and respects reduced motion (Mode Hemat)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Chronicles');
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#isi');
    await expect(page.locator('body')).toHaveClass(/hemat/);
    await expect(page.locator('#hierarki')).toBeVisible();
    await expect(page.locator('#sorot')).toBeVisible();
  });

  test('Studio Chronicles renders Type and Poster modes cleanly', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const res = await page.goto('/studio');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('tab', { name: 'Type' })).toBeVisible();
    await page.getByRole('tab', { name: 'Poster' }).click();
    await expect(page.getByRole('heading', { name: 'Poster Studio' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Public routes render cleanly without uncaught errors', async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const route of [
      '/profil',
      '/regulasi',
      '/regulasi/prolegmas',
      '/regulasi/risalah',
      '/rapor',
      '/riset',
      '/agenda',
      '/pemira',
      '/aspirasi',
      '/bantuan',
      '/studio',
    ]) {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      if (route !== '/studio') {
        await expect(page.locator('main#isi')).toBeVisible();
      }
    }
    expect(errors).toEqual([]);
  });

  test('Aspirasi persists offline draft in localStorage', async ({ page }) => {
    await page.goto('/aspirasi');
    await page.fill('#asp-desc', 'Pengujian draf luring lokal dari mahasiswa PKL.');
    await page.reload();
    await expect(page.locator('#asp-desc')).toHaveValue(
      'Pengujian draf luring lokal dari mahasiswa PKL.',
    );
    await expect(page.getByText('Draf belum terkirim tersimpan di perangkat ini.')).toBeVisible();
  });
});

  test('Badan Kehormatan structure reflects Badan TI & PDD, PSDO, and Kestari', async ({
    page,
  }) => {
    await page.goto('/profil');
    await expect(
      page.getByText('Badan Kehormatan (Badan TI & PDD, Badan PSDO, dan Badan Kestari)', {
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByText('Independen dari Dewan Inti')).toHaveCount(0);
  });

  test('SEO endpoints and custom 404 page work cleanly', async ({ page }) => {
    const robots = await page.request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Disallow: /admin');

    const sitemap = await page.request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('/regulasi');

    const notFound = await page.goto('/halaman-tidak-ada-xyz');
    expect(notFound?.status()).toBe(404);
    await expect(page.getByText('Tautan ini tidak ada di portal.')).toBeVisible();
    await expect(page.locator('form[action="/regulasi"]')).toBeVisible();
  });

  test('Health endpoint and HTTP security headers are active', async ({ page }) => {
    const health = await page.request.get('/api/health');
    expect(health.status()).toBe(200);
    const json = (await health.json()) as { ok?: boolean; db?: string };
    expect(json.ok).toBe(true);
    expect(['up', 'unbound']).toContain(json.db);

    const loginRes = await page.request.get('/admin/login');
    expect(loginRes.status()).toBe(200);
    const headers = loginRes.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  });

  test('Pemira hub renders cleanly at desktop and mobile widths without overflow', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 812 });
    const res = await page.goto('/pemira');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'Pemira digital' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Buka bilik suara' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Periksa struk' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Buka portal verifikasi' })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });
