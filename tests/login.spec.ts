import { expect} from '@playwright/test';
import { test } from '../fixtures/sauceDemoPageFixtures';
import { TestDataUtil } from '../utils/TestDataUtil';

test.use({ storageState: { cookies: [], origins: [] } });

test("Valid login", async ({ page, loginPage }) => {
    const { validUser } = TestDataUtil.getLoginData();
    await loginPage.openApplication();
    await loginPage.doLogin(validUser.userName, validUser.password);
    await expect(page).toHaveURL('/inventory.html');
})