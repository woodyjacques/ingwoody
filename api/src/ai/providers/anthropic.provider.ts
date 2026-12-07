import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { AiProvider, AiRequest, AiResult } from './provider.interface';

/** USD por millón de tokens (entrada, salida). Se puede sobrescribir con AI_PRICE_IN / AI_PRICE_OUT. */
const PRICES: Record<string, [number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-haiku-4-5': [1, 5],
  'claude-sonnet-5-5': [2, 10],
  'claude-opus-5-5': [4, 20],
};

@Injectable()
export class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic';
  readonly model = process.env.AI_MODEL || 'claude-haiku-5-5';
  private readonly logger = new Logger(AnthropicProvider.name);
  private readonly client: Anthropic | null;

  constructor() {
    const key = (process.env.ANTHROPIC_API_KEY || '').trim();
    this.client = key ? new Anthropic({ apiKey: key, maxRetries: 2, timeout: 90_000 }) : null;
    if (!this.client) this.logger.warn('ANTHROPIC_API_KEY vacío: las funciones de IA no están disponibles');
  }

  isConfigured(): boolean {
    return Boolean(this.client);
  }

  estimateCost(inputTokens: number, outputTokens: number): number {
    const [pin, pout] = PRICES[this.model] || [Number(process.env.AI_PRICE_IN) || 1, Number(process.env.AI_PRICE_OUT) || 5];
    return (inputTokens * pin + outputTokens * pout) / 1_000_000;
  }

  async complete<T = unknown>(req: AiRequest): Promise<AiResult<T>> {
    if (!this.client) throw new Error('IA no configurada');
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: req.maxTokens ?? 4000,
      system: [{ type: 'text', text: req.system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: req.user }],
      output_config: req.schema ? { format: { type: 'json_schema', schema: req.schema as any } } : undefined,
    });

    if (response.stop_reason === 'refusal') {
      throw new Error(`La IA rechazó la solicitud (${(response as any).stop_details?.category ?? 'sin categoría'})`);
    }
    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    let output: unknown = text;
    if (req.schema) {
      try {
        output = JSON.parse(text);
      } catch {
        throw new Error('La IA devolvió un JSON inválido');
      }
    }
    return {
      output: output as T,
      text,
      model: response.model,
      inputTokens: response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0),
      outputTokens: response.usage.output_tokens,
    };
  }
}
