export interface AiRequest {
  system: string;
  user: string;
  /** JSON Schema de la respuesta. Si se da, la respuesta es un objeto que cumple el esquema. */
  schema?: Record<string, unknown>;
  maxTokens?: number;
}

export interface AiResult<T = unknown> {
  output: T;
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

/** Contrato que debe cumplir cualquier proveedor de IA (Anthropic hoy; otro mañana sin tocar el resto). */
export interface AiProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  complete<T = unknown>(req: AiRequest): Promise<AiResult<T>>;
  /** Costo en USD de una llamada según los tokens. */
  estimateCost(inputTokens: number, outputTokens: number): number;
}
