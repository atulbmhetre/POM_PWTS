import { expect } from '@playwright/test';
//import { LoginPage } from '../pages/LoginPage';
//import { ProductListPage } from '../Pages/ProductListPage';
//import { CartPage } from '../pages/CartPage';
import { test } from '../fixture/sauceDemoPageFixture';
import { HeaderComponent } from '../components/HeaderComponent';


test("Validate Add to Cart", async ({page, loginPage, productListPage, headerComponent}) => {

    //const loginPage = new LoginPage(page);
    //const productListPage = new ProductListPage(page);

    // await loginPage.openApplication();
    // await loginPage.doLogin(validUser.userName, validUser.password);
    await page.goto('/inventory.html');
    await productListPage.addToCartButton.click();
    await headerComponent.verifyBurgemenu();
    await expect(productListPage.cartBadgeIcon).toHaveText('1');
    
})

test("Validate Item in Cart", async ({page, loginPage, productListPage, cartPage, headerComponent}) => {

    // const loginPage = new LoginPage(page);
    // const productListPage = new ProductListPage(page);
    // const cartPage = new CartPage(page);

    // await loginPage.openApplication();
    // await loginPage.doLogin(validUser.userName, validUser.password);
    await page.goto('/inventory.html');
    await productListPage.addToCartButton.click();
    await productListPage.cartIcon.click();
    await expect(page).toHaveURL('/cart.html');
    await headerComponent.verifyBurgemenu();
    await expect(cartPage.cartProduct).toHaveText('Sauce Labs Backpack')
    
})