import { expect, test } from '@playwright/test';

test('la raíz abre la tienda', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/tienda$/);
  await expect(page.getByPlaceholder('Buscar productos o aves')).toBeVisible();
});
