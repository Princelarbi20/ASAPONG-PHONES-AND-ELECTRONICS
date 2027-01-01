
const isNonLocalHost = (hostname) =>
  !['localhost', '127.0.0.1', '::1'].includes(
    String(hostname || '').toLowerCase()
  );

const isHttpsPublicUrl = (value) => {
  if (!value) return false;

  try {
    const url = new URL(value);

    return (
      url.protocol === 'https:' &&
      isNonLocalHost(url.hostname)
    );
  } catch {
    return false;
  }
};

// If NODE_ENV was never set, a storefront served only from public HTTPS
// addresses is a live site, so it must not fall back to development settings.
const hasOnlyPublicHttpsStorefronts = () => {
  const origins = (process.env.FRONTEND_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean);
  return origins.length > 0 && origins.every(isHttpsPublicUrl);
};

export const isProductionDeployment = () => {
  const nodeEnv = String(process.env.NODE_ENV || '').trim().toLowerCase();
  return nodeEnv === 'production' ||
    isHttpsPublicUrl(process.env.RENDER_EXTERNAL_URL) ||
    (!nodeEnv && hasOnlyPublicHttpsStorefronts());
};

export const isCrossSiteCookieDeployment = isProductionDeployment;
