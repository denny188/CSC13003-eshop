import { test, expect } from '@playwright/test';
import { AdminProductsPage } from '../pages/AdminProductsPage';
import { cleanupNewProducts, getProductIds } from '../utils/sutHelper';

// Human Review Pass 1 for FR-15:
// - Replaced fragile waitForTimeout() with AdminProductsPage POM + web-first locators
// - Added snapshot-based baseline cleanup (cleanupNewProducts) so tests never leave dirty records
// - Strengthened Edit assertion to verify ALL non-edited rows retain their original names
//   (catches seeded fakeMassUpdatedProducts bug in frontend-admin/src/App.jsx:110)
test.describe('FR-15 Product CRUD (Human Review Stabilized)', () => {
  test('FR15-REV-01: create and cleanup isolated product', async ({ page, request }) => {
    const baselineIds = new Set(await getProductIds(request));
    try {
      const adminProducts = new AdminProductsPage(page);
      await adminProducts.openProductsTab();
      const targetName = `[HW04-REV-01] Sony WH-1000XM5`;
      await adminProducts.fillProductForm({
        name: targetName,
        price: '8490000',
        imageUrl: 'https://placehold.co/300',
        description: 'Human review verified create flow',
        categoryId: '3',
      });
      await adminProducts.submitProductForm();
      await expect(adminProducts.rowByExactName(targetName)).toBeVisible();
    } finally {
      await cleanupNewProducts(request, baselineIds);
    }
  });

  test('FR15-REV-02: edit single product must preserve all other product names', async ({ page, request }) => {
    const baselineIds = new Set(await getProductIds(request));
    try {
      const adminProducts = new AdminProductsPage(page);
      await adminProducts.openProductsTab();
      const beforeRows = await adminProducts.getAllTableProducts();
      const baselineNames = beforeRows.map((r) => r.name);

      const tempName = '[HW04-REV-02] Temp Target';
      await adminProducts.fillProductForm({ name: tempName, price: '500000', categoryId: '1' });
      await adminProducts.submitProductForm();
      await expect(adminProducts.rowByExactName(tempName)).toBeVisible();

      await adminProducts.rowByExactName(tempName).getByRole('button', { name: 'Sửa' }).click();
      await adminProducts.nameInput.fill('[HW04-REV-02] Temp Renamed');
      const alertMsg = await adminProducts.submitEditExpectDialog();
      expect(alertMsg).toContain('Cập nhật thành công');

      const afterNames = (await adminProducts.getAllTableProducts()).map((r) => r.name);
      for (const untouched of baselineNames) {
        expect(
          afterNames,
          `SRS FR-15: Unedited product "${untouched}" must remain unchanged after editing another product`
        ).toContain(untouched);
      }
    } finally {
      await cleanupNewProducts(request, baselineIds);
    }
  });
});
