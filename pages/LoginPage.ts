import { Page, Locator } from '@playwright/test';

export class LoginPage{
    private readonly page: Page;
    private readonly userName: Locator;
    private readonly password: Locator;
    private readonly loginButton: Locator;
    constructor(page: Page){
        this.page = page;
        this.userName = page.getByPlaceholder('Username');
        this.password = page.getByPlaceholder('Password');
        this.loginButton = page.getByRole('button', { name: 'Login' });
    }

    async openApplication(){
        await this.page.goto("/");
    }

    async doLogin(userName: string, password: string): Promise<void>{
        await this.userName.fill(userName);
        await this.password.fill(password);
        await this.loginButton.click();
    }
    
}