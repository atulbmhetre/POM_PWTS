import { expect } from '@playwright/test';
import { test } from '../fixtures/sauceDemoPageFixtures';
import { TestDataUtil } from '../utils/TestDataUtil';

test("Validate Add to Cart", async ({ page, productListPage, headerComponent }) => {
    const { products } = TestDataUtil.getProductData();
    await page.goto('/inventory.html');
    await productListPage.addItemToCart(products.backpack);
    await headerComponent.verifyBurgemenu();
    await headerComponent.verifyCartBadgeCount('1');
})

test("Validate Item in Cart", async ({ page, productListPage, cartPage, headerComponent }) => {
    const { products } = TestDataUtil.getProductData();
    await page.goto('/inventory.html');
    await productListPage.addItemToCart(products.backpack);
    await headerComponent.openCart();
    await expect(page).toHaveURL('/cart.html');
    await headerComponent.verifyBurgemenu();
    await cartPage.verifyItem(products.backpack);
})

test("Checkout recorded cart flow", async ({ page, productListPage, cartPage, checkoutPage, headerComponent }) => {
    const { products } = TestDataUtil.getProductData();
    const { validCustomer } = TestDataUtil.getCheckoutData();
    await page.goto('/inventory.html');

    await productListPage.addItemToCart(products.backpack);
    await headerComponent.openCart();
    await cartPage.continueShopping();

    await productListPage.addItemToCart(products.bikeLight);
    await headerComponent.openCart();
    await cartPage.continueShopping();

    await productListPage.addItemToCart(products.boltTShirt);
    await headerComponent.openCart();
    await cartPage.removeItem(products.boltTShirt);
    await cartPage.proceedToCheckout();

    await checkoutPage.submitShippingDetails(validCustomer.firstName, validCustomer.lastName, validCustomer.postalCode);
    await expect(page).toHaveURL('/checkout-step-two.html');
    await checkoutPage.cancelCheckout();
    await expect(page).toHaveURL('/inventory.html');
})