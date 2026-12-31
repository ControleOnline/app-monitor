function validateDevApiTarget({domain, api, socket}) {
  if (String(domain || '').replace(/\/$/, '') !== 'https://dev.controleonline.com') return;
  if (String(api || '').replace(/\/$/, '') !== 'https://dd.controleonline.com' ||
      !['', 'wss://dd.controleonline.com'].includes(String(socket || '').replace(/\/$/, ''))) {
    throw new Error('Dev export requires dd.controleonline.com for API and WebSocket (or no WebSocket)');
  }
}
if (require.main === module) {
  validateDevApiTarget({domain: process.env.DEPLOY_DOMAIN, api: process.env.DEPLOY_API, socket: process.env.DEPLOY_SOCKET});
}
module.exports = {validateDevApiTarget};
