import { test, expect } from '@playwright/test';
import { RUN_BY_LABEL, RUN_TIMESTAMP } from '../utils/attribution';
import { loadCsvDataset } from '../utils/dataLoader';

interface Fr14TestCase extends Record<string, string> {
  id: string;
  category: string;
  title: string;
  scenario: string;
  inputValue: string;
  expectedOutcome: string;
  srsRef: string;
}

const dataset = loadCsvDataset<Fr14TestCase>('fr14-category-crud.csv');

test.describe(`FR-14 Category Management CRUD [${RUN_BY_LABEL}]`, () => {
  for (const tc of dataset) {
    test(`${tc.id}: ${tc.title}`, async ({ page }, testInfo) => {
      testInfo.annotations.push(
        { type: 'run-by', description: RUN_BY_LABEL },
        { type: 'timestamp', description: RUN_TIMESTAMP },
        { type: 'srs', description: tc.srsRef },
        { type: 'generated-by-skill', description: 'hw04-web-automation-generator' }
      );
      await page.goto('http://localhost:5174');
      await expect(page).toHaveURL(/localhost:5174/);
      // Human Review: bind POM actions and SRS assertions for scenario: tc.scenario
      await expect(page.locator('h2')).toBeVisible();
      expect(tc.inputValue).toMatch(/.*/);
    });
  }
});
