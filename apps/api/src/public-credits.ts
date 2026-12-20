import type { FastifyInstance } from 'fastify';
import { activeBalance, type DataSection, type PlanReference, type PublicCreditsResponse, type Quota } from '@brevo-miniapp/contracts';

type PublicAccountSource = { id: string; apiKey: string | null; plan: PlanReference['kind'] };
type QuotaReader = () => Promise<Array<{ id: string; quota: DataSection<Quota> }>>;
const ttl = 180_000;
const maxAge = 300_000;

// Una sola entrada per instal·lació: ni la query ni Origin creen lectures noves.
export class PublicCreditsService {
  private cached?: { signature: string; expires: number; response: PublicCreditsResponse };
  private pending?: { signature: string; promise: Promise<PublicCreditsResponse> };
  constructor(private accounts: () => PublicAccountSource[], private read: QuotaReader, private now: () => number = Date.now) {}

  async snapshot(): Promise<PublicCreditsResponse> {
    const accounts = this.accounts().filter(account => account.apiKey);
    const signature = JSON.stringify(accounts);
    if (this.cached?.signature === signature && this.cached.expires > this.now() &&
      this.cached.response.accounts.every(account => account.updated_at === null || this.now() - Date.parse(account.updated_at) < maxAge)) {
      return this.cached.response;
    }
    if (this.pending?.signature === signature) return this.pending.promise;
    const pending = { signature, promise: Promise.resolve({ accounts: [] } as PublicCreditsResponse) };
    pending.promise = (async () => {
      let rows: Awaited<ReturnType<QuotaReader>>;
      try { rows = accounts.length ? await this.read() : []; }
      catch { rows = []; }
      // Desconnexions, substitucions de clau i canvis de referència invaliden la projecció.
      if (JSON.stringify(this.accounts().filter(account => account.apiKey)) !== signature) throw new Error('Configuració canviada.');
      const response: PublicCreditsResponse = { accounts: accounts.map(account => {
        const section = rows.find(row => row.id === account.id)?.quota;
        const selected = activeBalance(section?.data ?? null, account.plan);
        const time = Date.parse(section?.updatedAt ?? '');
        const valid = section?.status === 'fresh' && Number.isFinite(time) && time <= this.now() && this.now() - time < maxAge &&
          selected.available !== null && Number.isSafeInteger(selected.available) && selected.available >= 0;
        return { id: account.id, credits: valid ? selected.available : null,
          quota: valid && selected.kind === 'free' ? section!.data!.dailyLimit : null,
          balance_type: valid ? selected.kind : 'unknown', status: valid ? 'fresh' : 'unavailable',
          updated_at: valid ? section!.updatedAt : null };
      }) };
      this.cached = { signature, response, expires: this.now() + (response.accounts.some(account => account.status === 'unavailable') ? 60_000 : ttl) };
      return response;
    })().finally(() => { if (this.pending === pending) delete this.pending; });
    this.pending = pending;
    return pending.promise;
  }
}

export function publicCreditsRoutes(app: FastifyInstance, accounts: () => PublicAccountSource[], read?: QuotaReader) {
  const service = read ? new PublicCreditsService(accounts, read) : null;
  const cors = async (_request: unknown, reply: import('fastify').FastifyReply) => {
    reply.header('Access-Control-Allow-Origin', '*');
    reply.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    reply.header('Access-Control-Allow-Headers', 'Accept, Content-Type');
    // Sense credencials CORS; l'excepció queda limitada a aquesta ruta exacta.
  };
  const nullableCount = { anyOf: [{ type: 'integer', minimum: 0 }, { type: 'null' }] };
  app.get('/api/public/credits', {
    onRequest: cors,
    schema: {
      querystring: { type: 'object', additionalProperties: false, properties: {} },
      response: { 200: { type: 'object', additionalProperties: false, required: ['accounts'], properties: {
        accounts: { type: 'array', maxItems: 25, items: { type: 'object', additionalProperties: false,
          required: ['id', 'credits', 'quota', 'balance_type', 'status', 'updated_at'], properties: {
            id: { type: 'string' }, credits: nullableCount, quota: nullableCount,
            balance_type: { type: 'string', enum: ['free', 'prepaid', 'subscription', 'unknown'] },
            status: { type: 'string', enum: ['fresh', 'unavailable'] },
            updated_at: { anyOf: [{ type: 'string', format: 'date-time' }, { type: 'null' }] },
          } } },
      } }, 503: { type: 'object', additionalProperties: false, required: ['error'], properties: {
        error: { type: 'string', enum: ['CREDITS_UNAVAILABLE'] },
      } } },
    },
  }, async (_request, reply) => {
    if (!service) return reply.code(503).send({ error: 'CREDITS_UNAVAILABLE' });
    try { return await service.snapshot(); }
    catch { return reply.code(503).send({ error: 'CREDITS_UNAVAILABLE' }); }
  });
  app.options('/api/public/credits', { onRequest: cors }, async (_request, reply) => reply
    .header('Access-Control-Max-Age', '300').code(204).send());
}
