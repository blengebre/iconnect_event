export function providerErrorMessage(code?: string) {
  if (!code) return undefined;
  const [provider, reason] = code.split("_");
  const name = provider === "google" ? "Google" : provider === "linkedin" ? "LinkedIn" : provider;
  if (!reason) return `${name} sign-in isn't configured yet. Add ${provider.toUpperCase()}_CLIENT_ID and ${provider.toUpperCase()}_CLIENT_SECRET to .env, or use email.`;
  return { state: `${name} sign-in was interrupted. Please try again.`, token: `${name} didn't accept the sign-in. Please try again.`, profile: `We couldn't read your ${name} profile. Please try again.`, email: `Your ${name} account has no email we can use.` }[reason] ?? `${name} sign-in failed.`;
}
