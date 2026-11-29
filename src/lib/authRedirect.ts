export interface ParsedAuthCallback {
  hasError: boolean;
  errorMessage: string | null;
  type: string | null;
  hasTokens: boolean;
  hasCode: boolean;
  shouldCleanUrl: boolean;
}

export function buildAppRedirectUrl(origin: string): string {
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '');
  return cleanOrigin ? `${cleanOrigin}/` : '/';
}

export function parseAuthCallback(search: string, hash: string): ParsedAuthCallback {
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;

  const searchParams = new URLSearchParams(cleanSearch);
  const hashParams = new URLSearchParams(cleanHash);

  const rawError =
    searchParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error_description') ||
    hashParams.get('error');

  let errorMessage: string | null = null;
  if (rawError) {
    try {
      errorMessage = decodeURIComponent(rawError.replace(/\+/g, ' '));
    } catch {
      errorMessage = rawError.replace(/\+/g, ' ');
    }
  }

  const type = hashParams.get('type') || searchParams.get('type');
  const hasTokens = Boolean(hashParams.get('access_token') && hashParams.get('refresh_token'));
  const hasCode = Boolean(searchParams.get('code'));
  const shouldCleanUrl = Boolean(rawError || hasTokens || hasCode || type);

  return {
    hasError: Boolean(errorMessage),
    errorMessage,
    type,
    hasTokens,
    hasCode,
    shouldCleanUrl,
  };
}
