import { Locator, Page, expect } from '@playwright/test';
import { AdminBasePage } from './AdminBasePage';

export interface ProductFormInput {
  name: string;
  price: string;
  imageUrl?: string;
  description?: string;
  categoryId?: string;
}

export interface ProductRowView {
  name: string;
  priceText: string;
}

export class AdminProductsPage extends AdminBasePage {
  readonly productsHeading: Locator;
  readonly formHeading: Locator;
  readonly nameInput: Locator;
  readonly priceInput: Locator;
  readonly imageUrlInput: Locator;
  readonly descriptionInput: Locator;
  readonly categorySelect: Locator;
  readonly saveButton: Locator;
  readonly cancelEditButton: Locator;
  readonly productRows: Locator;

  constructor(page: Page) {
    super(page);
    this.productsHeading = page.locator('h2', { hasText: 'Quản lý Sản phẩm' });
    this.formHeading = page.locator('form h3');
    this.nameInput = page.getByPlaceholder('Tên sản phẩm');
    this.priceInput = page.getByPlaceholder('Giá tiền');
    this.imageUrlInput = page.getByPlaceholder('URL Ảnh');
    this.descriptionInput = page.getByPlaceholder('Mô tả');
    this.categorySelect = page.locator('form select');
    this.saveButton = page.getByRole('button', { name: 'Lưu sản phẩm', exact: true });
    this.cancelEditButton = page.getByRole('button', { name: 'Hủy sửa', exact: true });
    this.productRows = page.locator('table').last().locator('tbody tr');
  }

  async openProductsTab(): Promise<void> {
    await this.loginAsAdmin();
    await this.openSidebarTab('Sản phẩm');
    await expect(this.productsHeading).toBeVisible();
    await expect(this.productRows.first()).toBeVisible();
  }

  async fillProductForm(data: ProductFormInput): Promise<void> {
    await this.nameInput.fill(data.name);
    await this.priceInput.fill(data.price);
    if (data.imageUrl !== undefined) {
      await this.imageUrlInput.fill(data.imageUrl);
    }
    if (data.description !== undefined) {
      await this.descriptionInput.fill(data.description);
    }
    if (data.categoryId) {
      await this.categorySelect.selectOption(data.categoryId);
    }
  }

  async submitProductForm(): Promise<void> {
    await this.saveButton.click();
  }

  async submitEditExpectDialog(): Promise<string> {
    const dialogMessagePromise = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for edit product dialog')), 8000);
      this.page.once('dialog', async (dialog) => {
        clearTimeout(timer);
        const msg = dialog.message();
        await dialog.accept();
        resolve(msg);
      });
    });
    await this.saveButton.click();
    return dialogMessagePromise;
  }

  rowByExactName(name: string): Locator {
    return this.productRows.filter({
      has: this.page.locator('td:nth-child(2)').filter({ hasText: name }),
    });
  }

  async getAllTableProducts(): Promise<ProductRowView[]> {
    return this.productRows.evaluateAll((rows) =>
      rows.map((tr) => {
        const tds = tr.querySelectorAll('td');
        return {
          name: tds[1]?.textContent ?? '',
          priceText: (tds[2]?.textContent ?? '').trim(),
        };
      })
    );
  }
}
