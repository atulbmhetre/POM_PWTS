import { Page, Locator, expect } from '@playwright/test';

export class HeaderComponent {
    private readonly burgerMenu: Locator;
    private readonly burgerMenuClose: Locator;
    private readonly cartIcon: Locator;
    private readonly cartBadgeIcon: Locator;

    constructor(page: Page) {
        this.burgerMenu = page.locator('#react-burger-menu-btn');
        this.burgerMenuClose = page.locator('#react-burger-cross-btn');
        this.cartIcon = page.locator('.shopping_cart_link');
        this.cartBadgeIcon = page.locator('.shopping_cart_badge');
    }

    async verifyBurgemenu(): Promise<void> {
        await this.burgerMenu.click();
        await expect(this.burgerMenuClose).toBeVisible();
        await this.burgerMenuClose.click();
        await expect(this.burgerMenuClose).not.toBeVisible();
    }

    async openCart(): Promise<void> {
        await this.cartIcon.click();
    }

    async verifyCartBadgeCount(count: string): Promise<void> {
        await expect(this.cartBadgeIcon).toHaveText(count);
    }
}