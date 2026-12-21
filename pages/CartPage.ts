import { expect, Locator, Page } from '@playwright/test';

export class CartPage {
    private readonly page: Page;
    private readonly cartItems: Locator;
    private readonly continueShoppingButton: Locator;
    private readonly checkoutButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.cartItems = page.locator('.cart_item');
        this.continueShoppingButton = page.locator('[data-test="continue-shopping"]');
        this.checkoutButton = page.locator('[data-test="checkout"]');
    }

    async continueShopping(): Promise<void> {
        await this.continueShoppingButton.click();
    }

    async removeItem(productName: string): Promise<void> {
        await this.cartItems
            .filter({ hasText: productName })
            .getByRole('button', { name: 'Remove' })
            .click();
    }

    async proceedToCheckout(): Promise<void> {
        await this.page.waitForTimeout(1000); // Wait for 1 second before clicking the checkout button
        await this.page.waitForTimeout(1000); // Wait for 1 second before clicking the checkout button
        await this.checkoutButton.click();
    }

    async verifyItem(productName: string): Promise<void> {
        await expect(this.cartItems.filter({ hasText: productName })).toBeVisible();
    }
}