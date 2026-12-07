import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { AiUsage, AiPurpose } from './entities/ai-usage.entity';
import { AiProvider, AiRequest } from './providers/provider.interface';

export const AI_PROVIDER = 'AI_PROVIDER';

/**
 * Fachada de IA: delega en el proveedor configurado, registra tokens y costo de cada llamada
 * y aplica un tope de gasto diario (AI_DAILY_BUDGET_USD) para que una racha de exámenes
 * no dispare la factura.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly dailyBudget = Number(process.env.AI_DAILY_BUDGET_USD) || 0;

  constructor(
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
    @InjectRepository(AiUsage) private readonly usage: Repository<AiUsage>,
  ) {}

  isConfigured(): boolean {
    return this.provider.isConfigured();
  }

  get model(): string {
    return this.provider.model;
  }

  async spentToday(): Promise<number> {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    const row = await this.usage
      .createQueryBuilder('u')
      .select('COALESCE(SUM(u.costUsd),0)', 'total')
      .where({ createdAt: MoreThanOrEqual(start) })
      .getRawOne<{ total: string }>();
    return Number(row?.total || 0);
  }

  async run<T>(purpose: AiPurpose, userId: number | null, req: AiRequest): Promise<T> {
    if (!this.provider.isConfigured()) throw new ServiceUnavailableException('La evaluación con IA no está disponible en este momento.');
    if (this.dailyBudget > 0 && (await this.spentToday()) >= this.dailyBudget) {
      this.logger.error(`Tope diario de IA alcanzado (US$${this.dailyBudget})`);
      throw new ServiceUnavailableException('Alcanzamos el límite diario de evaluaciones. Intenta de nuevo mañana.');
    }
    const t0 = Date.now();
    try {
      const res = await this.provider.complete<T>(req);
      const cost = this.provider.estimateCost(res.inputTokens, res.outputTokens);
      await this.usage.save({
        userId,
        purpose,
        model: res.model,
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        costUsd: cost.toFixed(6),
        durationMs: Date.now() - t0,
        ok: true,
        error: null,
      });
      this.logger.log(`IA ${purpose} · ${res.inputTokens}+${res.outputTokens} tokens · US$${cost.toFixed(5)} · ${Date.now() - t0} ms`);
      return res.output;
    } catch (e: any) {
      await this.usage.save({ userId, purpose, model: this.provider.model, inputTokens: 0, outputTokens: 0, costUsd: '0', durationMs: Date.now() - t0, ok: false, error: String(e?.message || e).slice(0, 250) }).catch(() => undefined);
      this.logger.error(`IA ${purpose} falló: ${e?.message || e}`);
      throw e;
    }
  }

  /** Resumen para el panel admin. */
  async stats() {
    const since = new Date(Date.now() - 30 * 86_400_000);
    const rows = await this.usage
      .createQueryBuilder('u')
      .select('u.purpose', 'purpose')
      .addSelect('COUNT(*)', 'calls')
      .addSelect('SUM(u.inputTokens)', 'inputTokens')
      .addSelect('SUM(u.outputTokens)', 'outputTokens')
      .addSelect('SUM(u.costUsd)', 'costUsd')
      .addSelect('SUM(CASE WHEN u.ok = 0 THEN 1 ELSE 0 END)', 'errors')
      .where({ createdAt: MoreThanOrEqual(since) })
      .groupBy('u.purpose')
      .getRawMany();
    return { model: this.provider.model, configured: this.isConfigured(), spentToday: await this.spentToday(), dailyBudget: this.dailyBudget, last30d: rows };
  }
}
