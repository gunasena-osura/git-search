export const formatNumber = (n: number) => new Intl.NumberFormat().format(n);
export const formatDateTime = (iso: string) => new Date(iso).toLocaleString();
export const clamp = (min: number, n: number, max: number) => Math.max(min, Math.min(n, max));

// GitHub Search API only returns first 1000 matches
export const MAX_RESULTS = 1000;
export const TOKEN_KEY = "gh_search_token"; // stored in localStorage
