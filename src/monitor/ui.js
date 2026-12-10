import React, {useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View} from 'react-native';

export const colors = {
  bg: '#f4f6f8', card: '#ffffff', text: '#1f2933', muted: '#6b7785', border: '#dde3ea',
  primary: '#1565c0', up: '#2e7d32', down: '#c62828', warning: '#ef6c00', unknown: '#78909c',
};

export const Page = ({children}) => <ScrollView style={s.page} contentContainerStyle={s.pageContent}>{children}</ScrollView>;
export const Card = ({title, right, children, style}) => (
  <View style={[s.card, style]}>
    {title || right ? <View style={s.cardHead}><Text style={s.cardTitle}>{title}</Text>{right}</View> : null}
    {children}
  </View>
);
export const Row = ({children, style}) => <View style={[s.row, style]}>{children}</View>;
export const T = ({children, muted, bold, small, style, color}) => (
  <Text style={[s.text, muted && s.muted, bold && s.bold, small && s.small, color && {color}, style]}>{children}</Text>
);
export const Button = ({title, onPress, kind = 'primary', disabled, small}) => (
  <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={({pressed}) => [s.btn, s[`btn_${kind}`], small && s.btnSmall, (disabled || pressed) && {opacity: 0.6}]}>
    <Text style={[s.btnText, kind === 'link' || kind === 'ghost' ? {color: kind === 'link' ? colors.primary : colors.text} : null]}>{title}</Text>
  </Pressable>
);
export const Badge = ({label, color}) => <View style={[s.badge, {backgroundColor: color}]}><Text style={s.badgeText}>{label}</Text></View>;
export const Loading = () => <View style={{padding: 24}}><ActivityIndicator color={colors.primary} /></View>;
export const ErrorBox = ({error}) => (error ? <View style={s.error}><T color={colors.down}>{String(error.message || error)}</T></View> : null);
export const Notice = ({text}) => (text ? <View style={s.notice}><T>{text}</T></View> : null);

export const Tabs = ({tabs, value, onChange}) => (
  <Row style={s.tabs}>
    {tabs.filter(Boolean).map(t => (
      <Pressable key={t.value} onPress={() => onChange(t.value)} style={[s.tab, value === t.value && s.tabActive]}>
        <Text style={[s.tabText, value === t.value && s.tabTextActive]}>{t.label}</Text>
      </Pressable>
    ))}
  </Row>
);

export const STATUS = {up: ['No ar', colors.up], down: ['Fora do ar', colors.down], unknown: ['Sem dados', colors.unknown]};
export const StatusBadge = ({status}) => {
  const [label, color] = STATUS[status] || STATUS.unknown;
  return <Badge label={label} color={color} />;
};

export const dateTime = value => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString('pt-BR', {timeZone: 'America/Sao_Paulo'});
};
export const bytes = value => {
  if (value === null || value === undefined) return 'não informado';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = Number(value);
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
  return `${v.toFixed(i ? 1 : 0)} ${units[i]}`;
};
export const num = (value, unit = '') => (value === null || value === undefined ? 'não informado' : `${value}${unit}`);

/**
 * Generic form. fields: [{name, label, type: text|password|number|bool|select|textarea, options:[{value,label}], help}]
 */
