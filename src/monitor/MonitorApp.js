import React, {useEffect, useState} from 'react';
import {Pressable, SafeAreaView, TextInput, View} from 'react-native';
import {api} from './api';
import {Badge, Button, Card, colors, ErrorBox, Form, Loading, Notice, Page, Row, s, T, Tabs} from './ui';
import {IncidentList, ServiceDetail, ServiceList, UnmonitoredList, useLoad} from './ServiceScreens';
import {CompanySettings, PaperclipSettings} from './SettingsScreens';

/**
 * C3PO admin (app-monitor, served at /admin): login with the api-community user, companies, services with
 * their server details and warnings, company configuration, users and Settings → Paperclip.
 */
function Login({onLogged}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!username.trim() || !password) { setError('Informe e-mail e senha.'); return; }
    setBusy(true); setError(null);
    try { await api.login(username.trim(), password); onLogged(); } catch (e) { setError(e.status === 401 ? 'E-mail ou senha inválidos.' : e); }
    setBusy(false);
  };
  return (
    <Page>
      <View style={{maxWidth: 380, width: '100%', alignSelf: 'center', marginTop: 60}}>
        <Card title="C3PO · Monitor da Controle Online">
          <T small muted>E-mail</T>
          <TextInput style={[s.input, {marginBottom: 12}]} value={username} onChangeText={setUsername} autoCapitalize="none" keyboardType="email-address" />
          <T small muted>Senha</T>
          <TextInput style={[s.input, {marginBottom: 12}]} value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} />
          <ErrorBox error={error} />
          <Button title={busy ? 'Entrando…' : 'Entrar'} onPress={submit} disabled={busy} />
        </Card>
      </View>
    </Page>
  );
}

