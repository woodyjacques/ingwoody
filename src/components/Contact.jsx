import { useEffect, useMemo, useState } from "react";
import { PROFILE } from "../config";
import { openWhatsApp, buildWhatsAppUrl, numberIsConfigured } from "../whatsapp";
import { WhatsAppIcon, CalendarIcon, CodeIcon, CheckIcon } from "./Icons";

const MEETING_TYPES = [
  "Asesoría técnica",
  "Reunión para conocer mi proyecto",
  "Mentoría / clases de programación",
  "Colaboración de contenido",
  "Otro",
];

const PROJECT_TYPES = [
  "Aplicación web",
  "App móvil (Android / iOS)",
  "Software de escritorio",
  "Sistema a la medida (web + móvil)",
  "Mantenimiento o mejora de un sistema existente",
  "Otro",
];

const BUDGETS = [
  "Aún no lo tengo definido",
  "Menos de $500",
  "$500 – $1,500",
  "$1,500 – $5,000",
  "Más de $5,000",
];

const todayISO = () => new Date().toISOString().slice(0, 10);

function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </label>
  );
}

function BookingForm() {
  const [f, setF] = useState({
    name: "", type: MEETING_TYPES[0], date: "", time: "", message: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const message = useMemo(() => {
    const fecha = f.date ? new Date(f.date + "T12:00:00").toLocaleDateString("es", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    }) : "(por definir)";
    return [
      `¡Hola Woody! 👋 Quiero agendar contigo.`,
      ``,
      `👤 Nombre: ${f.name || "—"}`,
      `📌 Motivo: ${f.type}`,
      `📅 Fecha preferida: ${fecha}`,
      `⏰ Hora preferida: ${f.time || "(por definir)"}`,
      ``,
      `💬 Mensaje:`,
      f.message || "—",
    ].join("\n");
  }, [f]);

  const valid = f.name.trim().length > 1 && f.message.trim().length > 3;

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    openWhatsApp(message);
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="form__row">
        <Field label="Tu nombre">
          <input required minLength={2} value={f.name} onChange={set("name")} placeholder="¿Cómo te llamas?" />
        </Field>
        <Field label="Motivo de la reunión">
          <select value={f.type} onChange={set("type")}>
            {MEETING_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </div>
      <div className="form__row">
        <Field label="Fecha preferida" hint="Opcional, la confirmamos por WhatsApp">
          <input type="date" min={todayISO()} value={f.date} onChange={set("date")} />
        </Field>
        <Field label="Hora preferida">
          <input type="time" value={f.time} onChange={set("time")} />
        </Field>
      </div>
      <Field label="Cuéntame brevemente de qué quieres hablar">
        <textarea
          required minLength={4} rows={4} value={f.message} onChange={set("message")}
          placeholder="Ej. Tengo una idea para una app y me gustaría saber cuánto tomaría desarrollarla…"
        />
      </Field>

      <Preview message={message} />

      <button type="submit" className="btn btn--primary btn--lg" disabled={!valid}>
        <WhatsAppIcon width={20} height={20} /> Enviar y abrir WhatsApp
      </button>
    </form>
  );
}

function SoftwareForm() {
  const [f, setF] = useState({
    name: "", company: "", type: PROJECT_TYPES[0], budget: BUDGETS[0], deadline: "", description: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const message = useMemo(() => [
    `¡Hola Woody! 🚀 Me interesa desarrollar un software contigo.`,
    ``,
    `👤 Nombre: ${f.name || "—"}`,
    `🏢 Empresa / proyecto: ${f.company || "—"}`,
    `🧩 Tipo de software: ${f.type}`,
    `💰 Presupuesto estimado: ${f.budget}`,
    `🗓️ Fecha deseada de entrega: ${f.deadline || "(flexible)"}`,
    ``,
    `📝 Descripción del proyecto:`,
    f.description || "—",
  ].join("\n"), [f]);

  const valid = f.name.trim().length > 1 && f.description.trim().length > 9;

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    openWhatsApp(message);
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="form__row">
        <Field label="Tu nombre">
          <input required minLength={2} value={f.name} onChange={set("name")} placeholder="¿Cómo te llamas?" />
        </Field>
        <Field label="Empresa o nombre del proyecto" hint="Opcional">
          <input value={f.company} onChange={set("company")} placeholder="Ej. Mi tienda, Clínica X…" />
        </Field>
      </div>
      <div className="form__row">
        <Field label="¿Qué tipo de software necesitas?">
          <select value={f.type} onChange={set("type")}>
            {PROJECT_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Presupuesto estimado">
          <select value={f.budget} onChange={set("budget")}>
            {BUDGETS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </div>
      <Field label="¿Para cuándo lo necesitas?" hint="Opcional">
        <input value={f.deadline} onChange={set("deadline")} placeholder="Ej. en 2 meses, antes de marzo, flexible…" />
      </Field>
      <Field label="Describe tu idea">
        <textarea
          required minLength={10} rows={5} value={f.description} onChange={set("description")}
          placeholder="¿Qué problema resuelve? ¿Quiénes lo usarán? ¿Qué funciones principales imaginas?"
        />
      </Field>

      <Preview message={message} />

      <button type="submit" className="btn btn--primary btn--lg" disabled={!valid}>
        <WhatsAppIcon width={20} height={20} /> Enviar propuesta por WhatsApp
      </button>
    </form>
  );
}

function Preview({ message }) {
  return (
    <details className="preview">
      <summary>Ver el mensaje que se enviará</summary>
      <pre>{message}</pre>
    </details>
  );
}

export default function Contact() {
  const [tab, setTab] = useState("agendar");

  // Cualquier enlace con data-tab="software" cambia la pestaña activa.
  useEffect(() => {
    const onClick = (e) => {
      const el = e.target.closest("[data-tab]");
      if (el) setTab(el.dataset.tab);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const configured = numberIsConfigured();

  return (
    <section id="contacto" className="section contact">
      <div className="container">
        <div className="contact__layout">
          <aside className="contact__aside reveal">
            <span className="eyebrow eyebrow--light">Contacto</span>
            <h2 className="section__title">Hablemos por <em>WhatsApp</em>.</h2>
            <p>
              Completa el formulario y, al enviarlo, se abrirá WhatsApp con tu mensaje listo
              para mandármelo. Te respondo personalmente.
            </p>

            <ul className="perks">
              <li><CheckIcon width={18} height={18} /> Respuesta rápida y directa</li>
              <li><CheckIcon width={18} height={18} /> Sin compromiso</li>
              <li><CheckIcon width={18} height={18} /> Primera asesoría orientativa gratis</li>
            </ul>

            <a
              className="contact__direct"
              href={buildWhatsAppUrl(`¡Hola Woody! Vi tu página y quiero hablar contigo.`)}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon width={22} height={22} />
              <span>
                <strong>¿Prefieres escribir directo?</strong>
                <small>Abrir chat de WhatsApp</small>
              </span>
            </a>

            <div className="contact__person">
              <img src={PROFILE.photo} alt="" />
              <div>
                <strong>{PROFILE.name}</strong>
                <span>{PROFILE.title}</span>
              </div>
            </div>
          </aside>

          <div className="contact__panel reveal reveal--delay">
            {!configured && (
              <div className="alert" role="status">
                <strong>Falta tu número.</strong> Edita <code>WHATSAPP_NUMBER</code> en{" "}
                <code>src/config.js</code> para que los mensajes lleguen a tu WhatsApp.
              </div>
            )}

            <div className="tabs" role="tablist" aria-label="Tipo de contacto">
              <button
                role="tab" aria-selected={tab === "agendar"}
                className={`tab ${tab === "agendar" ? "is-active" : ""}`}
                onClick={() => setTab("agendar")}
              >
                <CalendarIcon width={18} height={18} /> Agendar una reunión
              </button>
              <button
                role="tab" aria-selected={tab === "software"}
                className={`tab ${tab === "software" ? "is-active" : ""}`}
                onClick={() => setTab("software")}
              >
                <CodeIcon width={18} height={18} /> Desarrollar un software
              </button>
            </div>

            <div className="tabs__body" key={tab}>
              {tab === "agendar" ? (
                <>
                  <h3 className="panel__title">Reserva un espacio conmigo</h3>
                  <p className="panel__text">Elige el motivo, la fecha que prefieras y cuéntame de qué quieres hablar.</p>
                  <BookingForm />
                </>
              ) : (
                <>
                  <h3 className="panel__title">Cuéntame tu idea de software</h3>
                  <p className="panel__text">Con estos datos puedo darte una primera estimación de tiempo y costo.</p>
                  <SoftwareForm />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
