import { test, expect } from '@playwright/test';
import { AdminOrdersPage } from '../pages/AdminOrdersPage';
import { UserOrdersPage } from '../pages/UserOrdersPage';
import { RUN_BY_LABEL, RUN_TIMESTAMP } from '../utils/attribution';
import { loadJsonDataset } from '../utils/dataLoader';
import {
  ADMIN_CREDENTIALS,
  OrderStatus,
  createOrderAtStatus,
  deleteUserById,
  loginApi,
  registerIsolatedUser,
} from '../utils/sutHelper';

interface Fr10TestCase {
  id: string;
  hw02Ref: string;
  category: string;
  title: string;
  scenario: string;
  initialStatus: OrderStatus;
  actionButton: string;
  expectedStatusLabel: string;
  expectedBadgeClass: string;
  shippingAddress: string;
  srsRef: string;
}

const dataset = loadJsonDataset<Fr10TestCase>('fr10-order-state-machine.json');

// Cross-browser hardening (WebKit/Firefox/Chromium):
// - User Profile navigation uses SPA header link (a[href="/profile"]) to avoid WebKit hard-reload auth hydration races.
// - All 15 cases isolate orders by exact `#orderId` and use deadlock-free dialog listeners.
test.describe(`FR-10 Order State Machine [${RUN_BY_LABEL}]`, () => {
  for (const tc of dataset) {
    test(`${tc.id} (${tc.hw02Ref}): ${tc.title}`, async ({ page, request }, testInfo) => {
      testInfo.annotations.push(
        { type: 'run-by', description: RUN_BY_LABEL },
        { type: 'timestamp', description: RUN_TIMESTAMP },
        { type: 'srs', description: tc.srsRef },
        { type: 'category', description: tc.category }
      );

      const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
      const userA = await registerIsolatedUser(request, `${tc.id}-a-${testInfo.project.name}`);
      const cleanupUserIds: number[] = [userA.id];

      try {
        const userAAuth = await loginApi(request, userA.email, userA.password);
        const { orderId } = await createOrderAtStatus(
          request,
          userAAuth.token,
          admin.token,
          tc.initialStatus,
          tc.shippingAddress
        );

        switch (tc.scenario) {
          case 'admin_transition': {
            const adminOrders = new AdminOrdersPage(page);
            await adminOrders.openOrdersTab();
            await expect(adminOrders.orderRow(orderId)).toBeVisible();
            await adminOrders.clickAction(orderId, tc.actionButton);

            // Assertion Pattern 1 & 2: Text visibility + CSS class state
            await expect(adminOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
            await expect(adminOrders.statusBadge(orderId)).toHaveClass(
              new RegExp(tc.expectedBadgeClass)
            );

            // Assertion Pattern 6: Reload persistence post-condition
            await page.reload({ waitUntil: 'networkidle' });
            await adminOrders.openSidebarTab('Đơn hàng');
            await expect(adminOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
            if (tc.expectedStatusLabel === 'Đã giao') {
              await expect(adminOrders.actionCell(orderId).locator('button')).toHaveCount(0);
            }
            break;
          }

          case 'admin_full_happy_path_sync_user': {
            const adminOrders = new AdminOrdersPage(page);
            await adminOrders.openOrdersTab();

            await adminOrders.clickAction(orderId, 'Xác nhận');
            await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã xác nhận');

            await adminOrders.clickAction(orderId, 'Giao hàng');
            await expect(adminOrders.statusBadge(orderId)).toHaveText('Đang giao');

            await adminOrders.clickAction(orderId, 'Hoàn thành');
            await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã giao');
            await expect(adminOrders.actionCell(orderId).locator('button')).toHaveCount(0);

            // Cross-frontend verification on Web User /profile
            const userOrders = new UserOrdersPage(page);
            await userOrders.loginAndOpenProfile(userA.email, userA.password);
            await expect(userOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
            await expect(userOrders.statusBadge(orderId)).toHaveClass(
              new RegExp(tc.expectedBadgeClass)
            );
            await expect(userOrders.cancelButton(orderId)).toBeHidden();
            break;
          }

          case 'user_cancel_allowed': {
            const userOrders = new UserOrdersPage(page);
            await userOrders.loginAndOpenProfile(userA.email, userA.password);
            await expect(userOrders.orderRow(orderId)).toBeVisible();

            // Assertion Pattern 3: Browser alert dialog capture
            const dialogMsg = await userOrders.clickCancelExpectDialog(orderId);
            expect(dialogMsg).toContain('Hủy đơn thành công');

            await expect(userOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
            await expect(userOrders.statusBadge(orderId)).toHaveClass(
              new RegExp(tc.expectedBadgeClass)
            );
            await expect(userOrders.cancelButton(orderId)).toBeHidden();
            break;
          }

          case 'user_cancel_shipping_forbidden': {
            const userOrders = new UserOrdersPage(page);
            await userOrders.loginAndOpenProfile(userA.email, userA.password);
            await expect(userOrders.statusBadge(orderId)).toHaveText('Đang giao');

            // Genuine SUT Defect (BUG-HW04-FR10-01): Profile.jsx renders 'Hủy đơn' during shipping
            await expect(
              userOrders.cancelButton(orderId),
              'SRS FR-10: User MUST NOT be able to cancel an order in "shipping" status'
            ).toBeHidden({ timeout: 2500 });
            break;
          }

          case 'admin_canceled_final_state': {
            const adminOrders = new AdminOrdersPage(page);
            await adminOrders.openOrdersTab();
            await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã hủy');

            // Genuine SUT Defect (BUG-HW04-FR10-02): App.jsx renders 'Đánh dấu Đã giao' on canceled order
            await expect(
              adminOrders.actionCell(orderId).locator('button'),
              'SRS FR-10: Final state "canceled" MUST NOT expose any transition button ("Đánh dấu Đã giao")'
            ).toHaveCount(0, { timeout: 2500 });
            break;
          }

          case 'admin_delivered_final_state': {
            const adminOrders = new AdminOrdersPage(page);
            await adminOrders.openOrdersTab();
            await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã giao');
            await expect(adminOrders.actionCell(orderId).locator('button')).toHaveCount(0);
            break;
          }

          case 'user_final_state_no_cancel': {
            const userOrders = new UserOrdersPage(page);
            await userOrders.loginAndOpenProfile(userA.email, userA.password);
            await expect(userOrders.statusBadge(orderId)).toHaveText(tc.expectedStatusLabel);
            await expect(userOrders.cancelButton(orderId)).toBeHidden();
            break;
          }

          case 'user_cross_account_isolation': {
            const userB = await registerIsolatedUser(request, `${tc.id}-b-${testInfo.project.name}`);
            cleanupUserIds.push(userB.id);

            const userOrders = new UserOrdersPage(page);
            await userOrders.loginAndOpenProfile(userB.email, userB.password);
            await expect(userOrders.orderRow(orderId)).toHaveCount(0);
            break;
          }

          case 'admin_address_xss_safe': {
            const adminOrders = new AdminOrdersPage(page);
            await adminOrders.openOrdersTab();
            await expect(adminOrders.orderRow(orderId)).toBeVisible();

            // Genuine SUT Defect (BUG-HW04-FR10-03): dangerouslySetInnerHTML injects live <img>
            await expect(
              adminOrders.addressCell(orderId).locator('img[data-hw04-xss="1"]'),
              'SRS FR-18/SEC-04: Shipping address must be HTML-escaped and NOT render raw <img> tags'
            ).toHaveCount(0, { timeout: 2500 });
            break;
          }

          default:
            throw new Error(`Unhandled FR-10 scenario: ${tc.scenario}`);
        }
      } finally {
        for (const uid of cleanupUserIds) {
          await deleteUserById(request, admin.token, uid);
        }
      }
    });
  }
});
