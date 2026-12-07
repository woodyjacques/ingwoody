/** Misma lista que api/src/common/constants/stack.ts. */
export const STACK_LABEL: Record<string, string> = {
  javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', java: 'Java', csharp: 'C#', php: 'PHP', go: 'Go',
  kotlin: 'Kotlin', swift: 'Swift', dart: 'Dart', ruby: 'Ruby', cpp: 'C++', 'html-css': 'HTML y CSS', react: 'React',
  nextjs: 'Next.js', vue: 'Vue', angular: 'Angular', svelte: 'Svelte', tailwind: 'Tailwind', 'react-native': 'React Native',
  flutter: 'Flutter', electron: 'Electron', nodejs: 'Node.js', nestjs: 'NestJS', express: 'Express', django: 'Django',
  flask: 'Flask', fastapi: 'FastAPI', spring: 'Spring', dotnet: '.NET', laravel: 'Laravel', mysql: 'MySQL',
  postgresql: 'PostgreSQL', mongodb: 'MongoDB', sqlite: 'SQLite', redis: 'Redis', firebase: 'Firebase', supabase: 'Supabase',
  git: 'Git', docker: 'Docker', linux: 'Linux', aws: 'AWS', netlify: 'Netlify', vercel: 'Vercel', graphql: 'GraphQL',
  rest: 'APIs REST', testing: 'Testing', figma: 'Figma',
};
export const STACK_OPTIONS = Object.keys(STACK_LABEL);
export const stackLabel = (k: string) => STACK_LABEL[k] || k;

export const LEVELS = [
  { key: 'inicial', label: 'Inicial', desc: '0 a 39 puntos' },
  { key: 'en_desarrollo', label: 'En desarrollo', desc: '40 a 64 puntos' },
  { key: 'solido', label: 'Sólido', desc: '65 a 84 puntos' },
  { key: 'destacado', label: 'Destacado', desc: '85 a 100 puntos' },
];
export const levelLabel = (k: string | null | undefined) => LEVELS.find((l) => l.key === k)?.label || '';

export const COUNTRIES = [
  'Argentina', 'Bolivia', 'Chile', 'Colombia', 'Costa Rica', 'Cuba', 'Ecuador', 'El Salvador', 'España', 'Estados Unidos',
  'Guatemala', 'Honduras', 'México', 'Nicaragua', 'Panamá', 'Paraguay', 'Perú', 'Puerto Rico', 'República Dominicana', 'Uruguay', 'Venezuela', 'Otro',
];

export const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-500', '500+'];
