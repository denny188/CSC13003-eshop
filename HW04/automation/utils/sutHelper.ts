import { APIRequestContext, expect } from '@playwright/test';

export const BACKEND_URL = process.env.ESHOP_BACKEND_URL || 'http://localhost:3000';
export const WEB_URL = process.env.ESHOP_WEB_URL || 'http://localhost:5173';
export const ADMIN_URL = process.env.ESHOP_ADMIN_URL || 'http://localhost:5174';

export const ADMIN_CREDENTIALS = {
  email: process.env.ESHOP_ADMIN_EMAIL || 'admin@eshop.com',
  password: process.env.ESHOP_ADMIN_PASSWORD || 'Admin123!',
};

export const USER_CREDENTIALS = {
  email: process.env.ESHOP_USER_EMAIL || 'test@eshop.com',
  password: process.env.ESHOP_USER_PASSWORD || 'Test1234!',
};

export interface IsolatedUser {
  id: number;
  name: string;
  email: string;
  password: string;
}

let uniqueCounter = 0;

export function makeUniqueTag(prefix: string): string {
  uniqueCounter += 1;
  return `${prefix}-${Date.now()}-${uniqueCounter}-${Math.floor(Math.random() * 1000)}`;
}

export async function registerIsolatedUser(
  request: APIRequestContext,
  prefix: string,
  password: string = 'InitPass1!'
): Promise<IsolatedUser> {
  const tag = makeUniqueTag(prefix).toLowerCase().replace(/[^a-z0-9-]/g, '');
  const email = `${tag}@eshop-test.local`;
  const name = `HW04 User ${tag.slice(-6)}`;

  const res = await request.post(`${BACKEND_URL}/api/register`, {
    data: { name, email, password },
  });
  expect(res.ok(), `Failed to register isolated user ${email}: ${res.status()}`).toBeTruthy();
  const body = await res.json();
  return { id: body.id, name, email, password };
}

export async function loginApi(
  request: APIRequestContext,
  email: string,
  password: string
): Promise<{ token: string; user: any }> {
  const res = await request.post(`${BACKEND_URL}/api/login`, {
    data: { email, password },
  });
  expect(res.ok(), `API login failed for ${email}: ${res.status()}`).toBeTruthy();
  const body = await res.json();
  return { token: body.token, user: body.user };
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'canceled';

/**
 * Creates a fresh isolated order via backend API and transitions it to the
 * required precondition state so UI tests always start from a clean known state.
 */
export async function createOrderAtStatus(
  request: APIRequestContext,
  userToken: string,
  adminToken: string,
  targetStatus: OrderStatus,
  shippingAddress: string,
  totalAmount: number = 500000
): Promise<{ orderId: number; status: OrderStatus }> {
  const checkoutRes = await request.post(`${BACKEND_URL}/api/checkout`, {
    headers: { Authorization: `Bearer ${userToken}` },
    data: { total_amount: totalAmount, shipping_address: shippingAddress },
  });
  expect(checkoutRes.ok(), `Checkout setup failed: ${checkoutRes.status()}`).toBeTruthy();
  const { orderId } = await checkoutRes.json();

  const advance = async (status: OrderStatus) => {
    const r = await request.put(`${BACKEND_URL}/api/admin/orders/${orderId}/status`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { status },
    });
    expect(r.ok(), `Failed advancing order #${orderId} to ${status}`).toBeTruthy();
  };

  if (targetStatus === 'confirmed') {
    await advance('confirmed');
  } else if (targetStatus === 'shipping') {
    await advance('confirmed');
    await advance('shipping');
  } else if (targetStatus === 'delivered') {
    await advance('confirmed');
    await advance('shipping');
    await advance('delivered');
  } else if (targetStatus === 'canceled') {
    await advance('canceled');
  }

  return { orderId, status: targetStatus };
}

export async function getProductIds(request: APIRequestContext): Promise<number[]> {
  const res = await request.get(`${BACKEND_URL}/api/products`);
  expect(res.ok()).toBeTruthy();
  const list = await res.json();
  return (list as Array<{ id: number }>).map((p) => p.id);
}

export async function cleanupNewProducts(
  request: APIRequestContext,
  baselineIds: Set<number>
): Promise<void> {
  const currentIds = await getProductIds(request);
  for (const id of currentIds) {
    if (!baselineIds.has(id)) {
      await request.delete(`${BACKEND_URL}/api/products/${id}`);
    }
  }
}

export async function getCategoryIds(request: APIRequestContext): Promise<number[]> {
  const res = await request.get(`${BACKEND_URL}/api/categories`);
  expect(res.ok()).toBeTruthy();
  const list = await res.json();
  return (list as Array<{ id: number }>).map((c) => c.id);
}

export async function cleanupNewCategories(
  request: APIRequestContext,
  adminToken: string,
  baselineIds: Set<number>
): Promise<void> {
  const currentIds = await getCategoryIds(request);
  for (const id of currentIds) {
    if (!baselineIds.has(id)) {
      await request.delete(`${BACKEND_URL}/api/categories/${id}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    }
  }
}

export async function deleteUserById(
  request: APIRequestContext,
  adminToken: string,
  userId: number
): Promise<void> {
  await request.delete(`${BACKEND_URL}/api/admin/users/${userId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
}
