# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fr03-forgot-password.spec.ts >> FR-03 Forgot Password & Reset [Run by: 23120233] >> FR03-TC04 (TC-FR03-DT-004): Email missing '@' must trigger HTML5 typeMismatch before API submission
- Location: tests\fr03-forgot-password.spec.ts:31:5

# Error details

```
Error: SRS FR-22: Invalid email format must trigger HTML5 validity.typeMismatch before API call

expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - link "EShop" [ref=e5] [cursor=pointer]:
      - /url: /
    - navigation [ref=e6]:
      - link "Giỏ hàng" [ref=e7] [cursor=pointer]:
        - /url: /cart
      - link "Đăng nhập" [ref=e8] [cursor=pointer]:
        - /url: /login
      - link "Đăng ký" [ref=e9] [cursor=pointer]:
        - /url: /register
  - main [ref=e10]:
    - generic [ref=e11]:
      - heading "Quên Mật Khẩu" [level=2] [ref=e12]
      - generic [ref=e13]:
        - generic [ref=e14]:
          - generic [ref=e15]: Nhập Email của bạn
          - textbox [active] [required] [ref=e16]: invalid-email-no-at
        - button "Lấy mã OTP" [ref=e17] [cursor=pointer]
  - contentinfo [ref=e18]: © 2026 EShop SUT. Dành cho mục đích kiểm thử.
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
  3   | import { RUN_BY_LABEL, RUN_TIMESTAMP } from '../utils/attribution';
  4   | import { loadJsonDataset } from '../utils/dataLoader';
  5   | import {
  6   |   ADMIN_CREDENTIALS,
  7   |   BACKEND_URL,
  8   |   deleteUserById,
  9   |   loginApi,
  10  |   registerIsolatedUser,
  11  | } from '../utils/sutHelper';
  12  | 
  13  | interface Fr03TestCase {
  14  |   id: string;
  15  |   hw02Ref: string;
  16  |   category: string;
  17  |   title: string;
  18  |   scenario: string;
  19  |   email: string;
  20  |   otpOverride: string;
  21  |   newPassword: string;
  22  |   expectedDialogPattern: string;
  23  |   expectedOutcome: string;
  24  |   srsRef: string;
  25  | }
  26  | 
  27  | const dataset = loadJsonDataset<Fr03TestCase>('fr03-forgot-password.json');
  28  | 
  29  | test.describe(`FR-03 Forgot Password & Reset [${RUN_BY_LABEL}]`, () => {
  30  |   for (const tc of dataset) {
  31  |     test(`${tc.id} (${tc.hw02Ref}): ${tc.title}`, async ({ page, request }, testInfo) => {
  32  |       testInfo.annotations.push(
  33  |         { type: 'run-by', description: RUN_BY_LABEL },
  34  |         { type: 'timestamp', description: RUN_TIMESTAMP },
  35  |         { type: 'srs', description: tc.srsRef },
  36  |         { type: 'category', description: tc.category }
  37  |       );
  38  | 
  39  |       const fp = new ForgotPasswordPage(page);
  40  |       let createdUserId: number | null = null;
  41  |       let adminToken: string | null = null;
  42  | 
  43  |       const ensureIsolatedUser = async () => {
  44  |         const admin = await loginApi(request, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
  45  |         adminToken = admin.token;
  46  |         const user = await registerIsolatedUser(request, `${tc.id}-${testInfo.project.name}`);
  47  |         createdUserId = user.id;
  48  |         return user;
  49  |       };
  50  | 
  51  |       try {
  52  |         await fp.goto();
  53  | 
  54  |         switch (tc.scenario) {
  55  |           case 'step1_ui_requirements': {
  56  |             // Assertion Pattern 1: DOM Visibility
  57  |             await expect(
  58  |               fp.stepIndicator,
  59  |               'SRS FR-03/FR-22: Step 1 must render Step Indicator (e.g. "Bước 1 / 2")'
  60  |             ).toBeVisible({ timeout: 2500 });
  61  |             await expect(
  62  |               fp.backToLoginLink,
  63  |               'SRS FR-03: Step 1 must display a "Quay lại đăng nhập" link/button'
  64  |             ).toBeVisible({ timeout: 2500 });
  65  |             break;
  66  |           }
  67  | 
  68  |           case 'step1_email_input_type': {
  69  |             // Assertion Pattern 2: HTML5 Attribute validation
  70  |             await expect(
  71  |               fp.step1EmailInput,
  72  |               'SRS FR-02/FR-22: Email input must use type="email" instead of type="text"'
  73  |             ).toHaveAttribute('type', 'email');
  74  |             break;
  75  |           }
  76  | 
  77  |           case 'step1_empty_email': {
  78  |             await expect(fp.step1EmailInput).toHaveAttribute('required', '');
  79  |             await fp.requestOtpButton.click();
  80  |             const isValueMissing = await fp.step1EmailInput.evaluate(
  81  |               (el) => (el as HTMLInputElement).validity.valueMissing
  82  |             );
  83  |             expect(isValueMissing).toBe(true);
  84  |             await expect(fp.requestOtpButton).toBeVisible();
  85  |             break;
  86  |           }
  87  | 
  88  |           case 'step1_invalid_email_format': {
  89  |             await fp.step1EmailInput.fill(tc.email);
  90  |             const isTypeMismatch = await fp.step1EmailInput.evaluate(
  91  |               (el) => (el as HTMLInputElement).validity.typeMismatch
  92  |             );
  93  |             expect(
  94  |               isTypeMismatch,
  95  |               'SRS FR-22: Invalid email format must trigger HTML5 validity.typeMismatch before API call'
> 96  |             ).toBe(true);
      |               ^ Error: SRS FR-22: Invalid email format must trigger HTML5 validity.typeMismatch before API call
  97  |             break;
  98  |           }
  99  | 
  100 |           case 'step1_unregistered_email': {
  101 |             // Assertion Pattern 3: Browser Dialog interception
  102 |             const alertMsg = await fp.requestOtpExpectDialog(tc.email);
  103 |             expect(alertMsg).toContain(tc.expectedDialogPattern);
  104 |             await expect(fp.requestOtpButton).toBeVisible();
  105 |             await expect(fp.otpBanner).toBeHidden();
  106 |             break;
  107 |           }
  108 | 
  109 |           case 'step1_xss_email': {
  110 |             const alertMsg = await fp.requestOtpExpectDialog(tc.email);
  111 |             expect(alertMsg).toContain(tc.expectedDialogPattern);
  112 |             const xssTriggered = await page.evaluate(() => Boolean((window as any).__hw04Xss));
  113 |             expect(xssTriggered).toBe(false);
  114 |             break;
  115 |           }
  116 | 
  117 |           case 'step1_otp_entropy_6_digits': {
  118 |             const user = await ensureIsolatedUser();
  119 |             const otp = await fp.requestOtpExpectSuccess(user.email);
  120 |             // Assertion Pattern 5: Regex / Format Pattern
  121 |             expect(
  122 |               otp,
  123 |               `SRS FR-03 & SEC-07: OTP must have 6 numeric digits, but SUT generated "${otp}"`
  124 |             ).toMatch(/^\d{6}$/);
  125 |             break;
  126 |           }
  127 | 
  128 |           case 'step2_ui_requirements': {
  129 |             const user = await ensureIsolatedUser();
  130 |             await fp.requestOtpExpectSuccess(user.email);
  131 |             await expect(
  132 |               fp.confirmPasswordInput,
  133 |               'SRS FR-03: Step 2 must include "Xác nhận mật khẩu mới" input field'
  134 |             ).toBeVisible({ timeout: 2500 });
  135 |             await expect(
  136 |               fp.stepIndicator,
  137 |               'SRS FR-03/FR-22: Step 2 must render Step Indicator ("Bước 2 / 2")'
  138 |             ).toBeVisible({ timeout: 2500 });
  139 |             break;
  140 |           }
  141 | 
  142 |           case 'step2_valid_srs_password': {
  143 |             const user = await ensureIsolatedUser();
  144 |             const liveOtp = await fp.requestOtpExpectSuccess(user.email);
  145 |             const alertMsg = await fp.submitResetExpectDialog(liveOtp, tc.newPassword);
  146 |             expect(
  147 |               alertMsg,
  148 |               `SRS FR-01/FR-03: Valid strong password "${tc.newPassword}" must succeed, but got alert "${alertMsg}"`
  149 |             ).toContain(tc.expectedDialogPattern);
  150 |             // Assertion Pattern 4: URL / Navigation assertion
  151 |             await expect(page).toHaveURL(/\/login$/);
  152 |             break;
  153 |           }
  154 | 
  155 |           case 'step2_weak_password': {
  156 |             const user = await ensureIsolatedUser();
  157 |             const liveOtp = await fp.requestOtpExpectSuccess(user.email);
  158 |             const alertMsg = await fp.submitResetExpectDialog(liveOtp, tc.newPassword);
  159 |             expect(alertMsg).toContain(tc.expectedDialogPattern);
  160 |             await expect(fp.resetSubmitButton).toBeVisible();
  161 |             break;
  162 |           }
  163 | 
  164 |           case 'step2_invalid_otp': {
  165 |             const user = await ensureIsolatedUser();
  166 |             await fp.requestOtpExpectSuccess(user.email);
  167 |             const alertMsg = await fp.submitResetExpectDialog(tc.otpOverride, tc.newPassword);
  168 |             expect(alertMsg).toContain(tc.expectedDialogPattern);
  169 |             await expect(fp.resetSubmitButton).toBeVisible();
  170 |             break;
  171 |           }
  172 | 
  173 |           case 'step2_e2e_reset_and_otp_reuse': {
  174 |             const user = await ensureIsolatedUser();
  175 |             const liveOtp = await fp.requestOtpExpectSuccess(user.email);
  176 |             const alertMsg = await fp.submitResetExpectDialog(liveOtp, tc.newPassword);
  177 |             expect(alertMsg).toContain(tc.expectedDialogPattern);
  178 |             await expect(page).toHaveURL(/\/login$/);
  179 | 
  180 |             // Assertion Pattern 6: Post-condition End-to-End Login & OTP Invalidation
  181 |             await fp.loginOnWeb(user.email, tc.newPassword);
  182 |             const reuseRes = await request.post(`${BACKEND_URL}/api/reset-password`, {
  183 |               data: { email: user.email, resetToken: liveOtp, newPassword: 'Another 123A' },
  184 |             });
  185 |             expect(reuseRes.status()).toBe(400);
  186 |             break;
  187 |           }
  188 | 
  189 |           case 'step2_back_to_step1': {
  190 |             const user = await ensureIsolatedUser();
  191 |             await fp.requestOtpExpectSuccess(user.email);
  192 |             await fp.backToStep1Button.click();
  193 |             await expect(fp.requestOtpButton).toBeVisible();
  194 |             await expect(fp.otpBanner).toBeHidden();
  195 |             break;
  196 |           }
```