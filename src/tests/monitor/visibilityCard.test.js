const fs = require('fs');
const path = require('path');

// Contract of app-monitor#29: the status-page visibility card takes texts from the translate
// store and colors from the theme store, never literals or the fixed palette of monitor/ui.js.
const source = fs.readFileSync(path.join(__dirname, '../../monitor/ServiceScreens.js'), 'utf8');
const card = source.slice(source.indexOf('function VisibilityCard'), source.indexOf('export function ServiceDetail'));

describe('VisibilityCard', () => {
  test('uses only translate keys of store monitor for its texts', () => {
    expect(source).toContain("global.t?.t('monitor', type, key)");
    for (const key of ["'status_page'", "'make_internal'", "'make_public'", "'service_public_help'", "'service_internal_help'"]) {
      expect(card).toContain(key);
    }
    expect(card).not.toMatch(/Página de status|Tornar (público|interno)|aparece na página/);
  });

  test('uses theme store colors, not the fixed palette', () => {
    expect(card).toContain("useStore('theme').getters");
    expect(card).not.toMatch(/\bcolors\./);
    expect(card).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
  });
});
