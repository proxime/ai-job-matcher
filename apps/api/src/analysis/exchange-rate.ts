const NBP_RATES_URL = "https://api.nbp.pl/api/exchangerates/rates/a";
const TIMEOUT_MS = 3000;

const ratesByCurrencyAndDay = new Map<string, number>();

async function fetchPlnRate(currency: string): Promise<number | undefined> {
  const response = await fetch(`${NBP_RATES_URL}/${currency}/?format=json`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    return undefined;
  }

  const body = (await response.json()) as { rates?: { mid?: unknown }[] };
  const rate = body.rates?.[0]?.mid;
  return typeof rate === "number" && rate > 0 ? rate : undefined;
}

export async function getPlnRate(
  currency: string,
  now = new Date(),
): Promise<number | undefined> {
  const code = currency.trim().toUpperCase();

  if (code === "PLN") {
    return 1;
  }
  if (!/^[A-Z]{3}$/.test(code)) {
    return undefined;
  }

  const cacheKey = `${code}:${now.toISOString().slice(0, 10)}`;
  const cached = ratesByCurrencyAndDay.get(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    const rate = await fetchPlnRate(code);
    if (rate) {
      ratesByCurrencyAndDay.set(cacheKey, rate);
    }
    return rate;
  } catch (error) {
    console.warn(
      JSON.stringify({ event: "exchange-rate-unavailable", code }),
      error,
    );
    return undefined;
  }
}
