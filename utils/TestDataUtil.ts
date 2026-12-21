import fs from 'fs'
import { EnvConfigUtil } from "./EnvConfigUtil";

export class TestDataUtil {
  static getLoginData() {
    const rawData = fs.readFileSync(`./data/loginData.${EnvConfigUtil.env}.json`, 'utf-8');
    return JSON.parse(rawData);
  }

  static getProductData() {
    const rawData = fs.readFileSync('./data/productData.json', 'utf-8');
    return JSON.parse(rawData);
  }

  static getCheckoutData() {
    const rawData = fs.readFileSync('./data/checkoutData.json', 'utf-8');
    return JSON.parse(rawData);
  }
}
