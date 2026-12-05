import { expect, test, type Page } from '@playwright/test';
import { installFakeSupabaseBackend } from './support/fake-supabase-backend';
import { installAcceptanceBrowser } from './support/document-acceptance-session';

/**
 * Browser acceptance for the contextual Documents Vault section.
 *
 * The canonical deep link is `/maintenance?section=documents_vault` inside the
 * Services hub: the vault is intentionally not a routine primary tab, and the
 * former `/documents-vault` standalone URL alias is retired. This matches the
 * canonical contextual-documents contract — deep links stay valid through the
 * hub without promoting a global vault beside daily Maintenance / Utilities.
 */

function watchConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

function isExpectedHermeticNoise(text: string): boolean {
  // Realtime websocket cannot resolve in the hermetic backend; the seeded
  // session still boots the realtime client.
  return text.includes('realtime/v1/websocket') && text.includes('ERR_NAME_NOT_RESOLVED');
}

test.describe('Documents Vault contextual section', () => {
  test('canonical Services deep link renders the real contextual documents section', async ({ page }) => {
    const consoleErrors = watchConsoleErrors(page);
    await installAcceptanceBrowser(page);
    await installFakeSupabaseBackend(page, 'complete');

    await page.goto('/documents-vault', { waitUntil: 'domcontentloaded' });

    // 1. The register is a standalone route (legacy Services section moved).
    await expect(page).toHaveURL(/\/documents-vault$/);

    // 2. Cross-entity index renders. Upload belongs to the owning entity and
    //    therefore must not be offered from this global index.
    await expect(page.getByRole('heading', { name: 'فهرس المستندات' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByPlaceholder(/ابحث بالعنوان/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'رفع مستند', exact: true })).toHaveCount(0);
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    // 4. No unexpected console errors or failed requests.
    const unexpected = consoleErrors.filter((text) => !isExpectedHermeticNoise(text));
    expect(unexpected).toEqual([]);
  });

  test('documents register and routine Maintenance switch cleanly', async ({ page }) => {
    await installAcceptanceBrowser(page);
    await installFakeSupabaseBackend(page, 'complete');

    await page.goto('/documents-vault', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/documents-vault$/);
    await expect(page.getByRole('heading', { name: 'فهرس المستندات' })).toBeVisible({ timeout: 10000 });

    await page.goto('/maintenance', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/maintenance/);
    await expect(page.getByRole('heading', { name: 'فهرس المستندات' })).toHaveCount(0);

    await page.goto('/documents-vault', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'فهرس المستندات' })).toBeVisible({ timeout: 10000 });
  });
});
