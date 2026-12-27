import { env, validateStartupEnv } from './config/env.js';
import { createApp } from './app.js';

validateStartupEnv();

const app = createApp();
app.listen(env.API_PORT, () => {
  console.log(`Twiggy Genie API listening on http://localhost:${env.API_PORT}`);
});
