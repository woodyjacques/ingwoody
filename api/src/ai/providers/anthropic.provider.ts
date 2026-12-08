import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { AiProvider, AiRequest, AiResult } from './provider.interface';

/** Restricciones que la API de salidas estructuradas no acepta (minItems > 1, maxItems, minimum, maximum, etc.). */
const UNSUPPORTED = ['maxItems', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'multipleOf', 'minLength', 'maxLength', 'pattern', 'uniqueItems'];

/** Copia el esquema sin esas restricciones y las pasa a la descripción para que el modelo las respete igual. Los límites reales se validan en el código. */
export function sanitizeSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(sanitizeSchema);
  if (!node || typeof node !== 'object') return node;
  const out: Record<string, unknown> = {};
  const hints: string[] = [];
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    if (UNSUPPORTED.includes(k) || (k === 'minItems' && typeof v === 'number' && v > 1)) {
      hints.push(`${k}: ${String(v)}`);
    } else if (k === 'properties' || k === 'definitions' || k === '$defs') {
      out[k] = Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([kk, vv]) => [kk, sanitizeSchema(vv)]));
    } else if (k === 'items' || k === 'anyOf' || k === 'oneOf' || k === 'allOf') {
      out[k] = sanitizeSchema(v);
    } else {
      out[k] = v;
    }
  }
  if (hints.length) out.description = [out.description, `(${hints.join(', ')})`].filter(Boolean).join(' ');
  return out;
}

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
    const params: Anthropic.MessageCreateParamsNonStreaming = {
      model: this.model,
      max_tokens: req.maxTokens ?? 4000,
      system: [{ type: 'text', text: req.system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: req.user }],
      output_config: req.schema ? { format: { type: 'json_schema', schema: sanitizeSchema(req.schema) as any } } : undefined,
      thinking: req.thinking === 'disabled' ? { type: 'disabled' } : undefined,
    };
    let response: Anthropic.Message;
    if (req.onText) {
      const stream = this.client.messages.stream(params);
      stream.on('text', (_delta, snapshot) => req.onText!(snapshot));
      response = await stream.finalMessage();
    } else {
      response = await this.client.messages.create(params);
    }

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
