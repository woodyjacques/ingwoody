/** Tecnologías seleccionables en el perfil. Misma lista en talento/src/data/stack.ts. */
export const STACK_OPTIONS = [
  'javascript', 'typescript', 'python', 'java', 'csharp', 'php', 'go', 'kotlin', 'swift', 'dart', 'ruby', 'cpp',
  'html-css', 'react', 'nextjs', 'vue', 'angular', 'svelte', 'tailwind', 'react-native', 'flutter', 'electron',
  'nodejs', 'nestjs', 'express', 'django', 'flask', 'fastapi', 'spring', 'dotnet', 'laravel',
  'mysql', 'postgresql', 'mongodb', 'sqlite', 'redis', 'firebase', 'supabase',
  'git', 'docker', 'linux', 'aws', 'netlify', 'vercel', 'graphql', 'rest', 'testing', 'figma',
] as const;

export type StackItem = (typeof STACK_OPTIONS)[number];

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

export const stackLabel = (k: string) => STACK_LABEL[k] || k;
