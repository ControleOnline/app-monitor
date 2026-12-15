import * as actions from '@controleonline/ui-default/src/store/default/actions';
import * as getters from '@controleonline/ui-default/src/store/default/getters';
import mutations from '@controleonline/ui-default/src/store/default/mutations';

// ui-common's DefaultProvider and ui-layout's DefaultLayout always mount the POS/shop
// services (payment types, remote checkout, catalog cache, delivery queue). Their stores
// live in ui-financial, ui-orders, ui-products and ui-logistic, which the C3PO monitor
// does not install, so the monitor registers empty generic stores under the same names.
const hostServiceStore = resourceEndpoint => ({
  namespaced: true,
  state: {
    item: {},
    items: [],
    resourceEndpoint,
    isLoading: false,
    isSaving: false,
    error: '',
    violations: null,
    totalItems: 0,
    messages: [],
    message: {},
    summary: {},
    filters: {},
    columns: [],
  },
  actions,
  getters,
  mutations,
});

export default {
  cart: hostServiceStore('carts'),
  delivery_orders: hostServiceStore('orders'),
  invoice: hostServiceStore('invoices'),
  order_invoices: hostServiceStore('order_invoices'),
  order_products: hostServiceStore('order_products'),
  orders: hostServiceStore('orders'),
  products: hostServiceStore('products'),
  walletPaymentType: hostServiceStore('wallet_payment_types'),
};
