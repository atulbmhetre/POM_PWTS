import { Page, Locator } from "@playwright/test";

export class ProductListPage{
    readonly page: Page;
    readonly addToCartButton: Locator;
    readonly cartBadgeIcon: Locator;
    readonly cartIcon: Locator;

    constructor(page: Page){
        this.page = page;
        this.addToCartButton = page.locator('#add-to-cart-sauce-labs-backpack');
        this.cartBadgeIcon = page.locator('.shopping_cart_badge');
        this.cartIcon = page.locator('.shopping_cart_link');
    }

    async clickAddToCartButton(){
        await this.addToCartButton.click();
    }

    async clickCartIcon(){
        await this.cartIcon.click();
    }

}
