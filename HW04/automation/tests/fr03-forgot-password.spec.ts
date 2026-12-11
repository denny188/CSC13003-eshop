import { test, expect } from '@playwright/test';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ADMIN_CREDENTIALS, deleteUserById, loginApi, registerIsolatedUser } from '../utils/sutHelper';

// Human Review Pass 1:
// - Replaced fragile getByLabel() locators with ForgotPasswordPage POM (JSX labels lack htmlFor/id)
// - Replaced waitForTimeout(1000) with deterministic waitForEvent('dialog') and web-first assertions
// - Isolated each test with registerIsolatedUser() instead of mutating shared test@eshop.com
test.describe('FR-03 Forgot Password (Human Review Stabilized)', () => {
  test('FR03-REV-01: isolated user requests OTP without label locator timeout', async ({ page, request }) => {
    const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
    const user = await registerIsolatedUser(request, 'fr03-rev1');
    try {
      const fp = new ForgotPasswordPage(page);
      await fp.goto();
      const otp = await fp.requestOtpExpectSuccess(user.email);
      expect(otp).toMatch(/^\d{6}$/);
    } finally {
      await deleteUserById(request, admin.token, user.id);
    }
  });

  test('FR03-REV-02: unregistered email triggers deterministic alert dialog', async ({ page }) => {
    const fp = new ForgotPasswordPage(page);
    await fp.goto();
    const alertMsg = await fp.requestOtpExpectDialog('unknown_hw04@eshop-test.local');
    expect(alertMsg).toContain('User not found');
    await expect(fp.requestOtpButton).toBeVisible();
  });

  test('FR03-REV-03: reset password with SRS-compliant strong password', async ({ page, request }) => {
    const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
    const user = await registerIsolatedUser(request, 'fr03-rev3');
    try {
      const fp = new ForgotPasswordPage(page);
      await fp.goto();
      const otp = await fp.requestOtpExpectSuccess(user.email);
      const alertMsg = await fp.submitResetExpectDialog(otp, 'NewPass1!');
      expect(alertMsg).toContain('Đổi mật khẩu thành công');
      await expect(page).toHaveURL(/\/login$/);
    } finally {
      await deleteUserById(request, admin.token, user.id);
    }
  });
});
