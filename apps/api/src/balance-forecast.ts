import type { BalanceForecast, DataSection, DailyReport, Quota, SmtpMetrics } from '@brevo-miniapp/contracts';
import { sevenDayPeriod } from './normalize.js';

// Set dies COMPLETS, sense avui parcial. Projecció SMTP condicional, no comptabilitat.
export function forecastPeriod(now: Date, timezone: string) {
  const today = sevenDayPeriod(now, timezone).endDate;
  const end = new Date(`${today}T12:00:00Z`); end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(end); start.setUTCDate(start.getUTCDate() - 6);
  return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10), timezone };
}
export function balanceForecast(quota: DataSection<Quota>, daily: DataSection<DailyReport>, today: DataSection<SmtpMetrics>, now: Date, timezone: string): BalanceForecast | undefined {
  const q = quota.data;
  if (q?.regime !== 'free' && q?.regime !== 'subscription') return undefined;
  const period = forecastPeriod(now, timezone);
  const result: BalanceForecast = { status: 'unavailable', basis: q.regime === 'free' ? 'daily' : 'monthly', source: 'smtp-requests',
    estimatedDate: null, renewalDate: q.regime === 'subscription' ? q.renewalDate ?? null : null,
    averagePerDay: null, averagePerWeek: null, startDate: period.startDate, endDate: period.endDate, updatedAt: quota.updatedAt };
  const fresh = (s: DataSection<unknown>) => s.status === 'fresh' && s.updatedAt !== null &&
    Date.parse(s.updatedAt) <= now.getTime() && now.getTime() - Date.parse(s.updatedAt) <= 900000;
  if (!fresh(quota)) return result;
  if (q.available === 0) return { ...result, status: 'exhausted' };
  const days = daily.data?.days;
  if (!fresh(daily) || !days || days.length !== 7) return result;
  for (let n = 0; n < 7; n++) {
    const expected = new Date(`${period.startDate}T12:00:00Z`); expected.setUTCDate(expected.getUTCDate() + n);
    const requests = days[n]!.metrics.requests;
    if (days[n]!.date !== expected.toISOString().slice(0, 10) || days[n]!.currentDay || requests === null || !Number.isSafeInteger(requests) || requests < 0) return result;
  }
  const weekly = days.reduce((sum, day) => sum + day.metrics.requests!, 0), rate = weekly / 7;
  if (!Number.isSafeInteger(weekly) || weekly < 0) return result;
  Object.assign(result, { averagePerWeek: weekly, averagePerDay: rate });
  if (rate === 0) return { ...result, status: 'no-consumption' };
  if (q.regime === 'free') {
    if (!fresh(today) || today.data?.requests == null) return { ...result, status: 'unavailable' };
    // El saldo és el retornat per Brevo, mai 300 - requests.
    const expectedAdditional = Math.max(0, rate - today.data.requests);
    return { ...result, status: expectedAdditional >= q.available ? 'daily-risk' : 'daily-sufficient' };
  }
  const daysLeft = q.available / rate;
  if (result.renewalDate && result.renewalDate < sevenDayPeriod(now, timezone).endDate) return result;
  if (!Number.isFinite(daysLeft) || daysLeft > 365) return result;
  const date = new Date(`${sevenDayPeriod(now, timezone).endDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + Math.ceil(daysLeft));
  const estimatedDate = date.toISOString().slice(0, 10);
  // Dia de renovació, no hora exacta: el mateix dia es manté com a risc.
  if (result.renewalDate && estimatedDate > result.renewalDate) return { ...result, status: 'renews-first' };
  return { ...result, status: 'estimated', estimatedDate };
}
