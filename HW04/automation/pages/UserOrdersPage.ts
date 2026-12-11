import { Locator, Page, expect } from '@playwright/test';
import { WEB_URL } from '../utils/sutHelper';

export class UserOrdersPage {
  readonly page: Page;
  readonly ordersHeading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.ordersHeading = page.locator('h2', { hasText: 'Lịch sử đơn hàng' });
  }

  async loginAndOpenProfile(email: string, password: string): Promise<void> {
    await this.page.goto(`${WEB_URL}/login`, { waitUntil: 'networkidle' });
    const inputs = this.page.locator('form input');
    await inputs.nth(0).fill(email);
    await inputs.nth(1).fill(password);
    await this.page.getByRole('button', { name: 'Sign In' }).click();
    await expect(this.page).toHaveURL(`${WEB_URL}/`);

    // Use real SPA navbar link instead of hard page.goto('/profile') to prevent
    // WebKit full-reload AuthContext hydration race on /api/users/me.
    const profileLink = this.page.locator('header a[href="/profile"]');
    await expect(profileLink).toBeVisible();
    await profileLink.click();
    await expect(this.page).toHaveURL(`${WEB_URL}/profile`);
    await expect(this.ordersHeading).toBeVisible();
  }

  orderRow(orderId: number): Locator {
    return this.page.locator('table tbody tr', {
      has: this.page.locator('td').first().filter({ hasText: new RegExp(`^#${orderId}$`) }),
    });
  }

  statusBadge(orderId: number): Locator {
    return this.orderRow(orderId).locator('td').nth(3).locator('span');
  }

  cancelButton(orderId: number): Locator {
    return this.orderRow(orderId).getByRole('button', { name: 'Hủy đơn' });
  }

  async clickCancelExpectDialog(orderId: number): Promise<string> {
    const btn = this.cancelButton(orderId);
    await expect(btn).toBeVisible();
    const dialogMessagePromise = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for cancel order dialog')), 8000);
      this.page.once('dialog', async (dialog) => {
        clearTimeout(timer);
        const msg = dialog.message();
        await dialog.accept();
        resolve(msg);
      });
    });
    await btn.click();
    return dialogMessagePromise;
  }
}
