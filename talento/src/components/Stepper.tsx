import { Check } from 'lucide-react';

export interface StepDef { id: string; label: string; done?: boolean }

/** Pasos navegables (barra + número/check + título). */
export function Stepper({ steps, current, onSelect }: { steps: StepDef[]; current: number; onSelect?: (i: number) => void }) {
  return (
    <ol className="stepper" aria-label={`Paso ${current + 1} de ${steps.length}`}>
      {steps.map((s, i) => {
        const state = i === current ? 'is-current' : s.done ? 'is-done' : '';
        return (
          <li key={s.id} className={`stepper__item ${state}`}>
            <button type="button" className="stepper__btn" onClick={() => onSelect?.(i)} aria-current={i === current ? 'step' : undefined}>
              <span className="stepper__bar" />
              <span className="stepper__row"><span className="stepper__num">{s.done && i !== current ? <Check size={13} /> : i + 1}</span><span className="stepper__label">{s.label}</span></span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
