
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

export const isProductionDeployment = () =>
  String(process.env.NODE_ENV || '').toLowerCase() === 'production' ||
  isHttpsPublicUrl(process.env.RENDER_EXTERNAL_URL);

export const isCrossSiteCookieDeployment = isProductionDeployment;
