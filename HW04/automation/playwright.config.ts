import path from 'path';
import { defineConfig, devices } from '@playwright/test';

const STUDENT_ID = process.env.HW04_STUDENT_ID || '23120233';
const RUN_TIMESTAMP = process.env.HW04_RUN_TIMESTAMP || new Date().toISOString();
process.env.HW04_RUN_TIMESTAMP = RUN_TIMESTAMP;
const RUN_LABEL = process.env.HW04_RUN_LABEL || 'EShop HW04 Multi-Browser Suite';

const reportDir =
  process.env.HW04_REPORT_DIR ||
  path.resolve(__dirname, '..', 'reports', 'html', 'full-suite');

const jsonOut =
  process.env.HW04_JSON_OUT ||
  path.resolve(__dirname, '..', 'reports', 'json', 'full-suite.json');

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: {
    timeout: 6_000,
  },
  metadata: {
    studentId: STUDENT_ID,
    runBy: `Run by: ${STUDENT_ID}`,
    executedAt: RUN_TIMESTAMP,
    suiteLabel: RUN_LABEL,
    sut: 'EShop Web (:5173) & Web Admin (:5174)',
  },
  reporter: [
    ['list'],
    [
      'html',
      {
        outputFolder: reportDir,
        open: 'never',
        title: `Run by: ${STUDENT_ID} | ${RUN_LABEL} | ${RUN_TIMESTAMP}`,
      },
    ],
    ['json', { outputFile: jsonOut }],
  ],
  use: {
    baseURL: process.env.ESHOP_WEB_URL || 'http://localhost:5173',
    headless: true,
    viewport: { width: 1366, height: 860 },
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
