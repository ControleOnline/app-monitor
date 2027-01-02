const fs = require('fs');
const path = require('path');

// Contract of app-monitor#29: the status-page visibility card takes texts from the translate
// store and colors from the theme store, never literals or the fixed palette of monitor/ui.js.
const source = fs.readFileSync(path.join(__dirname, '../../monitor/ServiceScreens.js'), 'utf8');
const card = source.slice(source.indexOf('function VisibilityCard'), source.indexOf('export function ServiceDetail'));

describe('VisibilityCard', () => {
  test('uses only translate keys of store monitor for its texts', () => {
    expect(source).toContain("global.t?.t('monitor', type, key)");
    for (const key of [
      "'status_page'", "'make_internal'", "'make_public'", "'service_public_help'", "'service_internal_help'",
      "'public'", "'internal'", "'confirm_make_public'", "'cancel'", "'saving'", "'visibility_save_error'",
    ]) {
      expect(card).toContain(key);
    }
    expect(card).not.toMatch(/Página de status|Tornar (público|interno)|aparece na página|Salvando|Cancelar|Não foi possível/);
  });

  // QA (#29, 3rd pass): a cold session showed the humanized English keys because the card never
  // re-rendered when the catalog arrived. It must subscribe to the translate store before the
  // super-admin early return and ask for every key on mount.
  test('subscribes to the translate store and requests every key on mount', () => {
    const subscribe = card.indexOf("useStore('translate')");
    expect(subscribe).toBeGreaterThan(-1);
    expect(subscribe).toBeLessThan(card.indexOf('if (!me.data?.super_admin) return null;'));
    expect(card.indexOf('VISIBILITY_KEYS.forEach')).toBeLessThan(card.indexOf('if (!me.data?.super_admin) return null;'));
    const keys = source.slice(source.indexOf('const VISIBILITY_KEYS'), source.indexOf('function VisibilityCard'));
    expect((keys.match(/\['(title|label|button|message)', '[a-z_]+'\]/g) || []).length).toBe(11);
  });

  test('uses theme store colors, not the fixed palette', () => {
    expect(card).toContain("useStore('theme').getters");
    expect(card).not.toMatch(/\bcolors\./);
    expect(card).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
  });

  // Design/UX prototype accepted on app-monitor#29: rare setting sits after the "Serviço" card,
  // and only the action that exposes the service (make public) asks for confirmation.
  test('renders after the Serviço card and confirms only when making public', () => {
    const detail = source.slice(source.indexOf('export function ServiceDetail'));
    expect(detail.indexOf('<VisibilityCard')).toBeGreaterThan(detail.indexOf('<Card title="Serviço"'));
    expect(detail.indexOf('<VisibilityCard')).toBeLessThan(detail.indexOf('<Card title="Histórico"'));
    expect(card).toMatch(/isPublic \? save\('internal'\) : setConfirming\(true\)/);
  });
});
