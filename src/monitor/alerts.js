// Labels for the alert records written by api-monitor (src/Alert/AlertDispatcher.php::deliver):
// {at, event, to: "channel:<code>" | "ai:<code>", monitor, result, error?}.
// Internal codes never reach the screen untranslated; unknown codes fall back to the raw value.

export const ALERT_EVENTS = {
  down: 'queda',
  up: 'recuperação',
  condition: 'aviso de limite',
  condition_end: 'limite normalizado',
};

// [label, color key in ui.colors]
export const ALERT_RESULTS = {
  sent: ['enviado', 'up'],
  failed: ['falhou', 'down'],
  rate_limited: ['limitado (anti-spam)', 'warning'],
  circuit_open: ['canal pausado (circuito aberto)', 'unknown'],
};

export const CHANNEL_TYPES = {email: 'E-mail', telegram: 'Telegram', whatsapp: 'WhatsApp'};

export const alertEvent = event => ALERT_EVENTS[event] || String(event || '—');

export const alertResult = result => ALERT_RESULTS[result] || [String(result || '—'), 'unknown'];

/**
 * Readable destination. `settings` is the optional GET /monitor/companies/{id}/settings payload;
 * without it (e.g. user without admin access) the channel code is shown with a generic prefix.
 */
export const alertTarget = (to, settings) => {
  const [kind, ...rest] = String(to || '').split(':');
  const code = rest.join(':');
  if (kind === 'ai') {
    const ai = (settings?.ais || []).find(x => x.code === code);
    return `Webhook IA${ai?.name ? ` (${ai.name})` : code ? ` (${code})` : ''}`;
  }
  if (kind === 'channel') {
    const channel = (settings?.channels || []).find(x => x.code === code);
    if (!channel) return code ? `Canal ${code}` : 'Canal';
    const type = CHANNEL_TYPES[channel.type] || channel.type;
    return channel.name && channel.name !== type ? `${type} (${channel.name})` : type;
  }
  return String(to || '—');
};
