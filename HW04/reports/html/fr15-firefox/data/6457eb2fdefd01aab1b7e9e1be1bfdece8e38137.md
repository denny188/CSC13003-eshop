# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fr15-product-crud.spec.ts >> FR-15 Product Management CRUD [Run by: 23120233] >> FR15-TC16 (TC-FR21-PRICE-01): Non-admin is blocked from Admin UI and table prices must use thousand-separator currency format
- Location: tests\fr15-product-crud.spec.ts:31:5

# Error details

```
Error: SRS FR-21: Product price must use thousand separators with '₫' (e.g. 30,000,000 ₫), got "30000000 ₫"

expect(received).toMatch(expected)

Expected pattern: /^\d{1,3}([,.]\d{3})+\s*₫$/
Received string:  "30000000 ₫"
```

# Page snapshot

```yaml
- generic [ref=f2e3]:
  - generic [ref=f2e4]:
    - heading "EShop Admin" [level=1] [ref=f2e5]
    - list [ref=f2e6]:
      - listitem [ref=f2e7] [cursor=pointer]: Dashboard
      - listitem [ref=f2e8] [cursor=pointer]: Danh mục
      - listitem [ref=f2e9] [cursor=pointer]: Sản phẩm
      - listitem [ref=f2e10] [cursor=pointer]: Mã Giảm Giá
      - listitem [ref=f2e11] [cursor=pointer]: Đơn hàng
      - listitem [ref=f2e12] [cursor=pointer]: Người dùng
      - listitem [ref=f2e13] [cursor=pointer]: Đăng xuất
  - generic [ref=f2e15]:
    - heading "Quản lý Sản phẩm" [level=2] [ref=f2e16]
    - generic [ref=f2e17]:
      - generic [ref=f2e18]:
        - heading "📂 Import sản phẩm từ CSV" [level=3] [ref=f2e19]
        - link "Tải file mẫu (template.csv)" [ref=f2e20] [cursor=pointer]:
          - /url: data:text/csv;charset=utf-8,…
      - generic [ref=f2e21]:
        - button "Choose File" [ref=f2e22]
        - button "Import 0 sản phẩm" [disabled] [ref=f2e23]
    - generic [ref=f2e24]:
      - heading "Thêm sản phẩm mới" [level=3] [ref=f2e25]
      - generic [ref=f2e26]:
        - textbox "Tên sản phẩm" [required] [ref=f2e27]
        - spinbutton "Giá tiền" [ref=f2e28]
        - textbox "URL Ảnh" [ref=f2e29]
        - textbox "Mô tả" [ref=f2e30]
        - combobox [ref=f2e31]:
          - option "Điện thoại" [selected]
          - option "Laptop"
          - option "Phụ kiện"
      - button "Lưu sản phẩm" [ref=f2e32] [cursor=pointer]
    - table [ref=f2e33]:
      - rowgroup [ref=f2e34]:
        - row [ref=f2e35]:
          - columnheader "Ảnh" [ref=f2e36]
          - columnheader "Tên SP" [ref=f2e37]
          - columnheader "Giá" [ref=f2e38]
          - columnheader "Hành động" [ref=f2e39]
      - rowgroup [ref=f2e40]:
        - row [ref=f2e41]:
          - cell [ref=f2e42]:
            - img "iPhone 15 Pro Max" [ref=f2e43]
          - cell "iPhone 15 Pro Max" [ref=f2e44]
          - cell "30000000 ₫" [ref=f2e45]
          - cell [ref=f2e46]:
            - button "Sửa" [ref=f2e47] [cursor=pointer]
            - button "Xóa" [ref=f2e48] [cursor=pointer]
        - row [ref=f2e49]:
          - cell [ref=f2e50]:
            - img "Samsung Galaxy S24 Ultra" [ref=f2e51]
          - cell "Samsung Galaxy S24 Ultra" [ref=f2e52]
          - cell "28000000 ₫" [ref=f2e53]
          - cell [ref=f2e54]:
            - button "Sửa" [ref=f2e55] [cursor=pointer]
            - button "Xóa" [ref=f2e56] [cursor=pointer]
        - row [ref=f2e57]:
          - cell [ref=f2e58]:
            - img "MacBook Pro M3" [ref=f2e59]
          - cell "MacBook Pro M3" [ref=f2e60]
          - cell "45000000 ₫" [ref=f2e61]
          - cell [ref=f2e62]:
            - button "Sửa" [ref=f2e63] [cursor=pointer]
            - button "Xóa" [ref=f2e64] [cursor=pointer]
        - row [ref=f2e65]:
          - cell [ref=f2e66]:
            - img "Tai nghe AirPods Pro 2" [ref=f2e67]
          - cell "Tai nghe AirPods Pro 2" [ref=f2e68]
          - cell "6000000 ₫" [ref=f2e69]
          - cell [ref=f2e70]:
            - button "Sửa" [ref=f2e71] [cursor=pointer]
            - button "Xóa" [ref=f2e72] [cursor=pointer]
        - row [ref=f2e73]:
          - cell [ref=f2e74]:
            - img "Bàn phím cơ Keychron Q1" [ref=f2e75]
          - cell "Bàn phím cơ Keychron Q1" [ref=f2e76]
          - cell "4000000 ₫" [ref=f2e77]
          - cell [ref=f2e78]:
            - button "Sửa" [ref=f2e79] [cursor=pointer]
            - button "Xóa" [ref=f2e80] [cursor=pointer]
```

# Test source

