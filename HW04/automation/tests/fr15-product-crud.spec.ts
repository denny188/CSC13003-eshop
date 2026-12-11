import { test, expect } from '@playwright/test';
import { AdminProductsPage } from '../pages/AdminProductsPage';
import { RUN_BY_LABEL, RUN_TIMESTAMP } from '../utils/attribution';
import { loadCsvDataset } from '../utils/dataLoader';
import {
  BACKEND_URL,
  USER_CREDENTIALS,
  cleanupNewProducts,
  getProductIds,
} from '../utils/sutHelper';

interface Fr15TestCase extends Record<string, string> {
  id: string;
  hw02Ref: string;
  category: string;
  title: string;
  scenario: string;
  name: string;
  price: string;
  imageUrl: string;
  description: string;
  categoryId: string;
  editNewName: string;
  srsRef: string;
}

const dataset = loadCsvDataset<Fr15TestCase>('fr15-product-crud.csv');

test.describe(`FR-15 Product Management CRUD [${RUN_BY_LABEL}]`, () => {
  for (const tc of dataset) {
    test(`${tc.id} (${tc.hw02Ref}): ${tc.title}`, async ({ page, request }, testInfo) => {
      testInfo.annotations.push(
        { type: 'run-by', description: RUN_BY_LABEL },
        { type: 'timestamp', description: RUN_TIMESTAMP },
        { type: 'srs', description: tc.srsRef },
        { type: 'category', description: tc.category }
      );

      const baselineIds = new Set(await getProductIds(request));
      const adminProducts = new AdminProductsPage(page);

      try {
        switch (tc.scenario) {
          case 'create_valid': {
            await adminProducts.openProductsTab();
            const initialCount = await adminProducts.productRows.count();

            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            await adminProducts.submitProductForm();

            // Assertion Pattern 1 & 2: Row count + exact DOM text presence
            await expect(adminProducts.productRows).toHaveCount(initialCount + 1);
            const allAfter = await adminProducts.getAllTableProducts();
            expect(allAfter.some((r) => r.name === tc.name)).toBe(true);

            // Assertion Pattern 6: Reload persistence & backend category check
            await page.reload({ waitUntil: 'networkidle' });
            await adminProducts.openSidebarTab('Sản phẩm');
            await expect(adminProducts.productRows).toHaveCount(initialCount + 1);

            const apiRes = await request.get(`${BACKEND_URL}/api/products`);
            const products = (await apiRes.json()) as Array<{
              name: string;
              price: number;
              category_id: number;
            }>;
            const created = products.find((p) => p.name === tc.name);
            expect(created).toBeDefined();
            expect(Number(created?.category_id)).toBe(Number(tc.categoryId));
            break;
          }

          case 'create_empty_name_html5': {
            await adminProducts.openProductsTab();
            await expect(adminProducts.nameInput).toHaveAttribute('required', '');
            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            await adminProducts.submitProductForm();
            const isValueMissing = await adminProducts.nameInput.evaluate(
              (el) => (el as HTMLInputElement).validity.valueMissing
            );
            expect(isValueMissing).toBe(true);
            const afterIds = await getProductIds(request);
            expect(afterIds.length).toBe(baselineIds.size);
            break;
          }

          case 'create_empty_price_required': {
            await adminProducts.openProductsTab();
            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            const createResp = page
              .waitForResponse(
                (r) => r.url().includes('/api/products') && r.request().method() === 'POST',
                { timeout: 2500 }
              )
              .catch(() => null);
            await adminProducts.submitProductForm();
            await createResp;

            // Genuine SUT Defect (BUG-HW04-FR15-03): Price input misses required and creates product with empty price
            await expect(
              adminProducts.priceInput,
              'SRS FR-15 & FR-22: Price field must have HTML5 required attribute'
            ).toHaveAttribute('required', '', { timeout: 1500 });
            const afterIds = await getProductIds(request);
            expect(afterIds.length).toBe(baselineIds.size);
            break;
          }

          case 'create_rejected_invalid_name': {
            await adminProducts.openProductsTab();
            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            const createResp = page
              .waitForResponse(
                (r) => r.url().includes('/api/products') && r.request().method() === 'POST',
                { timeout: 2500 }
              )
              .catch(() => null);
            await adminProducts.submitProductForm();
            await createResp;
            await expect(adminProducts.productRows.first()).toBeVisible();

            const afterIds = await getProductIds(request);
            expect(
              afterIds.length,
              `SRS FR-15: Invalid product name (len=${tc.name.length}, trimmed="${tc.name.trim()}") MUST be rejected`
            ).toBe(baselineIds.size);
            break;
          }

          case 'create_rejected_invalid_price': {
            await adminProducts.openProductsTab();
            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            const createResp = page
              .waitForResponse(
                (r) => r.url().includes('/api/products') && r.request().method() === 'POST',
                { timeout: 2500 }
              )
              .catch(() => null);
            await adminProducts.submitProductForm();
            await createResp;
            await expect(adminProducts.productRows.first()).toBeVisible();

            const afterIds = await getProductIds(request);
            expect(
              afterIds.length,
              `SRS FR-15: Non-positive price (${tc.price}) MUST be rejected (price > 0 required)`
            ).toBe(baselineIds.size);
            break;
          }

          case 'edit_single_product_isolation': {
            await adminProducts.openProductsTab();
            const baselineNames = (await adminProducts.getAllTableProducts()).map((r) => r.name);

            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            await adminProducts.submitProductForm();
            await expect(adminProducts.rowByExactName(tc.name)).toBeVisible();

            await adminProducts.rowByExactName(tc.name).getByRole('button', { name: 'Sửa' }).click();
            await expect(adminProducts.formHeading).toHaveText('Sửa sản phẩm');
            await adminProducts.nameInput.fill(tc.editNewName);

            // Assertion Pattern 3: Alert dialog verification
            const dialogMsg = await adminProducts.submitEditExpectDialog();
            expect(dialogMsg).toContain('Cập nhật thành công');

            // Assertion Pattern 6 (Cross-row Data Integrity): catches seeded fakeMassUpdatedProducts bug!
            const afterNames = (await adminProducts.getAllTableProducts()).map((r) => r.name);
            for (const original of baselineNames) {
              expect(
                afterNames,
                `SRS FR-15: Editing "${tc.name}" overwrote unrelated product "${original}" in table UI!`
              ).toContain(original);
            }
            break;
          }

          case 'edit_cancel_flow': {
            await adminProducts.openProductsTab();
            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            await adminProducts.submitProductForm();
            await expect(adminProducts.rowByExactName(tc.name)).toBeVisible();

            await adminProducts.rowByExactName(tc.name).getByRole('button', { name: 'Sửa' }).click();
            await expect(adminProducts.formHeading).toHaveText('Sửa sản phẩm');
            await expect(adminProducts.cancelEditButton).toBeVisible();
            await adminProducts.nameInput.fill(tc.editNewName);

            await adminProducts.cancelEditButton.click();
            await expect(adminProducts.formHeading).toHaveText('Thêm sản phẩm mới');
            await expect(adminProducts.nameInput).toHaveValue('');
            await expect(adminProducts.rowByExactName(tc.name)).toBeVisible();
            break;
          }

          case 'delete_product': {
            await adminProducts.openProductsTab();
            await adminProducts.fillProductForm({
              name: tc.name,
              price: tc.price,
              imageUrl: tc.imageUrl,
              description: tc.description,
              categoryId: tc.categoryId,
            });
            await adminProducts.submitProductForm();
            const targetRow = adminProducts.rowByExactName(tc.name);
            await expect(targetRow).toBeVisible();

            await targetRow.getByRole('button', { name: 'Xóa' }).click();
            await expect(targetRow).toHaveCount(0);

            await page.reload({ waitUntil: 'networkidle' });
            await adminProducts.openSidebarTab('Sản phẩm');
            await expect(adminProducts.rowByExactName(tc.name)).toHaveCount(0);
            break;
          }

          case 'ui_price_format_and_admin_guard': {
            // Verify non-admin user is rejected on Admin login UI (FR-12)
            const guardMsg = await adminProducts.attemptLoginExpectDialog(
              USER_CREDENTIALS.email,
              USER_CREDENTIALS.password
            );
            expect(guardMsg).toContain('Bạn không phải là admin');

            // Verify Admin Products table currency formatting (FR-21: thousand separator + ₫)
            await adminProducts.openProductsTab();
            const rows = await adminProducts.getAllTableProducts();
            expect(rows.length).toBeGreaterThan(0);

            // Assertion Pattern 5: Regex format verification
            expect(
              rows[0].priceText,
              `SRS FR-21: Product price must use thousand separators with '₫' (e.g. 30,000,000 ₫), got "${rows[0].priceText}"`
            ).toMatch(/^\d{1,3}([,.]\d{3})+\s*₫$/);
            break;
          }

          default:
            throw new Error(`Unhandled FR-15 scenario: ${tc.scenario}`);
        }
      } finally {
        await cleanupNewProducts(request, baselineIds);
      }
    });
  }
});
