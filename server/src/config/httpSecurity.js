const productionOrigin = 'https://spend-wise-phi-wine.vercel.app';
const localOrigin = 'http://localhost:5173';

const readHttpSecurityConfig = (env) => {
  const isProduction = env.NODE_ENV === 'production' || env.RENDER === 'true';
  const origins = env.CORS_ORIGINS === undefined
    ? (isProduction ? [productionOrigin] : [productionOrigin, localOrigin])
    : env.CORS_ORIGINS.split(',').map((origin) => origin.trim());

  const invalidOrigin = origins.some((origin) => {
    try {
      const url = new URL(origin);
      return !['http:', 'https:'].includes(url.protocol) ||
        url.origin !== origin || origin.includes('*');
    } catch {
      return true;
    }
  });

  return {
    isProduction,
    origins,
    errors: invalidOrigin
      ? ['CORS_ORIGINS must contain exact HTTP(S) origins without credentials, paths, or wildcards']
      : [],
  };
};

module.exports = readHttpSecurityConfig;
