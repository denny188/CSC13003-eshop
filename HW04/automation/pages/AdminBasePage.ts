import { Locator, Page, expect } from '@playwright/test';
import { ADMIN_CREDENTIALS, ADMIN_URL } from '../utils/sutHelper';

export class AdminBasePage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly sidebarHeading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByPlaceholder('Email');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
    this.sidebarHeading = page.locator('h1', { hasText: 'EShop Admin' });
  }

  async loginAsAdmin(
    email: string = ADMIN_CREDENTIALS.email,
    password: string = ADMIN_CREDENTIALS.password
  ): Promise<void> {
    await this.page.goto(ADMIN_URL, { waitUntil: 'networkidle' });
    if (await this.sidebarHeading.isVisible()) {
      return;
    }
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await expect(this.sidebarHeading).toBeVisible();
  }

  async attemptLoginExpectDialog(email: string, password: string): Promise<string> {
    await this.page.goto(ADMIN_URL, { waitUntil: 'networkidle' });
    await this.page.evaluate(() => localStorage.removeItem('adminToken'));
    await this.page.reload({ waitUntil: 'networkidle' });
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    const dialogPromise = this.page.waitForEvent('dialog');
    await this.loginButton.click();
    const dialog = await dialogPromise;
    const message = dialog.message();
    await dialog.accept();
    return message;
  }

  async openSidebarTab(label: string): Promise<void> {
    await this.page
      .locator('ul li')
      .filter({ hasText: new RegExp(`^${label}$`) })
      .click();
  }
}
