import { stackLabel } from '../common/constants/stack';

/** Temas del examen. Pesan igual; la distribución se pide en el prompt. */
export const EXAM_TOPICS = ['fundamentos', 'framework', 'bases_de_datos', 'logica', 'buenas_practicas'] as const;
export type ExamTopic = (typeof EXAM_TOPICS)[number];

export const EXAM_QUESTIONS = 10;
export const EXAM_OPTIONS = 4;

export const QUESTIONS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['questions'],
  properties: {
    questions: {
      type: 'array',
      minItems: EXAM_QUESTIONS,
      maxItems: EXAM_QUESTIONS,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['topic', 'text', 'options', 'correct', 'explanation'],
        properties: {
          topic: { type: 'string', enum: [...EXAM_TOPICS] },
          text: { type: 'string', description: 'El enunciado, en español neutro, de 1 a 3 frases. Puede incluir un fragmento corto de código entre comillas invertidas.' },
          options: { type: 'array', minItems: EXAM_OPTIONS, maxItems: EXAM_OPTIONS, items: { type: 'string' }, description: 'Exactamente 4 opciones, cortas, plausibles y de largo parecido, sin letras ni números delante' },
          correct: { type: 'integer', minimum: 0, maximum: EXAM_OPTIONS - 1, description: 'Índice (0 a 3) de la única opción correcta' },
          explanation: { type: 'string', description: '1 o 2 frases que explican por qué esa es la correcta, en segunda persona' },
        },
      },
    },
  },
};

export const QUESTIONS_SYSTEM = `Eres un entrevistador técnico que evalúa a desarrolladores junior de habla hispana con un examen de selección múltiple.
Generas exactamente ${EXAM_QUESTIONS} preguntas con ${EXAM_OPTIONS} opciones cada una y una sola correcta. Reglas:
- Nivel junior: fundamentos sólidos y uso real, no trucos ni datos de memoria oscuros.
- Enunciados claros, en español neutro (los nombres de tecnologías van en su forma original). Si hace falta código, un fragmento corto entre comillas invertidas.
- Las opciones incorrectas deben ser errores comunes y creíbles; nada de opciones absurdas ni "todas las anteriores".
- La posición de la correcta debe variar: repártela entre los cuatro índices a lo largo del examen.
- La explicación enseña: dice por qué la correcta lo es y por qué la confusión típica no.
Distribución obligatoria: 3 de "fundamentos" (programación general: tipos, estructuras de datos, asincronía, errores, complejidad básica), 2 de "framework" (su framework o lenguaje principal), 2 de "bases_de_datos", 2 de "logica" (razonamiento o lectura de código corto, sin trucos) y 1 de "buenas_practicas" (git, pruebas, seguridad, trabajo en equipo).
Intercala los temas: nunca pongas dos preguntas seguidas del mismo tema, y empieza por una de "fundamentos" sencilla.
Varía las preguntas cada vez: usa la semilla aleatoria para no repetir las de otros candidatos. Responde solo con el JSON pedido.`;

export function questionsUser(stack: string[], stackOther: string | null, seed: string): string {
  const labels = stack.map(stackLabel).join(', ') || 'no indicó tecnologías';
  return `Stack declarado del candidato: ${labels}${stackOther ? ` (otras: ${stackOther})` : ''}.
Si el stack trae un framework de frontend y uno de backend, dedica una pregunta de "framework" a cada uno. Si no hay base de datos en el stack, pregunta de bases de datos relacionales en general.
Semilla aleatoria: ${seed}.`;
}
