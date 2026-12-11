import { test, expect } from '@playwright/test';
import { AdminOrdersPage } from '../pages/AdminOrdersPage';
import { UserOrdersPage } from '../pages/UserOrdersPage';
import {
  ADMIN_CREDENTIALS,
  createOrderAtStatus,
  deleteUserById,
  loginApi,
  registerIsolatedUser,
} from '../utils/sutHelper';

// Human Review Pass 1 for FR-10:
// - Fixed empty-DB crash and fragile `.first()` row selector by provisioning an isolated order per test
// - Replaced waitForTimeout(1000) with web-first assertions on exact `#orderId` row
// - Added cross-frontend User Profile cancel flow with deadlock-free dialog capture
test.describe('FR-10 Order State Machine (Human Review Stabilized)', () => {
  test('FR10-REV-01: admin confirms isolated pending order by exact order ID', async ({ page, request }) => {
    const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
    const user = await registerIsolatedUser(request, 'fr10-rev1');
    try {
      const userAuth = await loginApi(request, user.email, user.password);
      const { orderId } = await createOrderAtStatus(
        request,
        userAuth.token,
        admin.token,
        'pending',
        '123 Nguyen Van Cu'
      );

      const adminOrders = new AdminOrdersPage(page);
      await adminOrders.openOrdersTab();
      await adminOrders.clickAction(orderId, 'Xác nhận');
      await expect(adminOrders.statusBadge(orderId)).toHaveText('Đã xác nhận');
    } finally {
      await deleteUserById(request, admin.token, user.id);
    }
  });

  test('FR10-REV-02: user cancels isolated pending order on /profile', async ({ page, request }) => {
    const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
    const user = await registerIsolatedUser(request, 'fr10-rev2');
    try {
      const userAuth = await loginApi(request, user.email, user.password);
      const { orderId } = await createOrderAtStatus(
        request,
        userAuth.token,
        admin.token,
        'pending',
        '45 Le Loi'
      );

      const userOrders = new UserOrdersPage(page);
      await userOrders.loginAndOpenProfile(user.email, user.password);
      const msg = await userOrders.clickCancelExpectDialog(orderId);
      expect(msg).toContain('Hủy đơn thành công');
      await expect(userOrders.statusBadge(orderId)).toHaveText('Đã hủy');
    } finally {
      await deleteUserById(request, admin.token, user.id);
    }
  });
});