function Companies({me, onOpen}) {
  const [q, setQ] = useState('');
  const {data, error, reload} = useLoad(`/monitor/companies?q=${encodeURIComponent(q)}`, [q]);
  const [editing, setEditing] = useState(null);
  const [token, setToken] = useState(null);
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
  if (error) return <ErrorBox error={error} />;
  return (
    <Card title="Empresas" right={me.can.administer_companies && !editing ? <Button small title="Nova empresa" onPress={() => setEditing('new')} /> : null}>
      <Notice text={token} />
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
              <Pressable style={{flex: 3}} onPress={() => onOpen(c)}><T bold color={colors.primary}>{c.name}</T><T small muted>{c.slug}</T></Pressable>
              <T style={{flex: 2}}>{c.services.total} serviço(s)</T>
              <View style={{flex: 2}}>{c.services.down ? <Badge label={`${c.services.down} fora do ar`} color={colors.down} /> : <Badge label="Tudo no ar" color={colors.up} />}</View>
              <View style={{flex: 1}}>{c.active ? null : <Badge label="Inativa" color={colors.unknown} />}</View>
              {me.can.administer_companies ? <Button small kind="ghost" title="Editar" onPress={() => setEditing(c)} /> : null}
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

function Company({me, company, onBack}) {
  const [tab, setTab] = useState('services');
  const [service, setService] = useState(null);
  const canManage = me.can.manage_company;
  return (
    <View>
      <Row style={{alignItems: 'center', marginBottom: 8}}>
        {me.can.administer_companies || me.role === 'system' ? <Button kind="ghost" small title="← Empresas" onPress={onBack} /> : null}
        <T bold style={{fontSize: 20}}>{company.name}</T>
      </Row>
      <Tabs
        value={tab}
        onChange={v => { setTab(v); setService(null); }}
        tabs={[
          {value: 'services', label: 'Monitorados'},
          {value: 'unmonitored', label: 'Não monitorados'},
          {value: 'incidents', label: 'Incidentes'},
          canManage ? {value: 'settings', label: 'Configuração'} : null,
        ]}
      />
      {tab === 'services' && !service ? <ServiceList company={company} onOpen={setService} /> : null}
      {tab === 'services' && service ? <ServiceDetail company={company} id={service} onBack={() => setService(null)} /> : null}
      {tab === 'unmonitored' ? <UnmonitoredList company={company} /> : null}
      {tab === 'incidents' ? <IncidentList company={company} /> : null}
      {tab === 'settings' ? <CompanySettings company={company} /> : null}
    </View>
  );
}

const ROLE_LABEL = {super_admin: 'Super-admin', company_admin: 'Admin da empresa', user: 'Usuário', system: 'Sistema (acesso externo)'};

function Users({me}) {
  const [q, setQ] = useState('');
  const {data, error, reload} = useLoad(`/monitor/users?q=${encodeURIComponent(q)}`, [q]);
  const companies = useLoad('/monitor/companies');
  const [editing, setEditing] = useState(null);
  const roles = me.can.administer_companies ? ['user', 'company_admin', 'super_admin', 'system'] : ['user', 'company_admin'];
  const save = async values => {
    const body = {name: values.name, role: values.role, active: values.active, password: values.password || undefined};
    if (me.can.administer_companies) body.company = values.company || null;
    if (editing === 'new') await api.post('/monitor/users', {...body, email: values.email, password: values.password});
    else await api.put(`/monitor/users/${editing.id}`, body);
    setEditing(null);
    reload();
  };
  if (error) return <ErrorBox error={error} />;
  return (
    <Card title="Usuários" right={!editing ? <Button small title="Novo usuário" onPress={() => setEditing('new')} /> : null}>
      <T small muted>O login é o e-mail e a senha do usuário no api-community (o mesmo do /token e do MCP).</T>
      {editing ? (
        <Form
          fields={[
            {name: 'name', label: 'Nome'},
            {name: 'email', label: 'E-mail (login)', disabled: editing !== 'new'},
            {name: 'password', label: editing === 'new' ? 'Senha (mín. 8)' : 'Nova senha (em branco mantém)', type: 'password'},
            {name: 'role', label: 'Papel', type: 'select', options: roles.map(r => ({value: r, label: ROLE_LABEL[r]}))},
            me.can.administer_companies ? {name: 'company', label: 'Empresa', type: 'select', options: [{value: null, label: 'Nenhuma (super-admin/sistema)'}, ...((companies.data && companies.data.items) || []).map(c => ({value: c.id, label: c.name}))]} : null,
            {name: 'active', label: 'Ativo', type: 'bool'},
          ]}
          initial={editing === 'new' ? {name: '', email: '', password: '', role: 'user', company: me.company ? me.company.id : null, active: true} : {...editing, password: '', company: editing.company ? editing.company.id : null}}
          onSubmit={save}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <View>
          <TextInput style={[s.input, {marginBottom: 8}]} placeholder="Buscar" value={q} onChangeText={setQ} />
          {!data ? <Loading /> : data.items.map(u => (
            <View key={u.id} style={s.tr}>
              <View style={{flex: 3}}><T bold>{u.name}</T><T small muted>{u.email}</T></View>
              <T style={{flex: 2}}>{ROLE_LABEL[u.role] || u.role}</T>
              <T style={{flex: 2}}>{u.company ? u.company.name : '—'}</T>
              <View style={{flex: 1}}>{u.active ? null : <Badge label="Inativo" color={colors.unknown} />}</View>
              <Button small kind="ghost" title="Editar" onPress={() => setEditing(u)} />
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

export default function MonitorApp() {
  const [me, setMe] = useState(null);
  const [state, setState] = useState(api.hasSession() ? 'loading' : 'login');
  const [error, setError] = useState(null);
  const [view, setView] = useState('companies');
  const [company, setCompany] = useState(null);

  const loadMe = async () => {
    setState('loading'); setError(null);
    try {
      const data = await api.get('/monitor/me');
      setMe(data);
      if (!data.can.administer_companies && data.role !== 'system' && data.company) setCompany(data.company);
      setState('ready');
    } catch (e) {
      if (e.status === 401) { setState('login'); return; }
      setError(e.status === 403 ? 'Seu usuário não tem acesso ao monitor. Peça a um administrador.' : e);
      setState('error');
    }
  };
  useEffect(() => { if (state === 'loading') loadMe(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const logout = () => { api.logout(); setMe(null); setCompany(null); setState('login'); };

  if (state === 'login') return <Login onLogged={loadMe} />;
  if (state === 'loading') return <Page><Loading /></Page>;
  if (state === 'error') return <Page><ErrorBox error={error} /><Button title="Sair" kind="ghost" onPress={logout} /></Page>;

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: colors.bg}}>
      <View style={{backgroundColor: '#0d47a1', paddingHorizontal: 16, paddingVertical: 10}}>
        <Row style={{alignItems: 'center', flexWrap: 'wrap', maxWidth: 1200, width: '100%', alignSelf: 'center'}}>
          <T bold color="#fff" style={{fontSize: 18, marginRight: 16}}>C3PO</T>
          <Button kind="link" title={me.can.administer_companies || me.role === 'system' ? 'Empresas' : 'Serviços'} onPress={() => { setView('companies'); if (me.can.administer_companies || me.role === 'system') setCompany(null); }} />
          {me.can.manage_users ? <Button kind="link" title="Usuários" onPress={() => setView('users')} /> : null}
          {me.can.settings ? <Button kind="link" title="Configurações" onPress={() => setView('settings')} /> : null}
          <View style={{flex: 1}} />
          <T color="#fff" small style={{marginRight: 8}}>{me.name} · {ROLE_LABEL[me.role]}</T>
          <Button kind="ghost" small title="Sair" onPress={logout} />
        </Row>
      </View>
      <Page>
        {view === 'companies' && !company ? <Companies me={me} onOpen={setCompany} /> : null}
        {view === 'companies' && company ? <Company me={me} company={company} onBack={() => setCompany(null)} /> : null}
        {view === 'users' ? <Users me={me} /> : null}
        {view === 'settings' ? <PaperclipSettings /> : null}
      </Page>
    </SafeAreaView>
  );
}
