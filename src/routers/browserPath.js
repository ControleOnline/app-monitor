const PRODUCT_DETAILS_TAB_PATH_REGEX =
  /^\/?product-details\/([^/?#]+)\/(?:Dados|Fornecedores|Insumos|Grupos|Estoque|Vendas)([?#].*)?$/i
const LEGACY_SHOP_PRODUCT_PATH_REGEX =
  /^\/?product\/([^/?#]+)\/details([?#].*)?$/i

export const normalizeProductDetailsTabPath = path => {
  const normalizedPath = String(path || '')
  const productDetailsTabMatch = normalizedPath.match(PRODUCT_DETAILS_TAB_PATH_REGEX)

  if (productDetailsTabMatch?.[1]) {
    return `product-details/${productDetailsTabMatch[1]}${productDetailsTabMatch[2] || ''}`
  }

  const legacyShopProductMatch = normalizedPath.match(LEGACY_SHOP_PRODUCT_PATH_REGEX)

  if (legacyShopProductMatch?.[1]) {
    return `shop/product/${legacyShopProductMatch[1]}${legacyShopProductMatch[2] || ''}`
  }

  return normalizedPath
}

export const getCurrentBrowserPath = currentWindow => {
  const location = currentWindow?.location

  if (!location || typeof location.pathname !== 'string') {
    return null
  }

  return `${location.pathname}${location.search || ''}${location.hash || ''}`
}

export const normalizeInitialBrowserPath = currentWindow => {
  const currentPath = getCurrentBrowserPath(currentWindow)

  if (!currentPath) {
    return false
  }

  const normalizedPath = normalizeProductDetailsTabPath(currentPath)
  const nextPath = normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`

  if (nextPath === currentPath) {
    return false
  }

  const history = currentWindow?.history

  if (typeof history?.replaceState !== 'function') {
    return false
  }

  // Native runtimes may expose window without browser navigation primitives.
  history.replaceState(history.state, '', nextPath)
  return true
}

// Internal catalog refresh signals stay in navigation state, outside shareable URLs.
export const publicNavigationPath = path => {
  const hashIndex = path.indexOf('#')
  const address = hashIndex < 0 ? path : path.slice(0, hashIndex)
  const fragment = hashIndex < 0 ? '' : path.slice(hashIndex)
  const queryIndex = address.indexOf('?')
  if (queryIndex < 0) return path

  const query = address.slice(queryIndex + 1).split('&')
    .filter(part => part.split('=')[0] !== 'catalogResetKey')
    .join('&')
  return `${address.slice(0, queryIndex)}${query ? `?${query}` : ''}${fragment}`
}

// Web builds served under a sub path (expo experiments.baseUrl, e.g. the C3PO admin at /admin): navigation
// paths stay root-relative and the base path is added to and removed from the address bar.
export const BASE_PATH = String(process.env.EXPO_BASE_URL || '').replace(/\/+$/, '')

export const stripBasePath = path => {
  const value = String(path || '')
  if (!BASE_PATH) return value
  if (value === BASE_PATH || value === `${BASE_PATH}/`) return '/'
  return value.startsWith(`${BASE_PATH}/`) || value.startsWith(`${BASE_PATH}?`) ? value.slice(BASE_PATH.length) : value
}

export const withBasePath = path => {
  if (!BASE_PATH) return path
  const value = String(path || '/')
  return `${BASE_PATH}${value.startsWith('/') ? '' : '/'}${value}`
}
