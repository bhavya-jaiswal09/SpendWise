const { isIP } = require('node:net');

const readRateLimitConfig = (env) => {
  const errors = [];

  const readPositiveInteger = (name, fallback, max = Number.MAX_SAFE_INTEGER) => {
    const raw = env[name];
    if (raw === undefined) return fallback;
    const value = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < 1 || value > max) {
      errors.push(`${name} must be an integer from 1 to ${max}`);
    }
    return value;
  };

  const readPolicy = (prefix, limit, minutes) => ({
    limit: readPositiveInteger(`${prefix}_MAX`, limit),
    windowMs: readPositiveInteger(`${prefix}_WINDOW_MS`, minutes * 60_000, 2_147_483_647),
  });

  const proxies = env.TRUST_PROXY_CIDRS?.trim()
    ? env.TRUST_PROXY_CIDRS.split(',').map((entry) => entry.trim())
    : [];

  const invalidProxy = proxies.some((entry) => {
    const [address, prefix, extra] = entry.split('/');
    const version = isIP(address);
    return !version || address.includes('%') || extra !== undefined ||
      (prefix !== undefined && (!/^\d+$/.test(prefix) || Number(prefix) < 1 ||
        Number(prefix) > (version === 4 ? 32 : 128)));
  });
  if (invalidProxy) errors.push('TRUST_PROXY_CIDRS must contain explicit proxy IP addresses or CIDRs');

  return {
    login: readPolicy('LOGIN_RATE_LIMIT', 10, 15),
    registration: readPolicy('REGISTER_RATE_LIMIT', 5, 60),
    general: readPolicy('API_RATE_LIMIT', 300, 15),
    trustProxy: proxies.length ? proxies : false,
    errors,
  };
};

module.exports = readRateLimitConfig;
