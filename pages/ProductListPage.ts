import { Locator, Page } from '@playwright/test';

export class ProductListPage {
    private readonly inventoryItems: Locator;

    constructor(page: Page) {
        this.inventoryItems = page.locator('.inventory_item');
    }

    async addItemToCart(productName: string): Promise<void> {
        await this.inventoryItems
            .filter({ hasText: productName })
            .getByRole('button', { name: 'Add to cart' })
            .click();
    }
}
