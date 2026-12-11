# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fr10-order-state-machine.spec.ts >> FR-10 Order State Machine [Run by: 23120233] >> FR10-TC09 (TC-FR10-DT-008): User MUST NOT be allowed to cancel an order in 'shipping' state on /profile
- Location: tests\fr10-order-state-machine.spec.ts:36:5

# Error details

```
Error: SRS FR-10: User MUST NOT be able to cancel an order in "shipping" status

expect(locator).toBeHidden() failed

Locator:  locator('table tbody tr').filter({ has: locator('td').first().filter({ hasText: /^#144$/ }) }).getByRole('button', { name: 'Hủy đơn' })
Expected: hidden
Received: visible
Timeout:  2500ms

Call log:
  - SRS FR-10: User MUST NOT be able to cancel an order in "shipping" status locator('table tbody tr').filter({ has: locator('td').first().filter({ hasText: /^#144$/ }) }).getByRole('button', { name: 'Hủy đơn' }) with timeout 2500ms
  - waiting for locator('table tbody tr').filter({ has: locator('td').first().filter({ hasText: /^#144$/ }) }).getByRole('button', { name: 'Hủy đơn' })
    9 × locator resolved to <button class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs">Hủy đơn</button>
      - unexpected value "visible"

```

```yaml
- button "Hủy đơn"
```

# Test source

