// C3PO admin build (npm run export:monitor): the community app as app type MONITOR, served by the api-monitor
// at https://c3po.controleonline.com/admin. No secrets here.
const env = {
  API_ENTRYPOINT: 'https://c3po.controleonline.com',
  DOMAIN: 'https://c3po.controleonline.com',
  APP_TYPE: 'MONITOR',
  APP_DISPLAY_NAME: 'C3PO',
  HTACCESS_USER: '',
  HTACCESS_PASSWORD: '',
  SOCKET: '',
  // Realtime inbox (Firebase project controleonline-messaging); from the build env, no apiKey: no realtime.
  EXPO_PUBLIC_FIREBASE_MESSAGING_API_KEY: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_API_KEY || '',
  EXPO_PUBLIC_FIREBASE_MESSAGING_APP_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_APP_ID || '',
  EXPO_PUBLIC_FIREBASE_MESSAGING_PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_PROJECT_ID || '',
  EXPO_PUBLIC_FIREBASE_MESSAGING_AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_AUTH_DOMAIN || '',
  ZOOM: 100,
  MANAGER_APP: '',
};
module.exports = {env};
