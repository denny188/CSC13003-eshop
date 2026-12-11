import { test, expect } from '@playwright/test';
import { AdminCategoriesPage } from '../pages/AdminCategoriesPage';
import { RUN_BY_LABEL, RUN_TIMESTAMP } from '../utils/attribution';
import { loadCsvDataset } from '../utils/dataLoader';
import {
  ADMIN_CREDENTIALS,
  ADMIN_URL,
  cleanupNewCategories,
  getCategoryIds,
  loginApi,
} from '../utils/sutHelper';

interface Fr14TestCase extends Record<string, string> {
  id: string;
  category: string;
  title: string;
  scenario: string;
  inputValue: string;
  expectedOutcome: string;
  srsRef: string;
}

const dataset = loadCsvDataset<Fr14TestCase>('fr14-category-crud.csv');

test.describe(`FR-14 Category Management CRUD — Agent Skill Reuse [${RUN_BY_LABEL}]`, () => {
  for (const tc of dataset) {
    test(`${tc.id}: ${tc.title}`, async ({ page, request }, testInfo) => {
      testInfo.annotations.push(
        { type: 'run-by', description: RUN_BY_LABEL },
        { type: 'timestamp', description: RUN_TIMESTAMP },
        { type: 'srs', description: tc.srsRef },
        { type: 'generated-by-skill', description: 'hw04-web-automation-generator' }
      );

      const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
      const baselineIds = new Set(await getCategoryIds(request));
      const adminCategories = new AdminCategoriesPage(page);

      try {
        switch (tc.scenario) {
          case 'read_seeded_categories': {
            await adminCategories.openCategoriesTab();
            const expectedNames = tc.inputValue.split('|');
            const actualNames = (await adminCategories.getAllCategories()).map((c) => c.name);
            for (const expectedName of expectedNames) {
              expect(actualNames).toContain(expectedName);
            }
            await expect(adminCategories.categoryRows.first().locator('td').first()).toHaveText(
              /^#\d+$/
            );
            break;
          }

          case 'create_valid_category': {
            await adminCategories.openCategoriesTab();
            const initialCount = await adminCategories.categoryRows.count();
            await adminCategories.addCategory(tc.inputValue);
            await expect(adminCategories.categoryRows).toHaveCount(initialCount + 1);
            const namesAfter = (await adminCategories.getAllCategories()).map((c) => c.name);
            expect(namesAfter).toContain(tc.inputValue);

            await page.reload({ waitUntil: 'networkidle' });
            await adminCategories.openSidebarTab('Danh mục');
            await expect(adminCategories.categoryRows).toHaveCount(initialCount + 1);
            break;
          }

          case 'create_empty_rejected': {
            await adminCategories.openCategoriesTab();
            const postResp = page
              .waitForResponse(
                (r) => r.url().includes('/api/categories') && r.request().method() === 'POST',
                { timeout: 2500 }
              )
              .catch(() => null);
            await adminCategories.addCategory(tc.inputValue);
            await postResp;

            // Genuine SUT Defect (BUG-HW04-FR14-01): Input lacks required & backend inserts empty name
            await expect(
              adminCategories.nameInput,
              'SRS FR-14/FR-22: Category name input must carry HTML5 required attribute'
            ).toHaveAttribute('required', '', { timeout: 1500 });
            const afterIds = await getCategoryIds(request);
            expect(afterIds.length).toBe(baselineIds.size);
            break;
          }

          case 'create_whitespace_rejected': {
            await adminCategories.openCategoriesTab();
            const postResp = page
              .waitForResponse(
                (r) => r.url().includes('/api/categories') && r.request().method() === 'POST',
                { timeout: 2500 }
              )
              .catch(() => null);
            await adminCategories.addCategory(tc.inputValue);
            await postResp;

            // Genuine SUT Defect (BUG-HW04-FR14-01): Backend inserts whitespace-only category name
            const afterIds = await getCategoryIds(request);
            expect(
              afterIds.length,
              'SRS FR-14: Whitespace-only category name MUST be rejected'
            ).toBe(baselineIds.size);
            break;
          }

          case 'create_xss_safe': {
            await adminCategories.openCategoriesTab();
            await adminCategories.addCategory(tc.inputValue);
            await expect(adminCategories.categoryRows).toHaveCount(baselineIds.size + 1);
            await expect(page.locator('img[data-hw04-cat-xss="1"]')).toHaveCount(0);
            const xssTriggered = await page.evaluate(() => Boolean((window as any).__catXss));
            expect(xssTriggered).toBe(false);
            break;
          }

          case 'delete_category': {
            await adminCategories.openCategoriesTab();
            await adminCategories.addCategory(tc.inputValue);
            const row = adminCategories.rowByName(tc.inputValue);
            await expect(row).toBeVisible();
            await row.getByRole('button', { name: 'Xóa' }).click();
            await expect(row).toHaveCount(0);

            await page.reload({ waitUntil: 'networkidle' });
            await adminCategories.openSidebarTab('Danh mục');
            await expect(adminCategories.rowByName(tc.inputValue)).toHaveCount(0);
            break;
          }

          case 'input_reset_after_create': {
            await adminCategories.openCategoriesTab();
            await adminCategories.addCategory(tc.inputValue);
            await expect(adminCategories.rowByName(tc.inputValue)).toBeVisible();
            await expect(adminCategories.nameInput).toHaveValue('');
            break;
          }

          case 'unauthenticated_login_gate': {
            await page.goto(ADMIN_URL, { waitUntil: 'networkidle' });
            await page.evaluate(() => localStorage.removeItem('adminToken'));
            await page.reload({ waitUntil: 'networkidle' });
            await expect(page).toHaveURL(new RegExp(ADMIN_URL));
            await expect(adminCategories.loginButton).toBeVisible();
            await expect(adminCategories.categoriesHeading).toBeHidden();
            break;
          }

          default:
            throw new Error(`Unhandled FR-14 scenario: ${tc.scenario}`);
        }
      } finally {
        await cleanupNewCategories(request, admin.token, baselineIds);
      }
    });
  }
});
