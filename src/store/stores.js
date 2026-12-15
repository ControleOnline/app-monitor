// C3PO (app type MONITOR) stores: only the community packages the monitor keeps.
// translate stays because ui-common's DefaultProvider requires it at runtime.
import acl from '@controleonline/ui-common/src/store/acl';
import address from '@controleonline/ui-people/src/store/address';
import auth from '@controleonline/ui-login/src/store/modules/auth';
import categories from '@controleonline/ui-common/src/store/categories';
import category_file from '@controleonline/ui-common/src/store/categories/category_file';
import city from '@controleonline/ui-common/src/store/address/city';
import configs from '@controleonline/ui-common/src/store/configs';
import connections from '@controleonline/ui-common/src/store/connections';
import cron_job_commands from '@controleonline/ui-config/src/store/cron_job_commands';
import cron_jobs from '@controleonline/ui-config/src/store/cron_jobs';
import device from '@controleonline/ui-common/src/store/device';
import device_config from '@controleonline/ui-common/src/store/device_config';
import document_file from '@controleonline/ui-people/src/store/documents/document_file';
import documents from '@controleonline/ui-people/src/store/documents';
import documentsTypes from '@controleonline/ui-people/src/store/documents/documentsTypes';
import emails from '@controleonline/ui-people/src/store/emails';
import entity_log from '@controleonline/ui-common/src/store/entity_log';
import file from '@controleonline/ui-common/src/store/file';
import imports from '@controleonline/ui-common/src/store/imports';
import integration from '@controleonline/ui-common/src/store/integration';
import people from '@controleonline/ui-people/src/store/people';
import people_domains from '@controleonline/ui-people/src/store/people_domains';
import people_domains_api from '@controleonline/ui-people/src/store/people_domains_api';
import people_link from '@controleonline/ui-people/src/store/people_link';
import phones from '@controleonline/ui-people/src/store/phones';
import print from '@controleonline/ui-common/src/store/print';
import printer from '@controleonline/ui-common/src/store/printer';
import runtime_debug from '@controleonline/ui-common/src/store/runtime_debug';
import status from '@controleonline/ui-common/src/store/status';
import tenancies from '@controleonline/ui-config/src/store/tenancies';
import theme from '@controleonline/ui-layout/src/store/theme';
import themes from '@controleonline/ui-common/src/store/themes';
import timezones from '@controleonline/ui-common/src/store/timezones';
import translate from '@controleonline/ui-translate/src/store/translate';
import users from '@controleonline/ui-users/src/store/users';
import websocket from '@controleonline/ui-common/src/store/websocket';
import hostServiceStores from './hostServiceStores';

export default {
  ...hostServiceStores,
  acl,
  address,
  auth,
  categories,
  category_file,
  city,
  configs,
  connections,
  cron_job_commands,
  cron_jobs,
  device,
  device_config,
  document_file,
  documents,
  documentsTypes,
  emails,
  entity_log,
  file,
  imports,
  integration,
  people,
  people_domains,
  people_domains_api,
  people_link,
  phones,
  print,
  printer,
  runtime_debug,
  status,
  tenancies,
  theme,
  themes,
  timezones,
  translate,
  users,
  websocket,
};
