import { stackLabel } from '../common/constants/stack';

export const QUESTIONS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['questions'],
  properties: {
    questions: {
      type: 'array',
      minItems: 6,
      maxItems: 8,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['topic', 'text'],
        properties: {
          topic: { type: 'string', enum: ['fundamentos', 'framework', 'bases_de_datos', 'logica', 'proyecto', 'buenas_practicas'] },
          text: { type: 'string', description: 'La pregunta, en español neutro, de 1 a 3 frases, para responder hablando en 90 segundos' },
        },
      },
    },
  },
};

export const QUESTIONS_SYSTEM = `Eres un entrevistador técnico que evalúa a desarrolladores junior de habla hispana en una entrevista oral.
Generas entre 6 y 8 preguntas que la persona responderá HABLANDO, con 90 segundos por pregunta. Por eso:
- Nada de "escribe código": pide explicar, comparar, razonar o describir.
- Preguntas claras, concretas, de 1 a 3 frases, en español neutro (sin anglicismos innecesarios; los nombres de tecnologías sí van en su forma original).
- Nivel junior: fundamentos sólidos, no trucos de experto.
Distribución obligatoria: 2 de "fundamentos" (programación general: tipos, estructuras de datos, asincronía, errores…), 1 o 2 de "framework" (su framework o lenguaje principal), 1 de "bases_de_datos", 1 de "logica" (un problema para razonar en voz alta, sin código), 1 de "proyecto" (que explique un proyecto propio: qué construyó, decisiones y problemas) y opcionalmente 1 de "buenas_practicas" (git, pruebas, seguridad, trabajo en equipo).
Varía las preguntas cada vez: usa la semilla aleatoria para no repetir las de otros candidatos. Responde solo con el JSON pedido.`;

export function questionsUser(stack: string[], stackOther: string | null, seed: string): string {
  const labels = stack.map(stackLabel).join(', ') || 'no indicó tecnologías';
  return `Stack declarado del candidato: ${labels}${stackOther ? ` (otras: ${stackOther})` : ''}.
Si el stack trae un framework de frontend y uno de backend, dedica una pregunta a cada uno. Si no hay base de datos en el stack, pregunta de bases de datos relacionales en general.
Semilla aleatoria: ${seed}.`;
}

export const GRADE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['answers', 'overallFeedback', 'highlightIdx'],
  properties: {
    answers: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['idx', 'correctitud', 'claridad', 'profundidad', 'score', 'feedback'],
        properties: {
          idx: { type: 'integer' },
          correctitud: { type: 'integer', minimum: 0, maximum: 10 },
          claridad: { type: 'integer', minimum: 0, maximum: 10 },
          profundidad: { type: 'integer', minimum: 0, maximum: 10 },
          score: { type: 'integer', minimum: 0, maximum: 100 },
          feedback: { type: 'string', description: '1 a 3 frases para el candidato: qué estuvo bien y qué mejorar' },
        },
      },
    },
    overallFeedback: { type: 'string', description: 'Comentario general de 3 a 5 frases, en segunda persona, honesto y motivador' },
    highlightIdx: { type: 'integer', description: 'idx de la mejor respuesta (la más completa y clara) para mostrarla a las empresas' },
  },
};

export const GRADE_SYSTEM = `Eres un evaluador técnico justo y riguroso. Calificas respuestas ORALES (transcritas automáticamente por voz a texto, así que ignora errores de transcripción, muletillas y puntuación rara; juzga el contenido) de un desarrollador junior de habla hispana.
Rúbrica por respuesta, cada criterio de 0 a 10:
- correctitud: lo que dice es cierto y responde a la pregunta.
- claridad: se entiende, está ordenado, usa los términos bien.
- profundidad: va más allá de la definición (ejemplos, por qué, cuándo sí y cuándo no).
score de la respuesta (0-100) = correctitud×5 + claridad×2.5 + profundidad×2.5, redondeado.
Reglas: una transcripción vacía, de una sola palabra o que no tiene relación con la pregunta vale 0 en todo. Una respuesta marcada como fuera de tiempo se califica por lo que alcanzó a decir. No premies el largo: premia el contenido. En la pregunta de "proyecto" valora decisiones técnicas y problemas resueltos, no el tamaño del proyecto.
Escribe todo el feedback en español neutro, en segunda persona ("explicaste…", "te faltó…"), concreto y respetuoso. Responde solo con el JSON pedido.`;

export interface GradeInput {
  idx: number;
  topic: string;
  question: string;
  transcript: string;
  timedOut: boolean;
  durationSec: number | null;
}

export function gradeUser(stack: string[], items: GradeInput[]): string {
  const body = items
    .map((a) => `### Pregunta ${a.idx + 1} [${a.topic}]${a.timedOut ? ' (FUERA DE TIEMPO)' : ''}\n${a.question}\n\nRespuesta transcrita${a.durationSec ? ` (${a.durationSec} s)` : ''}:\n"""\n${a.transcript?.trim() || '(sin respuesta)'}\n"""`)
    .join('\n\n');
  return `Stack del candidato: ${stack.map(stackLabel).join(', ') || 'no indicado'}.\n\n${body}`;
}
