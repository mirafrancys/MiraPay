import { test, expect } from '@playwright/test';

test.describe('Authentication - Login & Register', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.clear();
    });
  });

  test('redirects unauthenticated user from /dashboard to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('#identifier')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
  });

  test.describe('Login', () => {
    test('keeps submit disabled until required fields are filled and navigates to /register', async ({ page }) => {
      await page.goto('/login');

      const submitBtn = page.locator('button[type="submit"]');
      await expect(submitBtn).toBeDisabled();

      await page.fill('#identifier', 'testuser');
      await expect(submitBtn).toBeDisabled();

      await page.fill('#password', 'secret123');
      await expect(submitBtn).toBeEnabled();

      await page.locator('.auth-footer a[href="/register"]').click();
      await expect(page).toHaveURL(/\/register$/);
    });

    test('shows error message on invalid credentials', async ({ page }) => {
      await page.route('**/api/auth/login', async (route) => {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Identifiants invalides' }),
        });
      });

      await page.goto('/login');
      await page.fill('#identifier', 'wrong@mirapay.local');
      await page.fill('#password', 'wrongpass');
      await page.locator('button[type="submit"]').click();

      const errorBox = page.locator('.auth-error');
      await expect(errorBox).toBeVisible();
      await expect(errorBox).toContainText('Identifiants invalides');
      await expect(page).toHaveURL(/\/login$/);
    });

    test('logs in successfully, persists user in localStorage, and redirects to /dashboard', async ({ page }) => {
      const mockUser = {
        id: 'user-1',
        username: 'admin',
        email: 'admin@mirapay.local',
        firstName: 'Admin',
        lastName: 'Système',
        isActive: true,
        role: { name: 'ADMIN' },
      };

      await page.route('**/api/auth/login', async (route) => {
        const payload = route.request().postDataJSON();
        expect(payload).toEqual({
          emailOrUsername: 'admin',
          password: 'admin123',
        });
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Connexion réussie', user: mockUser }),
        });
      });

      await page.goto('/login');
      await page.fill('#identifier', 'admin');
      await page.fill('#password', 'admin123');
      await page.locator('button[type="submit"]').click();

      await expect(page).toHaveURL(/\/dashboard$/);
      const storedUser = await page.evaluate(() => localStorage.getItem('user'));
      expect(storedUser).not.toBeNull();
      expect(JSON.parse(storedUser as string).username).toBe('admin');
    });
  });

  test.describe('Register', () => {
    test('validates required fields and navigates back to /login', async ({ page }) => {
      await page.goto('/register');

      const submitBtn = page.locator('button[type="submit"]');
      await expect(submitBtn).toBeDisabled();

      await page.fill('#firstName', 'Alice');
      await page.fill('#lastName', 'Dupont');
      await page.fill('#username', 'adupont');
      await page.fill('#email', 'alice@mirapay.local');
      await expect(submitBtn).toBeDisabled();

      await page.fill('#password', 'Password123!');
      await expect(submitBtn).toBeEnabled();

      await page.locator('.auth-footer a[href="/login"]').click();
      await expect(page).toHaveURL(/\/login$/);
    });

    test('shows error message when registration fails', async ({ page }) => {
      await page.route('**/api/users', async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Cet email est déjà utilisé' }),
        });
      });

      await page.goto('/register');
      await page.fill('#firstName', 'Alice');
      await page.fill('#lastName', 'Dupont');
      await page.fill('#username', 'adupont');
      await page.fill('#email', 'alice@mirapay.local');
      await page.fill('#password', 'Password123!');
      await page.locator('button[type="submit"]').click();

      const errorBox = page.locator('.auth-error');
      await expect(errorBox).toBeVisible();
      await expect(errorBox).toContainText('Cet email est déjà utilisé');
      await expect(page.locator('form.auth-form')).toBeVisible();
    });

    test('creates account successfully and allows navigating to /login', async ({ page }) => {
      await page.route('**/api/users', async (route) => {
        const payload = route.request().postDataJSON();
        expect(payload).toMatchObject({
          firstName: 'Alice',
          lastName: 'Dupont',
          username: 'adupont',
          email: 'alice@mirapay.local',
          password: 'Password123!',
          city: 'Montréal',
          country: 'Canada',
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'user-2',
            firstName: 'Alice',
            lastName: 'Dupont',
            username: 'adupont',
            email: 'alice@mirapay.local',
          }),
        });
      });

      await page.goto('/register');
      await page.fill('#firstName', 'Alice');
      await page.fill('#lastName', 'Dupont');
      await page.fill('#username', 'adupont');
      await page.fill('#email', 'alice@mirapay.local');
      await page.fill('#password', 'Password123!');
      await page.fill('#city', 'Montréal');
      await page.fill('#country', 'Canada');
      await page.locator('button[type="submit"]').click();

      const successBox = page.locator('.auth-success');
      await expect(successBox).toBeVisible();
      await expect(successBox).toContainText('Compte créé avec succès');
      await expect(page.locator('form.auth-form')).toHaveCount(0);

      await page.locator('.auth-footer a[href="/login"]').click();
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test.describe('Forgot Password', () => {
    test('navigates from /login to /forgot-password and validates required fields', async ({ page }) => {
      await page.goto('/login');
      await page.locator('.auth-footer a[href="/forgot-password"]').click();
      await expect(page).toHaveURL(/\/forgot-password$/);

      const submitBtn = page.locator('button[type="submit"]');
      await expect(submitBtn).toBeDisabled();

      await page.fill('#email', 'alice@mirapay.local');
      await page.fill('#newPassword', '123');
      await expect(submitBtn).toBeDisabled();

      await page.fill('#newPassword', 'NewPassword123!');
      await expect(submitBtn).toBeEnabled();
    });

    test('shows error message for unknown email (404) or disabled account (403)', async ({ page }) => {
      await page.route('**/api/auth/reset-password', async (route) => {
        const payload = route.request().postDataJSON();
        if (payload.email === 'disabled@mirapay.local') {
          await route.fulfill({
            status: 403,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Ce compte est désactivé. Veuillez contacter un administrateur.' }),
          });
          return;
        }
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Aucun compte trouvé avec ce courriel' }),
        });
      });

      await page.goto('/forgot-password');
      await page.fill('#email', 'unknown@mirapay.local');
      await page.fill('#newPassword', 'NewPassword123!');
      await page.locator('button[type="submit"]').click();

      const errorBox = page.locator('.auth-error');
      await expect(errorBox).toBeVisible();
      await expect(errorBox).toContainText('Aucun compte trouvé avec ce courriel');

      await page.fill('#email', 'disabled@mirapay.local');
      await page.locator('button[type="submit"]').click();
      await expect(errorBox).toContainText('Ce compte est désactivé');
    });

    test('resets password successfully and allows navigating back to /login', async ({ page }) => {
      await page.route('**/api/auth/reset-password', async (route) => {
        const payload = route.request().postDataJSON();
        expect(payload).toEqual({
          email: 'alice@mirapay.local',
          newPassword: 'NewPassword123!',
        });
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            message: 'Mot de passe réinitialisé avec succès',
            changedAt: '2026-12-13T20:20:00.000Z',
          }),
        });
      });

      await page.goto('/forgot-password');
      await page.fill('#email', 'alice@mirapay.local');
      await page.fill('#newPassword', 'NewPassword123!');
      await page.locator('button[type="submit"]').click();

      const successBox = page.locator('.auth-success');
      await expect(successBox).toBeVisible();
      await expect(page.locator('form.auth-form')).toHaveCount(0);

      await page.locator('.auth-footer a[href="/login"]').click();
      await expect(page).toHaveURL(/\/login$/);
    });
  });
});
