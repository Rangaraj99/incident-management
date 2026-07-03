import { test, expect } from '@playwright/test';

test('create incident, filter narrows it, update status, and it persists after reload', async ({ page }) => {
  const uniqueTitle = `E2E test incident ${Date.now()}`;
  const uniqueEmail = `e2e+${Date.now()}@example.com`;

  await page.goto('/signup');
  await page.getByRole('form', { name: 'Sign up' }).getByLabel('Name').fill('E2E Test User');
  await page.getByRole('form', { name: 'Sign up' }).getByLabel('Email').fill(uniqueEmail);
  await page.getByRole('form', { name: 'Sign up' }).getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Sign up' }).click();

  await expect(page.getByRole('heading', { name: 'Incidents' })).toBeVisible();

  await page.getByRole('button', { name: 'New Incident' }).click();
  const form = page.getByRole('region', { name: 'New Incident' });
  await form.getByLabel('Title').fill(uniqueTitle);
  await form.getByLabel('Description').fill('Created by the Playwright E2E test suite.');
  await form.getByLabel('Severity').selectOption('critical');
  await form.getByRole('button', { name: 'Create Incident' }).click();

  await expect(page.getByRole('link', { name: uniqueTitle })).toBeVisible();

  const filterBar = page.getByRole('search', { name: 'Filter incidents' });
  await filterBar.getByLabel('Severity').selectOption('critical');
  await expect(page.getByRole('link', { name: uniqueTitle })).toBeVisible();

  await filterBar.getByLabel('Severity').selectOption('low');
  await expect(page.getByRole('link', { name: uniqueTitle })).not.toBeVisible();

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('link', { name: uniqueTitle }).click();

  await expect(page.getByRole('heading', { level: 2, name: uniqueTitle })).toBeVisible();
  await page.getByRole('button', { name: 'Start Progress' }).click();
  const confirmDialog = page.getByRole('alertdialog');
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole('button', { name: 'Start Progress' }).click();
  await expect(confirmDialog).not.toBeVisible();
  await expect(page.getByText('In Progress').first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { level: 2, name: uniqueTitle })).toBeVisible();
  await expect(page.getByText('In Progress').first()).toBeVisible();
});
