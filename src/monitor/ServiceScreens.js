import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, StyleSheet, useWindowDimensions, View} from 'react-native';
import {useStore} from '@store';
import {api} from './api';
import {alertEvent, alertResult, alertTarget} from './alerts';
import {Badge, bytes, Button, Card, colors, dateTime, ErrorBox, Loading, num, Row, s, StatusBadge, T} from './ui';

const useLoad = (path, deps = []) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const reload = useCallback(() => {
    setError(null);
    return api.get(path).then(setData, setError);
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); }, [reload, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return {data, error, reload};
};
export {useLoad};

const LEVEL = {critical: ['Crítico', colors.down], warning: ['Atenção', colors.warning]};
const WarningBadge = ({level, count}) => (level ? <Badge label={`${LEVEL[level][0]}${count > 1 ? ` (${count})` : ''}`} color={LEVEL[level][1]} /> : null);

export function ServiceList({company, onOpen}) {
  const {data, error, reload} = useLoad(`/monitor/companies/${company.id}/services`);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  return (
    <Card title={`Serviços monitorados (${data.items.length})`} right={<Button small kind="ghost" title="Atualizar" onPress={reload} />}>
      <View style={s.tr}>
        <T style={[s.th, {flex: 1}]}>Status</T><T style={[s.th, {flex: 3}]}>Serviço</T><T style={[s.th, {flex: 1}]}>Tipo</T>
        <T style={[s.th, {flex: 1}]}>Frequência</T><T style={[s.th, {flex: 2}]}>Último check</T><T style={[s.th, {flex: 1}]}>Resposta</T><T style={[s.th, {flex: 1}]}>Servidor</T>
      </View>
      {data.items.map(item => (
        <Pressable key={item.id} onPress={() => onOpen(item.id)} style={s.tr}>
          <View style={{flex: 1}}><StatusBadge status={item.status} /></View>
          <View style={{flex: 3}}>
            <T bold>{item.name}</T>
            {item.error ? <T small color={colors.down}>{item.error}{item.http_status ? ` (HTTP ${item.http_status})` : ''}</T> : null}
          </View>
          <T style={{flex: 1}}>{item.type || '—'}</T>
          <T style={{flex: 1}}>a cada {item.frequency_minutes} min</T>
          <T style={{flex: 2}} small>{dateTime(item.last_check_at)}</T>
          <T style={{flex: 1}}>{item.response_ms !== null && item.response_ms !== undefined ? `${item.response_ms} ms` : '—'}</T>
          <View style={{flex: 1}}>{item.warning_level ? <WarningBadge level={item.warning_level} count={item.warnings} /> : <T muted small>{item.contract ? 'OK' : '—'}</T>}</View>
        </Pressable>
      ))}
      {!data.items.length ? <T muted>Nenhum serviço checado ainda.</T> : null}
    </Card>
  );
}

export function UnmonitoredList({company}) {
  const {data, error} = useLoad(`/monitor/companies/${company.id}/services?tab=unmonitored`);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  return (
    <Card title={`Não monitorados (${data.items.length})`}>
      <T muted small>Tenancies com monitored = 0 no banco do cliente: listadas, mas nunca checadas.</T>
      {data.items.map(item => (
        <View key={item.id} style={s.tr}>
          <T style={{flex: 3}} bold>{item.name}</T>
          <T style={{flex: 3}} small muted>{item.url}</T>
          <T style={{flex: 1}}>{item.type || '—'}</T>
          <T style={{flex: 1}}>a cada {item.frequency_minutes} min</T>
        </View>
      ))}
    </Card>
  );
}

const Metric = ({label, value, warning}) => (
  <View style={{width: 220, marginBottom: 10}}>
    <T small muted>{label}</T>
    <T bold color={warning ? LEVEL[warning.level][1] : undefined}>{value}{warning ? ` · ${LEVEL[warning.level][0]} (limite ${warning.limit}${warning.unit === 'bytes' ? ' B' : warning.unit})` : ''}</T>
  </View>
);

