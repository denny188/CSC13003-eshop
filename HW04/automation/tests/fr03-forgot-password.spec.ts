import { test, expect } from '@playwright/test';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { RUN_ATTRIBUTION, RUN_TIMESTAMP, STUDENT_ID } from '../utils/attribution';
import { loadJsonDataset } from '../utils/dataLoader';
import {
  ADMIN_CREDENTIALS,
  BACKEND_URL,
  deleteUserById,
  loginApi,
  registerIsolatedUser,
} from '../utils/sutHelper';

interface Fr03TestCase {
  id: string;
  hw02Ref: string;
  category: string;
  title: string;
  scenario: string;
  email: string;
  otpOverride: string;
  newPassword: string;
  expectedDialogPattern: string;
  expectedOutcome: string;
  srsRef: string;
}

const dataset = loadJsonDataset<Fr03TestCase>('fr03-forgot-password.json');

test.describe(`FR-03 Forgot Password & Reset [${RUN_ATTRIBUTION}]`, () => {
  for (const tc of dataset) {
    test(`${tc.id} (${tc.hw02Ref}): ${tc.title}`, async ({ page, request }, testInfo) => {
      testInfo.annotations.push(
        { type: 'run-by', description: `Run by: ${STUDENT_ID}` },
        { type: 'timestamp', description: RUN_TIMESTAMP },
        { type: 'srs', description: tc.srsRef },
        { type: 'category', description: tc.category }
      );

      const fp = new ForgotPasswordPage(page);
      let createdUserId: number | null = null;
      let adminToken: string | null = null;

      const ensureIsolatedUser = async () => {
        const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
        adminToken = admin.token;
        const user = await registerIsolatedUser(request, `${tc.id}-${testInfo.project.name}`);
        createdUserId = user.id;
        return user;
      };

      try {
        await fp.goto();

        switch (tc.scenario) {
          case 'step1_ui_requirements': {
            // Assertion Pattern 1: DOM Visibility
            await expect(
              fp.stepIndicator,
              'SRS FR-03/FR-22: Step 1 must render Step Indicator (e.g. "Bước 1 / 2")'
            ).toBeVisible({ timeout: 2500 });
            await expect(
              fp.backToLoginLink,
              'SRS FR-03: Step 1 must display a "Quay lại đăng nhập" link/button'
            ).toBeVisible({ timeout: 2500 });
            break;
          }

          case 'step1_email_input_type': {
            // Assertion Pattern 2: HTML5 Attribute validation
            await expect(
              fp.step1EmailInput,
              'SRS FR-02/FR-22: Email input must use type="email" instead of type="text"'
            ).toHaveAttribute('type', 'email');
            break;
          }

          case 'step1_empty_email': {
            await expect(fp.step1EmailInput).toHaveAttribute('required', '');
            await fp.requestOtpButton.click();
            const isValueMissing = await fp.step1EmailInput.evaluate(
              (el) => (el as HTMLInputElement).validity.valueMissing
            );
            expect(isValueMissing).toBe(true);
            await expect(fp.requestOtpButton).toBeVisible();
            break;
          }

          case 'step1_invalid_email_format': {
            await fp.step1EmailInput.fill(tc.email);
            const isTypeMismatch = await fp.step1EmailInput.evaluate(
              (el) => (el as HTMLInputElement).validity.typeMismatch
            );
            expect(
              isTypeMismatch,
              'SRS FR-22: Invalid email format must trigger HTML5 validity.typeMismatch before API call'
            ).toBe(true);
            break;
          }

          case 'step1_unregistered_email': {
            // Assertion Pattern 3: Browser Dialog interception
            const alertMsg = await fp.requestOtpExpectDialog(tc.email);
            expect(alertMsg).toContain(tc.expectedDialogPattern);
            await expect(fp.requestOtpButton).toBeVisible();
            await expect(fp.otpBanner).toBeHidden();
            break;
          }

          case 'step1_xss_email': {
            const alertMsg = await fp.requestOtpExpectDialog(tc.email);
            expect(alertMsg).toContain(tc.expectedDialogPattern);
            const xssTriggered = await page.evaluate(() => Boolean((window as any).__hw04Xss));
            expect(xssTriggered).toBe(false);
            break;
          }

          case 'step1_otp_entropy_6_digits': {
            const user = await ensureIsolatedUser();
            const otp = await fp.requestOtpExpectSuccess(user.email);
            // Assertion Pattern 5: Regex / Format Pattern
            expect(
              otp,
              `SRS FR-03 & SEC-07: OTP must have 6 numeric digits, but SUT generated "${otp}"`
            ).toMatch(/^\d{6}$/);
            break;
          }

          case 'step2_ui_requirements': {
            const user = await ensureIsolatedUser();
            await fp.requestOtpExpectSuccess(user.email);
            await expect(
              fp.confirmPasswordInput,
              'SRS FR-03: Step 2 must include "Xác nhận mật khẩu mới" input field'
            ).toBeVisible({ timeout: 2500 });
            await expect(
              fp.stepIndicator,
              'SRS FR-03/FR-22: Step 2 must render Step Indicator ("Bước 2 / 2")'
            ).toBeVisible({ timeout: 2500 });
            break;
          }

          case 'step2_valid_srs_password': {
            const user = await ensureIsolatedUser();
            const liveOtp = await fp.requestOtpExpectSuccess(user.email);
            const alertMsg = await fp.submitResetExpectDialog(liveOtp, tc.newPassword);
            expect(
              alertMsg,
              `SRS FR-01/FR-03: Valid strong password "${tc.newPassword}" must succeed, but got alert "${alertMsg}"`
            ).toContain(tc.expectedDialogPattern);
            // Assertion Pattern 4: URL / Navigation assertion
            await expect(page).toHaveURL(/\/login$/);
            break;
          }

          case 'step2_weak_password': {
            const user = await ensureIsolatedUser();
            const liveOtp = await fp.requestOtpExpectSuccess(user.email);
            const alertMsg = await fp.submitResetExpectDialog(liveOtp, tc.newPassword);
            expect(alertMsg).toContain(tc.expectedDialogPattern);
            await expect(fp.resetSubmitButton).toBeVisible();
            break;
          }

          case 'step2_invalid_otp': {
            const user = await ensureIsolatedUser();
            await fp.requestOtpExpectSuccess(user.email);
            const alertMsg = await fp.submitResetExpectDialog(tc.otpOverride, tc.newPassword);
            expect(alertMsg).toContain(tc.expectedDialogPattern);
            await expect(fp.resetSubmitButton).toBeVisible();
            break;
          }

          case 'step2_e2e_reset_and_otp_reuse': {
            const user = await ensureIsolatedUser();
            const liveOtp = await fp.requestOtpExpectSuccess(user.email);
            const alertMsg = await fp.submitResetExpectDialog(liveOtp, tc.newPassword);
            expect(alertMsg).toContain(tc.expectedDialogPattern);
            await expect(page).toHaveURL(/\/login$/);

            // Assertion Pattern 6: Post-condition End-to-End Login & OTP Invalidation
            await fp.loginOnWeb(user.email, tc.newPassword);
            const reuseRes = await request.post(`${BACKEND_URL}/api/reset-password`, {
              data: { email: user.email, resetToken: liveOtp, newPassword: 'Another 123A' },
            });
            expect(reuseRes.status()).toBe(400);
            break;
          }

          case 'step2_back_to_step1': {
            const user = await ensureIsolatedUser();
            await fp.requestOtpExpectSuccess(user.email);
            await fp.backToStep1Button.click();
            await expect(fp.requestOtpButton).toBeVisible();
            await expect(fp.otpBanner).toBeHidden();
            break;
          }

          default:
            throw new Error(`Unhandled FR-03 scenario: ${tc.scenario}`);
        }
      } finally {
        if (createdUserId !== null && adminToken) {
          await deleteUserById(request, adminToken, createdUserId);
        }
      }
    });
  }
});
