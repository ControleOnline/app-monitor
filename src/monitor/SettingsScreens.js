import React, {useState} from 'react';
import {View} from 'react-native';
import {api} from './api';
import {Badge, Button, Card, colors, confirmAction, dateTime, ErrorBox, Form, Loading, Notice, Row, s, T} from './ui';
import {useLoad} from './ServiceScreens';

const SECTIONS = {
  monitors: {
    title: 'Serviços avulsos',
    help: 'Serviços da empresa cadastrados no próprio C3PO (não vêm do banco do cliente). URL com caminho /health valida o contrato do healthcheck.',
    describe: m => `${m.url} · ${m.type || 'sem tipo'} · a cada ${m.frequency_minutes} min${m.monitored ? '' : ' · não monitorado'}`,
    fields: isNew => [
      {name: 'code', label: 'Identificador (a-z, 0-9, -)', disabled: !isNew},
      {name: 'name', label: 'Nome'},
      {name: 'url', label: 'URL'},
      {name: 'type', label: 'Tipo', help: 'Ex.: api, site, wiki, n8n, paperclip'},
      {name: 'frequency_minutes', label: 'Frequência (minutos)', type: 'number'},
      {name: 'method', label: 'Método', type: 'select', options: ['GET', 'HEAD', 'POST'].map(v => ({value: v, label: v}))},
      {name: 'timeout', label: 'Timeout (segundos, 1 a 30)', type: 'number'},
      {name: 'expected_status', label: 'Status HTTP esperados (ex.: 200, 301)'},
      {name: 'contract', label: 'Validar o contrato JSON do healthcheck', type: 'bool'},
      {name: 'monitored', label: 'Monitorado', type: 'bool'},
    ],
    blank: {code: '', name: '', url: '', type: '', frequency_minutes: 1, method: 'GET', timeout: 10, expected_status: '200', contract: false, monitored: true, source: 'manual'},
    toForm: m => ({...m, expected_status: (m.expected_status || []).join(', ')}),
  },
  ais: {
    title: 'IAs (webhook)',
    help: 'Recebem os incidentes por webhook assinado (HMAC). O segredo nunca é exibido.',
    describe: a => `${a.webhook_url}${a.enabled ? '' : ' · inativa'}${a.has_secret ? '' : ' · sem segredo'}`,
    fields: isNew => [
      {name: 'code', label: 'Identificador', disabled: !isNew},
      {name: 'name', label: 'Nome'},
      {name: 'webhook_url', label: 'URL do webhook (https)'},
      {name: 'secret', label: isNew ? 'Segredo HMAC (mín. 16)' : 'Segredo HMAC (em branco mantém o atual)', type: 'password'},
      {name: 'enabled', label: 'Ativa', type: 'bool'},
    ],
    blank: {code: '', name: '', webhook_url: '', secret: '', enabled: true},
    toForm: a => ({...a, secret: ''}),
  },
  channels: {
    title: 'Canais de alerta',
    help: 'E-mail, Telegram ou WhatsApp. Tokens e chaves nunca são exibidos; em branco mantém o atual.',
    describe: c => `${c.type} · ${(c.recipients || []).join(', ')}${c.enabled ? '' : ' · inativo'}`,
    fields: isNew => [
      {name: 'code', label: 'Identificador', disabled: !isNew},
      {name: 'type', label: 'Tipo', type: 'select', options: [{value: 'email', label: 'E-mail'}, {value: 'telegram', label: 'Telegram'}, {value: 'whatsapp', label: 'WhatsApp'}]},
      {name: 'name', label: 'Nome'},
      {name: 'recipients', label: 'Destinatários (um por linha)', type: 'textarea', help: 'E-mail; WhatsApp com DDI e DDD; Telegram: chat id'},
      {name: 'bot_token', label: 'Telegram: token do bot', type: 'password'},
      {name: 'provider', label: 'WhatsApp: provedor', type: 'select', options: [{value: 'unofficial', label: 'api-whatsapp (não oficial)'}, {value: 'official', label: 'Cloud API oficial'}]},
      {name: 'server_url', label: 'WhatsApp: URL do servidor'},
      {name: 'origin_number', label: 'WhatsApp: número de origem'},
      {name: 'phone_number_id', label: 'WhatsApp: phone_number_id'},
      {name: 'api_key', label: 'WhatsApp: chave da API', type: 'password'},
      {name: 'enabled', label: 'Ativo', type: 'bool'},
    ],
    blank: {code: '', type: 'email', name: '', recipients: '', enabled: true, provider: 'unofficial'},
    toForm: c => ({...c, recipients: (c.recipients || []).join('\n'), bot_token: '', api_key: ''}),
  },
};

