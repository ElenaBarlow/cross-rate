const API_BASE_URL = 'https://api.frankfurter.dev/v2';
const REQUEST_TIMEOUT_MS = 10000;

const responseCache = new Map();
const pendingRequests = new Map();

const fetchJson = (path) => {
  const url = `${API_BASE_URL}${path}`;

  if (responseCache.has(url)) {
    return Promise.resolve(responseCache.get(url));
  }

  if (pendingRequests.has(url)) {
    return pendingRequests.get(url);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const request = (async () => {
    try {
      let response;

      try {
        response = await fetch(url, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
      } catch (error) {
        if (error.name === 'AbortError') {
          throw new Error('The request timed out. Check your connection and try again.');
        }

        throw new Error('The network request failed. Check your connection and try again.');
      }

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        throw new Error(payload?.message || `The request failed with status ${response.status}.`);
      }

      responseCache.set(url, payload);
      return payload;
    } finally {
      clearTimeout(timeoutId);
      pendingRequests.delete(url);
    }
  })();

  pendingRequests.set(url, request);
  return request;
};

export const getCurrencies = async () => {
  const currencies = await fetchJson('/currencies');

  if (!Array.isArray(currencies)) {
    throw new Error('The currency list response was invalid.');
  }

  return currencies
    .filter((currency) => currency.type === 'currency')
    .map((currency) => ({
      code: currency.iso_code,
      name: currency.name,
      symbol: currency.symbol || currency.iso_code,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
};

export const getLatestRate = async (base, quote) => {
  const data = await fetchJson(`/rate/${encodeURIComponent(base)}/${encodeURIComponent(quote)}`);

  if (!data || !Number.isFinite(data.rate)) {
    throw new Error('The exchange rate response was invalid.');
  }

  return data;
};

const toApiDate = (date) => date.toISOString().slice(0, 10);

const getUtcToday = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const getDateWindow = (range) => {
  const end = getUtcToday();
  const start = new Date(end);

  switch (range) {
    case '5D':
      start.setUTCDate(end.getUTCDate() - 4);
      return { from: toApiDate(start), to: toApiDate(end) };
    case '1W':
      start.setUTCDate(end.getUTCDate() - 6);
      return { from: toApiDate(start), to: toApiDate(end) };
    case '1M':
      start.setUTCMonth(end.getUTCMonth() - 1);
      return { from: toApiDate(start), to: toApiDate(end) };
    case '1Y':
      start.setUTCFullYear(end.getUTCFullYear() - 1);
      return { from: toApiDate(start), to: toApiDate(end), group: 'week' };
    case '5Y':
      start.setUTCFullYear(end.getUTCFullYear() - 5);
      return { from: toApiDate(start), to: toApiDate(end), group: 'month' };
    default:
      throw new Error(`Unsupported time range: ${range}`);
  }
};

export const getTimeSeries = async (base, quote, range) => {
  const dateWindow = getDateWindow(range);
  const params = new URLSearchParams({
    from: dateWindow.from,
    to: dateWindow.to,
    base,
    quotes: quote,
  });

  if (dateWindow.group) {
    params.set('group', dateWindow.group);
  }

  const data = await fetchJson(`/rates?${params.toString()}`);

  if (!Array.isArray(data)) {
    throw new Error('The chart response was invalid.');
  }

  const points = data
    .filter((point) => point?.date && Number.isFinite(point?.rate))
    .map((point) => ({ date: point.date, rate: point.rate }))
    .filter((point) => point.date >= dateWindow.from && point.date <= dateWindow.to)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (points.length === 0) {
    throw new Error('The chart response did not contain any usable rates.');
  }

  return points;
};