export function Form({fields, initial, onSubmit, submitLabel = 'Salvar', onCancel}) {
  const [values, setValues] = useState(() => ({...initial}));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (name, value) => setValues(v => ({...v, [name]: value}));
  const submit = async () => {
    setBusy(true); setError(null); setErrors({});
    try {
      await onSubmit(values);
    } catch (e) {
      setErrors(e.errors || {});
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View>
      {fields.filter(Boolean).map(f => {
        const fieldErrors = errors[f.name] || errors[camel(f.name)] || [];
        return (
          <View key={f.name} style={s.field}>
            {f.type === 'bool' ? (
              <Row style={{alignItems: 'center'}}>
                <Switch value={!!values[f.name]} onValueChange={v => set(f.name, v)} />
                <T style={{marginLeft: 8}}>{f.label}</T>
              </Row>
            ) : (
              <>
                <T small muted>{f.label}</T>
                {f.type === 'select' ? (
                  <Row style={{flexWrap: 'wrap'}}>
                    {f.options.map(o => (
                      <Pressable key={String(o.value)} onPress={() => set(f.name, o.value)} style={[s.chip, values[f.name] === o.value && s.chipActive]}>
                        <Text style={[s.chipText, values[f.name] === o.value && {color: '#fff'}]}>{o.label}</Text>
                      </Pressable>
                    ))}
                  </Row>
                ) : (
                  <TextInput
                    style={[s.input, f.type === 'textarea' && {minHeight: 72}]}
                    value={values[f.name] === null || values[f.name] === undefined ? '' : String(values[f.name])}
                    onChangeText={v => set(f.name, f.type === 'number' ? (v === '' ? null : v.replace(/[^0-9.]/g, '')) : v)}
                    secureTextEntry={f.type === 'password'}
                    multiline={f.type === 'textarea'}
                    editable={!f.disabled}
                    placeholder={f.placeholder}
                    autoCapitalize="none"
                  />
                )}
              </>
            )}
            {f.help ? <T small muted>{f.help}</T> : null}
            {fieldErrors.map(m => <T key={m} small color={colors.down}>{m}</T>)}
          </View>
        );
      })}
      {(errors[''] || []).map(m => <T key={m} color={colors.down}>{m}</T>)}
      {error && !Object.keys(errors).length ? <ErrorBox error={error} /> : null}
      <Row style={{marginTop: 8}}>
        <Button title={busy ? 'Salvando…' : submitLabel} onPress={submit} disabled={busy} />
        {onCancel ? <Button title="Cancelar" kind="ghost" onPress={onCancel} /> : null}
      </Row>
    </View>
  );
}

const camel = name => name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

export const confirmAction = message => (typeof window !== 'undefined' && window.confirm ? window.confirm(message) : true);

export const s = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.bg},
  pageContent: {padding: 16, maxWidth: 1200, width: '100%', alignSelf: 'center'},
  card: {backgroundColor: colors.card, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 16},
  cardHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12},
  cardTitle: {fontSize: 17, fontWeight: '600', color: colors.text},
  row: {flexDirection: 'row', gap: 8},
  text: {color: colors.text, fontSize: 14},
  muted: {color: colors.muted},
  bold: {fontWeight: '600'},
  small: {fontSize: 12},
  btn: {paddingVertical: 9, paddingHorizontal: 14, borderRadius: 6, marginRight: 8, marginBottom: 4},
  btnSmall: {paddingVertical: 5, paddingHorizontal: 10},
  btn_primary: {backgroundColor: colors.primary},
  btn_danger: {backgroundColor: colors.down},
  btn_ghost: {backgroundColor: '#e7ebf0'},
  btn_link: {backgroundColor: 'transparent', paddingHorizontal: 4},
  btnText: {color: '#fff', fontWeight: '600'},
  badge: {borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start'},
  badgeText: {color: '#fff', fontSize: 12, fontWeight: '600'},
  error: {backgroundColor: '#fdecea', borderRadius: 6, padding: 10, marginVertical: 8},
  notice: {backgroundColor: '#e8f4fd', borderRadius: 6, padding: 10, marginVertical: 8},
  tabs: {borderBottomWidth: 1, borderColor: colors.border, marginBottom: 16, flexWrap: 'wrap'},
  tab: {paddingVertical: 10, paddingHorizontal: 14},
  tabActive: {borderBottomWidth: 3, borderColor: colors.primary},
  tabText: {color: colors.muted, fontWeight: '600'},
  tabTextActive: {color: colors.primary},
  field: {marginBottom: 12},
  input: {borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, backgroundColor: '#fff', color: colors.text},
  chip: {borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, marginRight: 6, marginTop: 4},
  chipActive: {backgroundColor: colors.primary, borderColor: colors.primary},
  chipText: {color: colors.text, fontSize: 13},
  tr: {flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 8, alignItems: 'center'},
  th: {fontWeight: '600', color: colors.muted, fontSize: 12},
});
