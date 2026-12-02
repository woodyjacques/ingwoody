/**
 * Slider automático infinito: duplica los elementos y los desplaza con CSS.
 * Se pausa al pasar el cursor o tocar, y respeta "reducir movimiento".
 */
export default function AutoSlider({ children, seconds = 40, className = "" }) {
  const items = Array.isArray(children) ? children : [children];
  return (
    <div className={`slider ${className}`} style={{ "--duration": `${seconds}s` }}>
      <div className="slider__track">
        {items.map((c, i) => <div className="slider__item" key={`a-${i}`}>{c}</div>)}
        {items.map((c, i) => <div className="slider__item" key={`b-${i}`} aria-hidden="true">{c}</div>)}
      </div>
    </div>
  );
}