function ServerDetails({service}) {
  const h = service.health;
  if (!h) {
    return (
      <Card title="Servidor">
        <T muted>{service.contract ? 'Sem dados do /health ainda.' : 'Este serviço não usa o contrato do healthcheck (/health): sem dados do servidor.'}</T>
      </Card>
    );
  }
  const w = Object.fromEntries((service.warnings || []).filter(x => !x.item).map(x => [x.metric, x]));
  const age = h.collected_age_seconds;
  return (
    <Card title="Servidor" right={h.contract ? <T small muted>contrato {h.contract}</T> : null}>
      {(service.warnings || []).length ? (
        <View style={{marginBottom: 12}}>
          {service.warnings.map(x => (
            <T key={x.metric + (x.item || '')} color={LEVEL[x.level][1]}>
              ● {x.label}{x.item ? ` (${x.item})` : ''}: {x.unit === 'bytes' ? bytes(x.value) : `${x.value}${x.unit}`} — {LEVEL[x.level][0]}
            </T>
          ))}
        </View>
      ) : <T color={colors.up} style={{marginBottom: 12}}>Nenhum aviso.</T>}
      <Row style={{flexWrap: 'wrap'}}>
        <Metric label="Sistema" value={h.host?.os || 'não informado'} />
        <Metric label="Ligado há" value={h.host?.uptime_seconds ? `${Math.floor(h.host.uptime_seconds / 86400)} dias` : 'não informado'} />
        <Metric label="Dados coletados em" value={dateTime(h.collected_at)} />
        <Metric label="Idade dos dados" value={num(age, ' s')} warning={w.collected_age_seconds} />
        <Metric label="Disco usado" value={num(h.disk?.used_percent, '%')} warning={w.disk_used_percent} />
        <Metric label="Disco livre / total" value={`${bytes(h.disk?.free_bytes)} / ${bytes(h.disk?.total_bytes)}`} />
        <Metric label="I/O leitura / escrita" value={`${bytes(h.disk?.read_bytes_per_second)}/s / ${bytes(h.disk?.write_bytes_per_second)}/s`} />
        <Metric label="Disco ocupado (busy)" value={num(h.disk?.busy_percent, '%')} />
        <Metric label="Memória usada" value={num(h.memory?.system_used_percent, '%')} warning={w.memory_used_percent} />
        <Metric label="Memória total / disponível" value={`${bytes(h.memory?.system_total_bytes)} / ${bytes(h.memory?.system_available_bytes)}`} />
        <Metric label="Swap usada" value={bytes(h.memory?.swap_used_bytes)} />
        <Metric label="Carga da CPU" value={num(h.cpu?.load_percent, '%')} warning={w.cpu_load_percent} />
        <Metric label="Load 1 / 5 / 15 min" value={`${num(h.cpu?.load_1m)} / ${num(h.cpu?.load_5m)} / ${num(h.cpu?.load_15m)}`} />
        <Metric label="Espera de I/O" value={num(h.cpu?.iowait_percent, '%')} warning={w.cpu_iowait_percent} />
        <Metric label="Núcleos" value={num(h.cpu?.cores)} />
        <Metric label="Logs (total)" value={bytes(h.logs?.total_bytes)} />
      </Row>
      {h.logs?.items ? Object.entries(h.logs.items).map(([name, item]) => (
        <T key={name} small>Log {name}: {bytes(item.bytes)} em {num(item.files)} arquivo(s), maior {bytes(item.largest_file_bytes)}{item.truncated ? ' (contagem parcial)' : ''}</T>
      )) : null}
    </Card>
  );
}

// Channel/AI names live in the company settings; that endpoint requires admin access, so a
// failure only degrades the destination label to the channel code.
const useAlertTargets = (company, enabled) => {
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    api.get(`/monitor/companies/${company.id}/settings`).then(r => alive && setSettings(r), () => {});
    return () => { alive = false; };
  }, [company.id, enabled]);
  return settings;
};

function AlertList({company, alerts}) {
  const settings = useAlertTargets(company, alerts.length > 0);
  return (
    <Card title="Alertas">
      {alerts.map((a, i) => {
        const [label, color] = alertResult(a.result);
        return (
          <View key={i} style={[s.tr, {flexWrap: 'wrap', gap: 6}]}>
            <Badge label={label} color={colors[color]} />
            <T small>{dateTime(a.at)}</T>
            <T small bold>{alertEvent(a.event)}</T>
            <T small>→ {alertTarget(a.to, settings)}</T>
            {a.monitor ? <T small muted>· via {a.monitor}</T> : null}
            {a.error ? <T small color={colors.down} style={{width: '100%'}}>{a.error}</T> : null}
          </View>
        );
      })}
      {!alerts.length ? <T muted>Nenhum alerta enviado.</T> : null}
    </Card>
  );
}

