// Entry file for Hostinger's Node.js hosting. It must be CommonJS there, so it loads the built server with import().
const os = require('node:os');
const path = require('node:path');

process.env.NODE_ENV = 'production';
// A new deployment replaces the build folder, so the database lives outside it. Hostinger sets the home folder
// of a Node.js app to domains/<site address>, which deployments leave alone.
process.env.LOCAL_DATA_DIR ||= path.join(os.homedir(), 'rajib-khatry-data', 'db');
process.env.TRUST_PROXY ||= '1';
import('./dist-server/index.js').catch((error) => {
  console.error(error);
  process.exit(1);
});