```ts
  177 |             ).toBe(baselineIds.size);
  178 |             break;
  179 |           }
  180 | 
  181 |           case 'edit_single_product_isolation': {
  182 |             await adminProducts.openProductsTab();
  183 |             const baselineNames = (await adminProducts.getAllTableProducts()).map((r) => r.name);
  184 | 
  185 |             await adminProducts.fillProductForm({
  186 |               name: tc.name,
  187 |               price: tc.price,
  188 |               imageUrl: tc.imageUrl,
  189 |               description: tc.description,
  190 |               categoryId: tc.categoryId,
  191 |             });
  192 |             await adminProducts.submitProductForm();
  193 |             await expect(adminProducts.rowByExactName(tc.name)).toBeVisible();
  194 | 
  195 |             await adminProducts.rowByExactName(tc.name).getByRole('button', { name: 'Sửa' }).click();
  196 |             await expect(adminProducts.formHeading).toHaveText('Sửa sản phẩm');
  197 |             await adminProducts.nameInput.fill(tc.editNewName);
  198 | 
  199 |             // Assertion Pattern 3: Alert dialog verification
  200 |             const dialogMsg = await adminProducts.submitEditExpectDialog();
  201 |             expect(dialogMsg).toContain('Cập nhật thành công');
  202 | 
  203 |             // Assertion Pattern 6 (Cross-row Data Integrity): catches seeded fakeMassUpdatedProducts bug!
  204 |             const afterNames = (await adminProducts.getAllTableProducts()).map((r) => r.name);
  205 |             for (const original of baselineNames) {
  206 |               expect(
  207 |                 afterNames,
  208 |                 `SRS FR-15: Editing "${tc.name}" overwrote unrelated product "${original}" in table UI!`
  209 |               ).toContain(original);
  210 |             }
  211 |             break;
  212 |           }
  213 | 
  214 |           case 'edit_cancel_flow': {
  215 |             await adminProducts.openProductsTab();
  216 |             await adminProducts.fillProductForm({
  217 |               name: tc.name,
  218 |               price: tc.price,
  219 |               imageUrl: tc.imageUrl,
  220 |               description: tc.description,
  221 |               categoryId: tc.categoryId,
  222 |             });
  223 |             await adminProducts.submitProductForm();
  224 |             await expect(adminProducts.rowByExactName(tc.name)).toBeVisible();
  225 | 
  226 |             await adminProducts.rowByExactName(tc.name).getByRole('button', { name: 'Sửa' }).click();
  227 |             await expect(adminProducts.formHeading).toHaveText('Sửa sản phẩm');
  228 |             await expect(adminProducts.cancelEditButton).toBeVisible();
  229 |             await adminProducts.nameInput.fill(tc.editNewName);
  230 | 
  231 |             await adminProducts.cancelEditButton.click();
  232 |             await expect(adminProducts.formHeading).toHaveText('Thêm sản phẩm mới');
  233 |             await expect(adminProducts.nameInput).toHaveValue('');
  234 |             await expect(adminProducts.rowByExactName(tc.name)).toBeVisible();
  235 |             break;
  236 |           }
  237 | 
  238 |           case 'delete_product': {
  239 |             await adminProducts.openProductsTab();
  240 |             await adminProducts.fillProductForm({
  241 |               name: tc.name,
  242 |               price: tc.price,
  243 |               imageUrl: tc.imageUrl,
  244 |               description: tc.description,
  245 |               categoryId: tc.categoryId,
  246 |             });
  247 |             await adminProducts.submitProductForm();
  248 |             const targetRow = adminProducts.rowByExactName(tc.name);
  249 |             await expect(targetRow).toBeVisible();
  250 | 
  251 |             await targetRow.getByRole('button', { name: 'Xóa' }).click();
  252 |             await expect(targetRow).toHaveCount(0);
  253 | 
  254 |             await page.reload({ waitUntil: 'networkidle' });
  255 |             await adminProducts.openSidebarTab('Sản phẩm');
  256 |             await expect(adminProducts.rowByExactName(tc.name)).toHaveCount(0);
  257 |             break;
  258 |           }
  259 | 
  260 |           case 'ui_price_format_and_admin_guard': {
  261 |             // Verify non-admin user is rejected on Admin login UI (FR-12)
  262 |             const guardMsg = await adminProducts.attemptLoginExpectDialog(
  263 |               USER_CREDENTIALS.email,
  264 |               USER_CREDENTIALS.password
  265 |             );
  266 |             expect(guardMsg).toContain('Bạn không phải là admin');
  267 | 
  268 |             // Verify Admin Products table currency formatting (FR-21: thousand separator + ₫)
  269 |             await adminProducts.openProductsTab();
  270 |             const rows = await adminProducts.getAllTableProducts();
  271 |             expect(rows.length).toBeGreaterThan(0);
  272 | 
  273 |             // Assertion Pattern 5: Regex format verification
  274 |             expect(
  275 |               rows[0].priceText,
  276 |               `SRS FR-21: Product price must use thousand separators with '₫' (e.g. 30,000,000 ₫), got "${rows[0].priceText}"`
> 277 |             ).toMatch(/^\d{1,3}([,.]\d{3})+\s*₫$/);
      |               ^ Error: SRS FR-21: Product price must use thousand separators with '₫' (e.g. 30,000,000 ₫), got "30000000 ₫"
  278 |             break;
  279 |           }
  280 | 
  281 |           default:
  282 |             throw new Error(`Unhandled FR-15 scenario: ${tc.scenario}`);
  283 |         }
  284 |       } finally {
  285 |         await cleanupNewProducts(request, baselineIds);
  286 |       }
  287 |     });
  288 |   }
  289 | });
  290 | 
```