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
