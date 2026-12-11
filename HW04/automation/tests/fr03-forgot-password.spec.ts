import { test, expect } from '@playwright/test';

// Initial AI-generated draft for FR-03 (before Human Review & Data-Driven refactor)
const inlineEmails = [
  { id: 'FR03-DRAFT-01', email: 'test@eshop.com', shouldSucceed: true },
  { id: 'FR03-DRAFT-02', email: 'unknown@eshop.com', shouldSucceed: false },
];

test.describe('FR-03 Forgot Password (AI Initial Draft)', () => {
  for (const row of inlineEmails) {
    test(`${row.id}: request OTP for ${row.email}`, async ({ page }) => {
      await page.goto('http://localhost:5173/forgot-password');
      await page.getByLabel('Nhập Email của bạn').fill(row.email);
      await page.getByRole('button', { name: 'Lấy mã OTP' }).click();
      await page.waitForTimeout(1000);
      if (row.shouldSucceed) {
        const text = await page.locator('.bg-green-100').textContent();
        expect(text).toContain('Mã OTP');
      }
    });
  }

  test('FR03-DRAFT-03: reset password happy path', async ({ page }) => {
    await page.goto('http://localhost:5173/forgot-password');
    await page.getByLabel('Nhập Email của bạn').fill('test@eshop.com');
    await page.getByRole('button', { name: 'Lấy mã OTP' }).click();
    await page.waitForTimeout(1000);
    const banner = (await page.locator('.bg-green-100').textContent()) || '';
    const otp = banner.split(':').pop()?.trim() || '';
    await page.getByLabel('Mã OTP (4 số)').fill(otp);
    await page.getByLabel('Mật khẩu mới').fill('NewPass1!');
    await page.getByRole('button', { name: 'Đặt lại mật khẩu' }).click();
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/login/);
  });
});
