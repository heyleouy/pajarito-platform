import { test } from '@playwright/test';
import { login, statePath, type UserKey } from './fixtures';

for (const u of ['a', 'b', 'c', 'admin', 'agent'] as UserKey[]) {
  test(`sign in as ${u}`, async ({ page }) => {
    await login(page, u);
    await page.context().storageState({ path: statePath(u) });
  });
}
