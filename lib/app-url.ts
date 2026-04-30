export function getAppBaseUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }

  return "";
}

export function getRenewalUrl(token: string) {
  const baseUrl = getAppBaseUrl();
  const path = `/renew-lease/${token}`;

  return baseUrl ? `${baseUrl}${path}` : path;
}

export function getPaymentUrl(token: string) {
  const baseUrl = getAppBaseUrl();
  const path = `/pay/${token}`;

  return baseUrl ? `${baseUrl}${path}` : path;
}

export function getTenantSetupUrl(token: string) {
  const baseUrl = getAppBaseUrl();
  const path = `/tenant/setup/${token}`;

  return baseUrl ? `${baseUrl}${path}` : path;
}
