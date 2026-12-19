// styles.foo resolves to 'foo', so class names stay readable in test output.
module.exports = new Proxy({}, { get: (_, key) => (key === '__esModule' ? false : key) });
