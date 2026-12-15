describe('monitor browser paths', () => {
  const load = baseUrl => {
    jest.resetModules()
    process.env.EXPO_BASE_URL = baseUrl
    return require('../../routers/browserPath')
  }

  afterEach(() => {
    delete process.env.EXPO_BASE_URL
  })

  it('keeps internal catalog refresh keys out of shareable URLs', () => {
    const {publicNavigationPath} = load('')
    expect(publicNavigationPath('monitor/company?id=1&catalogResetKey=9#top')).toBe('monitor/company?id=1#top')
    expect(publicNavigationPath('monitor/company?catalogResetKey=9')).toBe('monitor/company')
  })

  it('adds and removes the /admin base path of the C3PO web build', () => {
    const {stripBasePath, withBasePath} = load('/admin/')
    expect(withBasePath('/monitor/service')).toBe('/admin/monitor/service')
    expect(stripBasePath('/admin/monitor/service')).toBe('/monitor/service')
    expect(stripBasePath('/admin')).toBe('/')
    expect(stripBasePath('/other')).toBe('/other')
  })

  it('leaves paths untouched without a base path', () => {
    const {stripBasePath, withBasePath} = load('')
    expect(withBasePath('/monitor')).toBe('/monitor')
    expect(stripBasePath('/monitor')).toBe('/monitor')
  })
})
