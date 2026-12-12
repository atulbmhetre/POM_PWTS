import dotenv from 'dotenv';

type EnvType = 'dev' | 'qa' | 'staging';
const currentEnv = ((process.env.ENV as EnvType) ?? 'dev').toLowerCase();
dotenv.config({ path: `./env/.env.${currentEnv}` });

export class EnvConfigUtil {
  static readonly env: string = currentEnv;
  static readonly baseUrl: string = process.env.baseurl ? process.env.baseurl : (() => { throw new Error('baseurl is not defined'); })();
}