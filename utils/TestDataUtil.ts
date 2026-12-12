import fs from 'fs'
import { EnvConfigUtil } from "./EnvConfigUtil";

export class TestDataUtil {
  static getLoginData() {
    const rawData = fs.readFileSync(`./data/loginData.${EnvConfigUtil.env}.json`, 'utf-8');
    return JSON.parse(rawData);
  }
}
