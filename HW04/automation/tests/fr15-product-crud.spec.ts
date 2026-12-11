import { test, expect } from '@playwright/test';

// Initial AI-generated draft for FR-15 (before Human Review & CSV Data-Driven refactor)
const inlineProducts = [
  { id: 'FR15-DRAFT-01', name: 'Demo Product A', price: '100000' },
  { id: 'FR15-DRAFT-02', name: 'Demo Product B', price: '250000' },
];

test.describe('FR-15 Product CRUD (AI Initial Draft)', () => {
  for (const item of inlineProducts) {
    test(`${item.id}: create product ${item.name}`, async ({ page }) => {
      await page.goto('http://localhost:5174');
      await page.getByPlaceholder('Email').fill('admin@eshop.com');
      await page.getByPlaceholder('Password').fill('Admin123!');
      await page.getByRole('button', { name: 'Login' }).click();
      await page.waitForTimeout(1000);
      await page.getByText('Sản phẩm').click();
      await page.waitForTimeout(500);
      await page.getByPlaceholder('Tên sản phẩm').fill(item.name);
      await page.getByPlaceholder('Giá tiền').fill(item.price);
      await page.getByRole('button', { name: 'Lưu sản phẩm' }).click();
      await page.waitForTimeout(1000);
      await expect(page.locator('table')).toContainText(item.name);
    });
  }

  test('FR15-DRAFT-03: edit first product (weak assertion misses mass-overwrite bug)', async ({ page }) => {
    await page.goto('http://localhost:5174');
    await page.getByPlaceholder('Email').fill('admin@eshop.com');
    await page.getByPlaceholder('Password').fill('Admin123!');
    await page.getByRole('button', { name: 'Login' }).click();
    await page.waitForTimeout(1000);
    await page.getByText('Sản phẩm').click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Sửa' }).first().click();
    await page.getByPlaceholder('Tên sản phẩm').fill('Updated Demo Product');
    await page.getByRole('button', { name: 'Lưu sản phẩm' }).click();
    await page.waitForTimeout(1000);
    // Weak assertion: only checks new name appears somewhere in table, never checks other rows!
    await expect(page.locator('table')).toContainText('Updated Demo Product');
  });
});
