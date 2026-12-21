import { test as base, Fixtures } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ProductListPage } from '../pages/ProductListPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { HeaderComponent } from '../components/HeaderComponent';

type sauceDemoFixtures = {
    loginPage: LoginPage;
    productListPage: ProductListPage;
    cartPage: CartPage;
    checkoutPage: CheckoutPage;
    headerComponent: HeaderComponent;
}

export const test = base.extend<sauceDemoFixtures>({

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
    },

    checkoutPage: async ({page}, use) => {
        await use(new CheckoutPage(page));
    },

    headerComponent: async ({page}, use) => {
        const headerComponent = new HeaderComponent(page);
        await use(headerComponent);
    }
})