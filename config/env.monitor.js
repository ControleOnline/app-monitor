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
  ZOOM: 100,
  MANAGER_APP: '',
};
module.exports = {env};
