import { test as loginSetup } from '../fixture/sauceDemoPageFixture';
import { expect } from '@playwright/test';
import { validUser } from '../data/loginData_test.json';

loginSetup("Login to Application and save storage state", async ({page, loginPage}) => {
    
    await loginPage.openApplication();
    await loginPage.page.waitForTimeout(3000);
    await loginPage.doLogin(validUser.userName, validUser.password);
    await expect(page).toHaveURL('/inventory.html');
    await page.context().storageState({path: './auth/user.json'});

})