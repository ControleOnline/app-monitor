import React, {useState} from 'react';
import {Pressable, TextInput, View} from 'react-native';
import {api} from './api';
import {Badge, Button, Card, colors, ErrorBox, Form, Loading, Notice, Page, Row, s, T, Tabs} from './ui';
import {IncidentList, ServiceDetail, ServiceList, UnmonitoredList, useLoad} from './ServiceScreens';
import {CompanySettings, PaperclipSettings} from './SettingsScreens';

/**
 * C3PO pages of the app (app type MONITOR): routes of the community app, so login (ui-login), layout and
 * menus (ui-layout), session and API client (ui-common) are the CO ones. Access comes from the people links
 * (api-monitor /monitor/me); the people of a company are managed in the employee pages (ui-employee).
 */
const useMe = () => useLoad('/monitor/me');

const NoAccess = ({error}) => (
  <Page>
    <ErrorBox error={error?.status === 403 ? 'Seu usuário não tem vínculo com nenhuma empresa monitorada. Peça a um administrador.' : error} />
  </Page>
);

export function MonitorCompaniesPage({navigation}) {
  const me = useMe();
  const [q, setQ] = useState('');
  const {data, error, reload} = useLoad(`/monitor/companies?q=${encodeURIComponent(q)}`, [q]);
  const [editing, setEditing] = useState(null);
  const [token, setToken] = useState(null);
  if (me.error) return <NoAccess error={me.error} />;
  if (!me.data) return <Page><Loading /></Page>;
  const admin = me.data.can.administer_companies;
  const save = async values => {
    if (editing === 'new') {
      const r = await api.post('/monitor/companies', values);
      setToken(`Empresa "${r.name}" criada. Token de registro dos agentes (mostrado só agora): ${r.registration_token}`);
    } else {
      await api.put(`/monitor/companies/${editing.id}`, {name: values.name, active: values.active});
    }
    setEditing(null);
    reload();
  };
  return (
    <Page>
      <Card
        title="Empresas monitoradas"
        right={
          <Row>
            {admin ? <Button small kind="ghost" title="Paperclip" onPress={() => navigation.navigate('MonitorPaperclipPage')} /> : null}
            {admin && !editing ? <Button small title="Nova empresa" onPress={() => setEditing('new')} /> : null}
          </Row>
        }>
        <Notice text={token} />
        {error ? <ErrorBox error={error} /> : null}
        {editing ? (
          <Form
            fields={[{name: 'name', label: 'Nome'}, {name: 'slug', label: 'Identificador (slug, fixo depois de criado)', disabled: editing !== 'new'}, editing !== 'new' ? {name: 'active', label: 'Ativa', type: 'bool'} : null]}
            initial={editing === 'new' ? {name: '', slug: ''} : editing}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <View>
            <TextInput style={[s.input, {marginBottom: 8}]} placeholder="Buscar" value={q} onChangeText={setQ} />
            {!data ? <Loading /> : data.items.map(c => (
              <View key={c.id} style={s.tr}>
                <Pressable style={{flex: 3}} onPress={() => navigation.navigate('MonitorCompanyPage', {id: c.id})}><T bold color={colors.primary}>{c.name}</T><T small muted>{c.slug}</T></Pressable>
                <T style={{flex: 2}}>{c.services.total} serviço(s)</T>
                <View style={{flex: 2}}>{c.services.down ? <Badge label={`${c.services.down} fora do ar`} color={colors.down} /> : <Badge label="Tudo no ar" color={colors.up} />}</View>
                <View style={{flex: 1}}>{c.active ? null : <Badge label="Inativa" color={colors.unknown} />}</View>
                {admin ? <Button small kind="ghost" title="Editar" onPress={() => setEditing(c)} /> : null}
              </View>
            ))}
          </View>
        )}
      </Card>
    </Page>
  );
}

export function MonitorCompanyPage({navigation, route}) {
  const id = Number(route?.params?.id);
  const me = useMe();
  const company = useLoad(`/monitor/companies/${id}`, [id]);
  const [tab, setTab] = useState(route?.params?.tab || 'services');
  if (me.error || company.error) return <NoAccess error={me.error || company.error} />;
  if (!me.data || !company.data) return <Page><Loading /></Page>;
  const manage = !!(me.data.companies.find(c => c.id === id) || {}).manage;
  const c = company.data;
  return (
    <Page>
      <Row style={{alignItems: 'center', marginBottom: 8}}>
        <T bold style={{fontSize: 20, flex: 1}}>{c.name}</T>
        {manage ? <Button small kind="ghost" title="Pessoas da empresa" onPress={() => navigation.navigate('EmployeesPage')} /> : null}
      </Row>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          {value: 'services', label: 'Monitorados'},
          {value: 'unmonitored', label: 'Não monitorados'},
          {value: 'incidents', label: 'Incidentes'},
          manage ? {value: 'settings', label: 'Configuração'} : null,
        ]}
      />
      {tab === 'services' ? <ServiceList company={c} onOpen={service => navigation.navigate('MonitorServicePage', {id: c.id, service})} /> : null}
      {tab === 'unmonitored' ? <UnmonitoredList company={c} /> : null}
      {tab === 'incidents' ? <IncidentList company={c} /> : null}
      {tab === 'settings' ? <CompanySettings company={c} /> : null}
    </Page>
  );
}

export function MonitorServicePage({navigation, route}) {
  const id = Number(route?.params?.id);
  const company = useLoad(`/monitor/companies/${id}`, [id]);
  if (company.error) return <NoAccess error={company.error} />;
  if (!company.data) return <Page><Loading /></Page>;
  return (
    <Page>
      <ServiceDetail company={company.data} id={String(route?.params?.service || '')} onBack={() => navigation.navigate('MonitorCompanyPage', {id})} />
    </Page>
  );
}

export function MonitorPaperclipPage() {
  return <Page><PaperclipSettings /></Page>;
}