```ts
  32  | // - User Profile navigation uses SPA header link (a[href="/profile"]) to avoid WebKit hard-reload auth hydration races.
  33  | // - All 15 cases isolate orders by exact `#orderId` and use deadlock-free dialog listeners.
  34  | test.describe(`FR-10 Order State Machine [${RUN_BY_LABEL}]`, () => {
  35  |   for (const tc of dataset) {
  36  |     test(`${tc.id} (${tc.hw02Ref}): ${tc.title}`, async ({ page, request }, testInfo) => {
  37  |       testInfo.annotations.push(
  38  |         { type: 'run-by', description: RUN_BY_LABEL },
  39  |         { type: 'timestamp', description: RUN_TIMESTAMP },
  40  |         { type: 'srs', description: tc.srsRef },
  41  |         { type: 'category', description: tc.category }
  42  |       );
  43  | 
  44  |       const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
  45  |       const userA = await registerIsolatedUser(request, `${tc.id}-a-${testInfo.project.name}`);
  46  |       const cleanupUserIds: number[] = [userA.id];
  47  | 
  48  |       try {
  49  |         const userAAuth = await loginApi(request, userA.email, userA.password);
  50  |         const { orderId } = await createOrderAtStatus(
  51  |           request,
  52  |           userAAuth.token,
  53  |           admin.token,
  54  |           tc.initialStatus,
  55  |           tc.shippingAddress
  56  |         );
  57  | 
  58  |         switch (tc.scenario) {
  59  |           case 'admin_transition': {
  60  |             const adminOrders = new AdminOrdersPage(page);
  61  |             await adminOrders.openOrdersTab();
  62  |             await expect(adminOrders.orderRow(orderId)).toBeVisible();
  63  |             await adminOrders.clickAction(orderId, tc.actionButton);
  64  | 
  65  |             // Assertion Pattern 1 & 2: Text visibility + CSS class state
  66  |             await expect(adminOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
  67  |             await expect(adminOrders.statusBadge(orderId)).toHaveClass(
  68  |               new RegExp(tc.expectedBadgeClass)
  69  |             );
  70  | 
  71  |             // Assertion Pattern 6: Reload persistence post-condition
  72  |             await page.reload({ waitUntil: 'networkidle' });
  73  |             await adminOrders.openSidebarTab('Đơn hàng');
  74  |             await expect(adminOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
  75  |             if (tc.expectedStatusLabel === 'Đã giao') {
  76  |               await expect(adminOrders.actionCell(orderId).locator('button')).toHaveCount(0);
  77  |             }
  78  |             break;
  79  |           }
  80  | 
  81  |           case 'admin_full_happy_path_sync_user': {
  82  |             const adminOrders = new AdminOrdersPage(page);
  83  |             await adminOrders.openOrdersTab();
  84  | 
  85  |             await adminOrders.clickAction(orderId, 'Xác nhận');
  86  |             await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã xác nhận');
  87  | 
  88  |             await adminOrders.clickAction(orderId, 'Giao hàng');
  89  |             await expect(adminOrders.statusBadge(orderId)).toHaveText('Đang giao');
  90  | 
  91  |             await adminOrders.clickAction(orderId, 'Hoàn thành');
  92  |             await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã giao');
  93  |             await expect(adminOrders.actionCell(orderId).locator('button')).toHaveCount(0);
  94  | 
  95  |             // Cross-frontend verification on Web User /profile
  96  |             const userOrders = new UserOrdersPage(page);
  97  |             await userOrders.loginAndOpenProfile(userA.email, userA.password);
  98  |             await expect(userOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
  99  |             await expect(userOrders.statusBadge(orderId)).toHaveClass(
  100 |               new RegExp(tc.expectedBadgeClass)
  101 |             );
  102 |             await expect(userOrders.cancelButton(orderId)).toBeHidden();
  103 |             break;
  104 |           }
  105 | 
  106 |           case 'user_cancel_allowed': {
  107 |             const userOrders = new UserOrdersPage(page);
  108 |             await userOrders.loginAndOpenProfile(userA.email, userA.password);
  109 |             await expect(userOrders.orderRow(orderId)).toBeVisible();
  110 | 
  111 |             // Assertion Pattern 3: Browser alert dialog capture
  112 |             const dialogMsg = await userOrders.clickCancelExpectDialog(orderId);
  113 |             expect(dialogMsg).toContain('Hủy đơn thành công');
  114 | 
  115 |             await expect(userOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
  116 |             await expect(userOrders.statusBadge(orderId)).toHaveClass(
  117 |               new RegExp(tc.expectedBadgeClass)
  118 |             );
  119 |             await expect(userOrders.cancelButton(orderId)).toBeHidden();
  120 |             break;
  121 |           }
  122 | 
  123 |           case 'user_cancel_shipping_forbidden': {
  124 |             const userOrders = new UserOrdersPage(page);
  125 |             await userOrders.loginAndOpenProfile(userA.email, userA.password);
  126 |             await expect(userOrders.statusBadge(orderId)).toHaveText('Đang giao');
  127 | 
  128 |             // Genuine SUT Defect (BUG-HW04-FR10-01): Profile.jsx renders 'Hủy đơn' during shipping
  129 |             await expect(
  130 |               userOrders.cancelButton(orderId),
  131 |               'SRS FR-10: User MUST NOT be able to cancel an order in "shipping" status'
> 132 |             ).toBeHidden({ timeout: 2500 });
      |               ^ Error: SRS FR-10: User MUST NOT be able to cancel an order in "shipping" status
  133 |             break;
  134 |           }
  135 | 
  136 |           case 'admin_canceled_final_state': {
  137 |             const adminOrders = new AdminOrdersPage(page);
  138 |             await adminOrders.openOrdersTab();
  139 |             await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã hủy');
  140 | 
  141 |             // Genuine SUT Defect (BUG-HW04-FR10-02): App.jsx renders 'Đánh dấu Đã giao' on canceled order
  142 |             await expect(
  143 |               adminOrders.actionCell(orderId).locator('button'),
  144 |               'SRS FR-10: Final state "canceled" MUST NOT expose any transition button ("Đánh dấu Đã giao")'
  145 |             ).toHaveCount(0, { timeout: 2500 });
  146 |             break;
  147 |           }
  148 | 
  149 |           case 'admin_delivered_final_state': {
  150 |             const adminOrders = new AdminOrdersPage(page);
  151 |             await adminOrders.openOrdersTab();
  152 |             await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã giao');
  153 |             await expect(adminOrders.actionCell(orderId).locator('button')).toHaveCount(0);
  154 |             break;
  155 |           }
  156 | 
  157 |           case 'user_final_state_no_cancel': {
  158 |             const userOrders = new UserOrdersPage(page);
  159 |             await userOrders.loginAndOpenProfile(userA.email, userA.password);
  160 |             await expect(userOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
  161 |             await expect(userOrders.cancelButton(orderId)).toBeHidden();
  162 |             break;
  163 |           }
  164 | 
  165 |           case 'user_cross_account_isolation': {
  166 |             const userB = await registerIsolatedUser(request, `${tc.id}-b-${testInfo.project.name}`);
  167 |             cleanupUserIds.push(userB.id);
  168 | 
  169 |             const userOrders = new UserOrdersPage(page);
  170 |             await userOrders.loginAndOpenProfile(userB.email, userB.password);
  171 |             await expect(userOrders.orderRow(orderId)).toHaveCount(0);
  172 |             break;
  173 |           }
  174 | 
  175 |           case 'admin_address_xss_safe': {
  176 |             const adminOrders = new AdminOrdersPage(page);
  177 |             await adminOrders.openOrdersTab();
  178 |             await expect(adminOrders.orderRow(orderId)).toBeVisible();
  179 | 
  180 |             // Genuine SUT Defect (BUG-HW04-FR10-03): dangerouslySetInnerHTML injects live <img>
  181 |             await expect(
  182 |               adminOrders.addressCell(orderId).locator('img[data-hw04-xss="1"]'),
  183 |               'SRS FR-18/SEC-04: Shipping address must be HTML-escaped and NOT render raw <img> tags'
  184 |             ).toHaveCount(0, { timeout: 2500 });
  185 |             break;
  186 |           }
  187 | 
  188 |           default:
  189 |             throw new Error(`Unhandled FR-10 scenario: ${tc.scenario}`);
  190 |         }
  191 |       } finally {
  192 |         for (const uid of cleanupUserIds) {
  193 |           await deleteUserById(request, admin.token, uid);
  194 |         }
  195 |       }
  196 |     });
  197 |   }
  198 | });
  199 | 
```