import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" onClick={toggle} className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink-2 transition hover:border-forest hover:text-forest" aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title={dark ? 'Modo claro' : 'Modo oscuro'}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