// Publication on the public status page; only super-admins change it (default: internal).
// Texts come from the translate store (store "monitor") and colors from the theme store, never
// from the fixed palette of ./ui.
const tt = (type, key) => global.t?.t('monitor', type, key);
const VISIBILITY_KEYS = [
  ['title', 'status_page'], ['label', 'public'], ['label', 'internal'], ['button', 'make_public'],
  ['button', 'make_internal'], ['button', 'cancel'], ['button', 'saving'], ['message', 'confirm_make_public'],
  ['message', 'service_public_help'], ['message', 'service_internal_help'], ['message', 'visibility_save_error'],
];

function VisibilityCard({company, service, onSaved}) {
  const me = useLoad('/monitor/me');
  const {colors: theme} = useStore('theme').getters;
  // Subscribing to the translate store re-renders the card when the catalog arrives; without it a
  // cold session kept the humanized English fallback until some unrelated re-render (QA, #29).
  useStore('translate');
  // Ask for every key on mount so confirmation/saving/error texts are loaded before the first click.
  VISIBILITY_KEYS.forEach(([type, key]) => tt(type, key));
  const {width} = useWindowDimensions();
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // Hidden while /monitor/me loads and for non-super-admins (prototype state "Sem super-admin").
  if (!me.data?.super_admin) return null;
  const phone = width < 600;
  const isPublic = service.visibility === 'public';
  const save = async visibility => {
    setSaving(true);
    setError(false);
    try {
      await api.put(`/monitor/companies/${company.id}/services/${encodeURIComponent(service.id)}/visibility`, {visibility});
      setConfirming(false);
      await onSaved();
    } catch (e) {
      // The badge keeps the previous value because `service` is only reloaded on success.
      setError(true);
    }
    setSaving(false);
  };
  // Making public exposes the service on the public site, so it asks first; making internal is the safe path.
  const onToggle = () => (isPublic ? save('internal') : setConfirming(true));
  const action = (title, onPress, primary) => (
    <Pressable
      accessibilityRole="button"
      disabled={saving}
      onPress={onPress}
      style={({pressed}) => [
        vs.btn,
        phone && vs.btnPhone,
        {borderColor: theme?.cardBorder, backgroundColor: primary ? theme?.primary : 'transparent'},
        (saving || pressed) && {opacity: 0.6},
      ]}>
      <T bold color={primary ? theme?.buttonText : theme?.cardText}>{title}</T>
    </Pressable>
  );
  const badge = (
    <View style={[vs.badge, {borderColor: isPublic ? theme?.primary : theme?.cardBorder, backgroundColor: isPublic ? theme?.primary : 'transparent'}]}>
      <T small bold color={isPublic ? theme?.buttonText : theme?.textSecondary}>{tt('label', isPublic ? 'public' : 'internal')}</T>
    </View>
  );
  const toggleTitle = saving ? tt('button', 'saving') : tt('button', isPublic ? 'make_internal' : 'make_public');
  return (
    <Card title={tt('title', 'status_page')} right={badge} style={{backgroundColor: theme?.cardBackground, borderColor: theme?.cardBorder}}>
      {confirming ? (
        <View>
          <T color={theme?.cardText}>{tt('message', 'confirm_make_public')}</T>
          <Row style={[vs.actions, phone && vs.actionsPhone]}>
            {action(tt('button', 'cancel'), () => setConfirming(false), false)}
            {action(saving ? tt('button', 'saving') : tt('button', 'make_public'), () => save('public'), true)}
          </Row>
        </View>
      ) : (
        <View style={phone ? null : vs.inline}>
          <T color={theme?.cardText} style={phone ? null : {flex: 1}}>{tt('message', isPublic ? 'service_public_help' : 'service_internal_help')}</T>
          <View style={phone ? vs.actionsPhone : null}>{action(toggleTitle, onToggle, false)}</View>
        </View>
      )}
      {error ? <T small color={theme?.error} style={{marginTop: 8}}>{tt('message', 'visibility_save_error')}</T> : null}
    </Card>
  );
}