function ItemSection({company, section, items, onChanged}) {
  const spec = SECTIONS[section];
  const [editing, setEditing] = useState(null); // null | 'new' | code
  const base = `/monitor/companies/${company.id}/${section}`;
  const current = editing && editing !== 'new' ? items.find(i => i.code === editing) : null;
  const save = async values => {
    const body = {...values};
    if (editing === 'new') await api.post(base, body); else await api.put(`${base}/${editing}`, body);
    setEditing(null);
    onChanged();
  };
  const remove = async code => {
    if (!confirmAction(`Remover "${code}"?`)) return;
    await api.del(`${base}/${code}`);
    onChanged();
  };
  return (
    <Card title={spec.title} right={!editing ? <Button small title="Adicionar" onPress={() => setEditing('new')} /> : null}>
      <T small muted>{spec.help}</T>
      {editing ? (
        <View style={{marginTop: 12}}>
          <Form key={editing} fields={spec.fields(editing === 'new')} initial={editing === 'new' ? spec.blank : spec.toForm(current)} onSubmit={save} onCancel={() => setEditing(null)} />
        </View>
      ) : items.map(item => (
        <View key={item.code} style={s.tr}>
          <View style={{flex: 2}}><T bold>{item.name || item.code}</T><T small muted>{item.code}</T></View>
          <T style={{flex: 4}} small>{spec.describe(item)}</T>
          <Row><Button small kind="ghost" title="Editar" onPress={() => setEditing(item.code)} /><Button small kind="danger" title="Remover" onPress={() => remove(item.code)} /></Row>
        </View>
      ))}
      {!editing && !items.length ? <T muted>Nenhum cadastrado.</T> : null}
    </Card>
  );
}

function PolicyCard({company, policy, onChanged}) {
  const [saved, setSaved] = useState(null);
  const metrics = Object.entries(policy.health_thresholds);
  const initial = {
    confirm_failures: policy.confirm_failures,
    notify_recovery: policy.notify_recovery,
    min_seconds_between_alerts: policy.min_seconds_between_alerts,
  };
  metrics.forEach(([m, l]) => { initial[`${m}__warning`] = l.warning; initial[`${m}__critical`] = l.critical; });
  const fields = [
    {name: 'confirm_failures', label: 'Falhas seguidas para considerar fora do ar (1 a 10)', type: 'number'},
    {name: 'notify_recovery', label: 'Avisar também quando normalizar', type: 'bool'},
    {name: 'min_seconds_between_alerts', label: 'Intervalo mínimo entre alertas do mesmo serviço (segundos)', type: 'number'},
    ...metrics.flatMap(([m, l]) => [
      {name: `${m}__warning`, label: `${l.label}: atenção (${l.unit})`, type: 'number', help: 'Em branco desliga este aviso.'},
      {name: `${m}__critical`, label: `${l.label}: crítico (${l.unit})`, type: 'number'},
    ]),
  ];
  const save = async values => {
    const health = {};
    metrics.forEach(([m]) => {
      const v = k => (values[`${m}__${k}`] === '' || values[`${m}__${k}`] === null || values[`${m}__${k}`] === undefined ? null : Number(values[`${m}__${k}`]));
      health[m] = {warning: v('warning'), critical: v('critical')};
    });
    await api.put(`/monitor/companies/${company.id}/policy`, {
      confirm_failures: Number(values.confirm_failures),
      notify_recovery: !!values.notify_recovery,
      min_seconds_between_alerts: Number(values.min_seconds_between_alerts),
      health_thresholds: health,
    });
    setSaved('Política salva.');
    onChanged();
  };
  return (
    <Card title="Alertas e limites do servidor (/health)">
      <T small muted>Os limites geram avisos no detalhe do serviço (disco, memória, carga, I/O, logs e idade dos dados). Padrão: limites sugeridos pelo contrato do healthcheck-sdk.</T>
      <Notice text={saved} />
      <Form fields={fields} initial={initial} onSubmit={save} />
    </Card>
  );
}

