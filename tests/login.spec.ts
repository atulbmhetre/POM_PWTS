import { expect} from '@playwright/test';
//import { LoginPage } from '../pages/LoginPage';
import { test } from '../fixture/sauceDemoPageFixture';
import { validUser } from '../data/loginData_test.json';

test.use({ storageState: { cookies: [], origins: [] } });

test("Verif Valid Login", async ({page, loginPage }) => {
    
    //const loginPage = new LoginPage(page);
    await loginPage.openApplication();
    await page.waitForTimeout(3000);    
    await loginPage.doLogin(validUser.userName, validUser.password);
    await expect(page).toHaveURL('/inventory.html');

})