const vs = StyleSheet.create({
  badge: {borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2},
  inline: {flexDirection: 'row', alignItems: 'center', gap: 12},
  actions: {marginTop: 12, gap: 8, justifyContent: 'flex-end'},
  actionsPhone: {marginTop: 12},
  btn: {borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, minHeight: 36, alignItems: 'center', justifyContent: 'center'},
  btnPhone: {flex: 1, minHeight: 44},
});

export function ServiceDetail({company, id, onBack}) {
  const {data, error, reload} = useLoad(`/monitor/companies/${company.id}/services/${encodeURIComponent(id)}`);
  const [check, setCheck] = useState(null);
  const [checking, setChecking] = useState(false);
  const runCheck = async () => {
    setChecking(true);
    try { setCheck(await api.post(`/monitor/companies/${company.id}/services/${encodeURIComponent(id)}/check`)); } catch (e) { setCheck({error: e.message}); }
    setChecking(false);
  };
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  return (
    <View>
      <Row style={{alignItems: 'center', marginBottom: 12, flexWrap: 'wrap'}}>
        <Button kind="ghost" small title="← Serviços" onPress={onBack} />
        <T bold style={{fontSize: 20, marginRight: 8}}>{data.name}</T>
        <StatusBadge status={data.status} />
      </Row>
      <ServerDetails service={data} />
      <Card title="Serviço" right={<Row><Button small kind="ghost" title="Atualizar" onPress={reload} /><Button small title={checking ? 'Checando…' : 'Checar agora'} onPress={runCheck} disabled={checking} /></Row>}>
        <T>URL: {data.url}</T>
        <T>Tipo: {data.type || 'não informado'} · Frequência: a cada {data.frequency_minutes} min · Método: {data.method}</T>
        <T>Desde: {dateTime(data.since)} · Último check: {dateTime(data.last_check_at)} · Falhas seguidas: {data.failures}</T>
        <T>Último resultado: {data.last_result?.ok ? 'OK' : `falha${data.last_result?.error ? `: ${data.last_result.error}` : ''}`}{data.last_result?.http_status ? ` · HTTP ${data.last_result.http_status}` : ''}{data.last_result?.response_ms !== undefined ? ` · ${data.last_result.response_ms} ms` : ''}</T>
        {check ? <View style={s.notice}><T>Checado agora: {check.error ? check.error : `${check.ok ? 'OK' : `falha: ${check.error || ''}`}${check.http_status ? ` · HTTP ${check.http_status}` : ''} · ${check.response_ms} ms`}</T></View> : null}
        {data.incident ? <T color={colors.warning}>Incidente no Paperclip: {data.incident.issue_identifier || 'pendente'}{data.incident.recovered_at ? ' (normalizado)' : ' (aberto)'}</T> : null}
      </Card>
      <VisibilityCard company={company} service={data} onSaved={reload} />
      <Card title="Histórico">
        {(data.history || []).slice(0, 30).map((h, i) => (
          <T key={i} small color={h.ok ? undefined : colors.down}>{dateTime(h.at)} · {h.ok ? 'OK' : `falha${h.error ? `: ${h.error}` : ''}`}{h.http_status ? ` · HTTP ${h.http_status}` : ''}{h.response_ms !== undefined ? ` · ${h.response_ms} ms` : ''}</T>
        ))}
        {!(data.history || []).length ? <T muted>Sem histórico.</T> : null}
      </Card>
      <AlertList company={company} alerts={data.alerts || []} />
    </View>
  );
}

export function IncidentList({company}) {
  const {data, error} = useLoad(company ? `/monitor/companies/${company.id}/incidents` : '/monitor/settings/paperclip');
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const items = data.items || data.incidents || [];
  return (
    <Card title="Incidentes no Paperclip">
      {items.map(i => (
        <View key={i.key} style={s.tr}>
          <View style={{flex: 1}}><Badge label={i.open ? 'Aberto' : 'Normalizado'} color={i.open ? colors.down : colors.up} /></View>
          <T style={{flex: 2}} bold>{i.id}</T>
          <T style={{flex: 2}}>{i.issue_identifier || (i.last_error ? `falha: ${i.last_error}` : 'pendente')}</T>
          <T style={{flex: 2}} small>{dateTime(i.opened_at ? i.opened_at * 1000 : null)}</T>
          <T style={{flex: 2}} small>{i.recovered_at ? dateTime(i.recovered_at * 1000) : '—'}</T>
        </View>
      ))}
      {!items.length ? <T muted>Nenhum incidente.</T> : null}
    </Card>
  );
}
