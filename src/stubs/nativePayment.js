// The C3PO monitor has no POS terminals: ui-common still imports the Cielo, Getnet and
// InfinitePay SDKs from its print/payment services, so metro resolves them here instead
// of installing the native packages. Any call fails loudly instead of silently succeeding.
const unavailable = name => () => Promise.reject(new Error(`${name} is not available in the C3PO monitor.`));

const nativePayment = new Proxy({}, {
  get: (_target, property) => (property === '__esModule' ? false : unavailable(String(property))),
});

export default nativePayment;
