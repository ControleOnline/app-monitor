import {MonitorCompaniesPage, MonitorCompanyPage, MonitorPaperclipPage, MonitorServicePage} from './pages';

// Routes of the C3PO (app type MONITOR); MonitorCompaniesPage is the HomePage of the app.
const monitorRoutes = [
  {name: 'MonitorCompanyPage', path: 'monitor/company', component: MonitorCompanyPage, options: {title: 'Empresa'}},
  {name: 'MonitorServicePage', path: 'monitor/service', component: MonitorServicePage, options: {title: 'Serviço'}},
  {name: 'MonitorPaperclipPage', path: 'monitor/paperclip', component: MonitorPaperclipPage, options: {title: 'Paperclip'}},
];

export {MonitorCompaniesPage};
export default monitorRoutes;
