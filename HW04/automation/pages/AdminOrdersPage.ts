import { Locator, Page, expect } from '@playwright/test';
import { AdminBasePage } from './AdminBasePage';

export class AdminOrdersPage extends AdminBasePage {
  readonly ordersHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.ordersHeading = page.locator('h2', { hasText: 'Quản lý Đơn hàng' });
  }

  async openOrdersTab(): Promise<void> {
    await this.loginAsAdmin();
    await this.openSidebarTab('Đơn hàng');
    await expect(this.ordersHeading).toBeVisible();
  }

  orderRow(orderId: number): Locator {
    return this.page.locator('table tbody tr', {
      has: this.page.locator('td').first().filter({ hasText: new RegExp(`^#${orderId}$`) }),
    });
  }

  addressCell(orderId: number): Locator {
    return this.orderRow(orderId).locator('td').nth(3);
  }

  statusBadge(orderId: number): Locator {
    return this.orderRow(orderId).locator('td').nth(4).locator('span');
  }

  actionCell(orderId: number): Locator {
    return this.orderRow(orderId).locator('td').nth(5);
  }

  actionButton(orderId: number, label: string): Locator {
    return this.actionCell(orderId).getByRole('button', { name: label, exact: true });
  }

  async clickAction(orderId: number, label: string): Promise<void> {
    const btn = this.actionButton(orderId, label);
    await expect(btn).toBeVisible();
    await btn.click();
  }
}
