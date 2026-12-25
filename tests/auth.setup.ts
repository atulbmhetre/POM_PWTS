import { test as loginSetup } from '../fixtures/sauceDemoPageFixtures';
import { expect } from '@playwright/test';
import { TestDataUtil } from '../utils/TestDataUtil';
import { EnvConfigUtil } from '../utils/EnvConfigUtil';

loginSetup("Login to Application and save storage state", async ({page, loginPage}) => {
    const { validUser } = TestDataUtil.getLoginData();
    await loginPage.openApplication();
    await loginPage.doLogin(validUser.userName, validUser.password);
    await expect(page).toHaveURL('/inventory.html');
    await page.context().storageState({path: `./auth/user.${EnvConfigUtil.env}.json`});

})