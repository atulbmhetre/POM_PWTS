import {Page, Locator, expect} from '@playwright/test';

export class HeaderComponent{

    readonly page: Page;
    readonly burgerMenu: Locator;
    readonly burgerMenuClose: Locator;

    constructor(page:Page){
        this.page = page;
        this.burgerMenu = page.locator('#react-burger-menu-btn');
        this.burgerMenuClose = page.locator('#react-burger-cross-btn');
    }
    
    async verifyBurgemenu(){
            await this.burgerMenu.click();
            await expect(this.burgerMenuClose).toBeVisible();
            await this.burgerMenuClose.click();
            await expect(this.burgerMenuClose).not.toBeVisible();
    }

}