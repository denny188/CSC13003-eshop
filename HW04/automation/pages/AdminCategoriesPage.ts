import { Locator, Page, expect } from '@playwright/test';
import { AdminBasePage } from './AdminBasePage';

export interface CategoryRowView {
  idText: string;
  name: string;
}

export class AdminCategoriesPage extends AdminBasePage {
  readonly categoriesHeading: Locator;
  readonly nameInput: Locator;
  readonly addButton: Locator;
  readonly categoryRows: Locator;

  constructor(page: Page) {
    super(page);
    this.categoriesHeading = page.locator('h2', { hasText: 'Quản lý Danh mục' });
    this.nameInput = page.getByPlaceholder('Tên danh mục mới');
    this.addButton = page.getByRole('button', { name: 'Thêm mới', exact: true });
    this.categoryRows = page.locator('table tbody tr');
  }

  async openCategoriesTab(): Promise<void> {
    await this.loginAsAdmin();
    await this.openSidebarTab('Danh mục');
    await expect(this.categoriesHeading).toBeVisible();
    await expect(this.categoryRows.first()).toBeVisible();
  }

  async addCategory(name: string): Promise<void> {
    await this.nameInput.fill(name);
    await this.addButton.click();
  }

  rowByName(name: string): Locator {
    return this.categoryRows.filter({
      has: this.page.locator('td:nth-child(2)').filter({ hasText: name }),
    });
  }

  async getAllCategories(): Promise<CategoryRowView[]> {
    return this.categoryRows.evaluateAll((rows) =>
      rows.map((tr) => {
        const tds = tr.querySelectorAll('td');
        return {
          idText: (tds[0]?.textContent ?? '').trim(),
          name: tds[1]?.textContent ?? '',
        };
      })
    );
  }
}