function RegistrationCard({company, data, onChanged}) {
  const [token, setToken] = useState(null);
  const generate = async () => {
    if (data.has_registration_token && !confirmAction('Gerar um token novo? Os agentes com o token atual deixam de registrar.')) return;
    setToken((await api.post(`/monitor/companies/${company.id}/registration-token`)).registration_token);
    onChanged();
  };
  const remove = async id => {
    if (!confirmAction('Remover este registro? Se o agente continuar ativo, ele se registra de novo.')) return;
    await api.del(`/monitor/companies/${company.id}/registrations/${id}`);
    onChanged();
  };
  return (
    <Card title="Agentes do healthcheck (SDK)" right={<Button small title="Gerar token" onPress={generate} />}>
      <T small muted>O token de registro (POST /monitor/register) é mostrado só uma vez; guarde-o no cofre.</T>
      {token ? <Notice text={`Token novo: ${token}`} /> : null}
      <T small>{data.has_registration_token ? 'Token configurado.' : 'Sem token: agentes não conseguem se registrar.'}</T>
      {data.registrations.map(r => (
        <View key={r.id} style={s.tr}>
          <T style={{flex: 3}} bold>{r.name}</T><T style={{flex: 3}} small muted>{r.url}</T>
          <T style={{flex: 2}} small>{r.version || ''} {r.environment || ''}</T>
          <Button small kind="danger" title="Remover" onPress={() => remove(r.id)} />
        </View>
      ))}
    </Card>
  );
}

