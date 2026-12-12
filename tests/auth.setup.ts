import { test as loginSetup } from '../fixture/sauceDemoPageFixture';
import { expect } from '@playwright/test';
//import { validUser } from '../data/loginData.qa.json';
//import fs from 'fs';
import { TestDataUtil } from '../utils/TestDataUtil';
import { EnvConfigUtil } from '../utils/EnvConfigUtil';

loginSetup("Login to Application and save storage state", async ({page, loginPage}) => {
    
    // const rawData = fs.readFileSync(`./data/loginData.${process.env.ENV}.json`, 'utf-8');
    // const { validUser } = JSON.parse(rawData);
    const { validUser } = TestDataUtil.getLoginData();
    await loginPage.openApplication();
    await loginPage.page.waitForTimeout(3000);
    await loginPage.doLogin(validUser.userName, validUser.password);
    await expect(page).toHaveURL('/inventory.html');
    await page.context().storageState({path: `./auth/user.${EnvConfigUtil.env}.json`});

})