import {alertEvent, alertResult, alertTarget} from '../../monitor/alerts';

const settings = {
  channels: [
    {code: 'ops-tg', type: 'telegram', name: 'Plantão'},
    {code: 'mail', type: 'email', name: 'E-mail'},
  ],
  ais: [{code: 'claude', name: 'Investigador'}],
};

describe('monitor alert labels', () => {
  test('translates events to pt-BR with raw fallback', () => {
    expect(alertEvent('down')).toBe('queda');
    expect(alertEvent('up')).toBe('recuperação');
    expect(alertEvent('condition')).toBe('aviso de limite');
    expect(alertEvent('condition_end')).toBe('limite normalizado');
    expect(alertEvent('novo')).toBe('novo');
    expect(alertEvent(undefined)).toBe('—');
  });

  test('translates results with badge color', () => {
    expect(alertResult('sent')).toEqual(['enviado', 'up']);
    expect(alertResult('failed')).toEqual(['falhou', 'down']);
    expect(alertResult('rate_limited')).toEqual(['limitado (anti-spam)', 'warning']);
    expect(alertResult('circuit_open')).toEqual(['canal pausado (circuito aberto)', 'unknown']);
    expect(alertResult('x')).toEqual(['x', 'unknown']);
  });

  test('resolves destination names from settings', () => {
    expect(alertTarget('channel:ops-tg', settings)).toBe('Telegram (Plantão)');
    expect(alertTarget('channel:mail', settings)).toBe('E-mail');
    expect(alertTarget('ai:claude', settings)).toBe('Webhook IA (Investigador)');
  });

  test('falls back without settings access', () => {
    expect(alertTarget('channel:ops-tg', null)).toBe('Canal ops-tg');
    expect(alertTarget('ai:claude', null)).toBe('Webhook IA (claude)');
    expect(alertTarget('weird', null)).toBe('weird');
  });
});
