import { test as base, Fixtures } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ProductListPage } from '../pages/ProductListPage';
import { CartPage } from '../pages/CartPage';

type suaceDemoFixture = {
    loginPage: LoginPage;
    productListPage: ProductListPage;
    cartPage: CartPage;
}

export const test = base.extend<suaceDemoFixture>({

    loginPage: async ({page}, use) => {
        const loginPage = new LoginPage(page);
        await use(loginPage);
    },

    productListPage: async ({page}, use) => {
        await use(new ProductListPage(page));
    },

    cartPage: async ({page}, use) => {
        const cartPage = new CartPage(page);
        await use(cartPage);
    }
})