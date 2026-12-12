import { expect} from '@playwright/test';
//import { LoginPage } from '../pages/LoginPage';
import { test } from '../fixture/sauceDemoPageFixture';
//import { validUser } from '../data/loginData.qa.json';
import { TestDataUtil } from '../utils/TestDataUtil';

test.use({ storageState: { cookies: [], origins: [] } });

test("Verif Valid Login", async ({page, loginPage }) => {
    
    //const loginPage = new LoginPage(page);
    // const rawData = fs.readFileSync(`./data/loginData.${process.env.ENV}.json`, 'utf-8');
    // const { validUser } = JSON.parse(rawData);
    const { validUser } = TestDataUtil.getLoginData();
    await loginPage.openApplication();
    await page.waitForTimeout(3000);    
    await loginPage.doLogin(validUser.userName, validUser.password);
    await expect(page).toHaveURL('/inventory.html');

})