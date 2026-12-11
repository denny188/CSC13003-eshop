import { Locator, Page, expect } from '@playwright/test';
import { WEB_URL } from '../utils/sutHelper';

export class ForgotPasswordPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly step1EmailInput: Locator;
  readonly requestOtpButton: Locator;
  readonly otpBanner: Locator;
  readonly step2OtpInput: Locator;
  readonly step2NewPasswordInput: Locator;
  readonly resetSubmitButton: Locator;
  readonly backToStep1Button: Locator;
  readonly stepIndicator: Locator;
  readonly backToLoginLink: Locator;
  readonly confirmPasswordInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.locator('h2', { hasText: 'Quên Mật Khẩu' });
    // Note: ForgotPassword.jsx labels do NOT have htmlFor/id attributes,
    // so human review replaced fragile getByLabel() with form-scoped locators.
    this.step1EmailInput = page.locator('form input').first();
    this.requestOtpButton = page.getByRole('button', { name: 'Lấy mã OTP' });
    this.otpBanner = page.locator('form div.bg-green-100');
    this.step2OtpInput = page.locator('form input[type="text"]').first();
    this.step2NewPasswordInput = page.locator('form input[type="password"]').first();
    this.resetSubmitButton = page.getByRole('button', { name: 'Đặt lại mật khẩu' });
    this.backToStep1Button = page.getByRole('button', { name: /Quay lại/i });

    // SRS-mandated UI elements (FR-03 & FR-22)
    this.stepIndicator = page.locator('text=/Bước\\s*[12]\\s*\\/\\s*2/i');
    this.backToLoginLink = page.locator('a[href="/login"], button:has-text("Quay lại đăng nhập")');
    this.confirmPasswordInput = page.locator(
      'input[name*="confirm" i], input[placeholder*="Xác nhận" i], input[type="password"]:nth-of-type(2)'
    );
  }

  async goto(): Promise<void> {
    await this.page.goto(`${WEB_URL}/forgot-password`, { waitUntil: 'networkidle' });
    await expect(this.heading).toBeVisible();
  }

  async requestOtpExpectSuccess(email: string): Promise<string> {
    await this.step1EmailInput.fill(email);
    await this.requestOtpButton.click();
    await expect(this.otpBanner).toBeVisible();
    const bannerText = (await this.otpBanner.textContent()) || '';
    const match = bannerText.match(/Mã OTP của bạn là:\s*(\S+)/);
    return match ? match[1].trim() : '';
  }

  async requestOtpExpectDialog(email: string): Promise<string> {
    await this.step1EmailInput.fill(email);
    const dialogMessagePromise = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for Step 1 alert dialog')), 8000);
      this.page.once('dialog', async (dialog) => {
        clearTimeout(timer);
        const msg = dialog.message();
        await dialog.accept();
        resolve(msg);
      });
    });
    await this.requestOtpButton.click();
    return dialogMessagePromise;
  }

  async submitResetExpectDialog(otp: string, newPassword: string): Promise<string> {
    await this.step2OtpInput.fill(otp);
    await this.step2NewPasswordInput.fill(newPassword);
    const dialogMessagePromise = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for Step 2 alert dialog')), 8000);
      this.page.once('dialog', async (dialog) => {
        clearTimeout(timer);
        const msg = dialog.message();
        await dialog.accept();
        resolve(msg);
      });
    });
    await this.resetSubmitButton.click();
    return dialogMessagePromise;
  }

  async loginOnWeb(email: string, password: string): Promise<void> {
    await this.page.goto(`${WEB_URL}/login`, { waitUntil: 'networkidle' });
    // Note: Login.jsx uses type="text" for both fields and button label "Sign In"
    const inputs = this.page.locator('form input');
    await inputs.nth(0).fill(email);
    await inputs.nth(1).fill(password);
    await this.page.getByRole('button', { name: 'Sign In' }).click();
    await expect(this.page).toHaveURL(`${WEB_URL}/`);
  }
}
