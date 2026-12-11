import { test, expect } from '@playwright/test';

// Initial AI-generated draft for FR-10 (before Human Review & Data-Driven refactor)
const inlineTransitions = [
  { id: 'FR10-DRAFT-01', button: 'Xác nhận', expected: 'Đã xác nhận' },
  { id: 'FR10-DRAFT-02', button: 'Giao hàng', expected: 'Đang giao' },
];

test.describe('FR-10 Order State Machine (AI Initial Draft)', () => {
  for (const step of inlineTransitions) {
    test(`${step.id}: click ${step.button} on first order row`, async ({ page }) => {
      await page.goto('http://localhost:5174');
      await page.getByPlaceholder('Email').fill('admin@eshop.com');
      await page.getByPlaceholder('Password').fill('Admin123!');
      await page.getByRole('button', { name: 'Login' }).click();
      await page.waitForTimeout(1000);
      await page.getByText('Đơn hàng').click();
      await page.waitForTimeout(1000);
      await page.locator('table tbody tr').first().getByRole('button', { name: step.button }).click();
      await page.waitForTimeout(1000);
      await expect(page.locator('table tbody tr').first()).toContainText(step.expected);
    });
  }
});