function DatabaseCard({company, database, onChanged}) {
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(!database);
  const test = async () => {
    setResult(null);
    try { const r = await api.post(`/monitor/companies/${company.id}/database/test`); setResult(r.message); onChanged(); } catch (e) { setResult(e.message); }
  };
  const save = async values => {
    await api.put(`/monitor/companies/${company.id}/database`, {...values, port: Number(values.port), refresh_minutes: values.refresh_minutes ? Number(values.refresh_minutes) : null});
    setEditing(false);
    onChanged();
  };
  return (
    <Card title="Banco do cliente (multi-tenancy)" right={database && !editing ? <Row><Button small kind="ghost" title="Editar" onPress={() => setEditing(true)} /><Button small title="Testar conexão" onPress={test} /></Row> : null}>
      <Notice text={result} />
      {editing ? (
        <Form
          fields={[
            {name: 'host', label: 'Host MySQL'}, {name: 'port', label: 'Porta', type: 'number'}, {name: 'db_name', label: 'Banco'},
            {name: 'username', label: 'Usuário', help: 'Recomendado: usuário só leitura (GRANT SELECT).'},
            {name: 'password', label: database ? 'Senha (em branco mantém a atual)' : 'Senha', type: 'password'},
            {name: 'url_template', label: 'URL de check', help: '{app_host} vira o domínio de cada tenancy; api.* na raiz do host é checada em /health.'},
            {name: 'refresh_minutes', label: 'Atualizar a lista a cada (minutos)', type: 'number', help: 'Em branco: padrão do servidor (60 min). Os checks seguem a frequência de cada tenancy.'},
            {name: 'only_installed', label: 'Só tenancies instaladas', type: 'bool'},
          ]}
          initial={database ? {...database, password: ''} : {host: '', port: 3306, db_name: '', username: '', password: '', url_template: 'https://{app_host}/', refresh_minutes: null, only_installed: true}}
          onSubmit={save}
          onCancel={database ? () => setEditing(false) : undefined}
        />
      ) : (
        <View>
          <T>{database.username}@{database.host}:{database.port}/{database.db_name} · {database.url_template}</T>
          <T small muted>Lista atualizada a cada {database.refresh_minutes || 60} min · último teste: {dateTime(database.last_test_at)} {database.last_test_ok === false ? `(falhou: ${database.last_error})` : database.last_test_ok ? '(ok)' : ''}</T>
          <T small muted>Serviços lidos em {dateTime(database.services_cached_at)}: {database.services.length}</T>
          {database.services.map(sv => (
            <View key={sv.id} style={s.tr}>
              <T style={{flex: 3}}>{sv.name}</T><T style={{flex: 1}}>{sv.type || '—'}</T><T style={{flex: 1}}>a cada {sv.frequency_minutes} min</T>
              <View style={{flex: 1}}><Badge label={sv.monitored ? 'Monitorado' : 'Não monitorado'} color={sv.monitored ? colors.up : colors.unknown} /></View>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

export function CompanySettings({company}) {
  const {data, error, reload} = useLoad(`/monitor/companies/${company.id}/settings`);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  return (
    <View>
      {!data.encryption_ready ? <ErrorBox error="MONITOR_SECRET_KEY não configurada no servidor: segredos não podem ser guardados." /> : null}
      <ItemSection company={company} section="monitors" items={data.monitors} onChanged={reload} />
      <PolicyCard company={company} policy={data.policy} onChanged={reload} />
      <ItemSection company={company} section="channels" items={data.channels} onChanged={reload} />
      <ItemSection company={company} section="ais" items={data.ais} onChanged={reload} />
      <RegistrationCard company={company} data={data} onChanged={reload} />
      <DatabaseCard company={company} database={data.database} onChanged={reload} />
    </View>
  );
}

export function PaperclipSettings() {
  const {data, error, reload} = useLoad('/monitor/settings/paperclip');
  const [message, setMessage] = useState(null);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const save = async values => {
    const r = await api.put('/monitor/settings/paperclip', values);
    setMessage(r.message);
    reload();
  };
  const test = async () => {
    try { const r = await api.post('/monitor/settings/paperclip/test'); setMessage(r.message); } catch (e) { setMessage(e.message); }
    reload();
  };
  return (
    <View>
      <Card title="Paperclip" right={<Button small kind="ghost" title="Testar conexão" onPress={test} />}>
        <T small muted>Cada serviço fora do ar abre uma issue para o agente responsável; ao normalizar, o C3PO comenta na issue.</T>
        <Notice text={message} />
        {data.list_error ? <ErrorBox error={`Não foi possível ler empresas/agentes: ${data.list_error}`} /> : null}
        <T small>Último teste: {dateTime(data.last_test_at)} {data.last_test_ok ? '(ok)' : data.last_error ? `(${data.last_error})` : ''} · {data.ready ? <Badge label="Pronto" color={colors.up} /> : <Badge label="Incompleto" color={colors.warning} />}</T>
        <Form
          key={`${data.company_id}-${data.agent_id}`}
          fields={[
            {name: 'base_url', label: 'URL base do Paperclip'},
            {name: 'api_key', label: data.has_api_key ? 'Credencial de API (em branco mantém a atual)' : 'Credencial de API', type: 'password', help: 'Chave de board (CLI) ou de agente; veja a wiki do api-monitor.'},
            data.companies.length ? {name: 'company_id', label: 'Empresa', type: 'select', options: data.companies.map(c => ({value: c.id, label: c.name}))} : null,
            data.agents.length ? {name: 'agent_id', label: 'Agente responsável', type: 'select', options: data.agents.map(a => ({value: a.id, label: a.name}))} : null,
            {name: 'enabled', label: 'Abrir issues de incidentes', type: 'bool'},
          ]}
          initial={{base_url: data.base_url, api_key: '', company_id: data.company_id, agent_id: data.agent_id, enabled: data.enabled}}
          onSubmit={save}
        />
      </Card>
    </View>
  );
}
