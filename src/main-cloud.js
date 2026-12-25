import { loadConfig, cloudStore } from './store-cloud.js';
import { startApp } from './app.mjs';
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(console.error);
navigator.storage?.persist?.().catch(() => {});
const none = { mode: 'cloud', init: (cb) => cb({ status: 'error', message: 'The app couldn’t reach its settings. Check your connection. If this is the first time, make sure the web app is registered in Firebase (step 4 of the setup guide), then deploy again.' }) };
loadConfig().then((c) => startApp(c ? cloudStore(c) : none));
