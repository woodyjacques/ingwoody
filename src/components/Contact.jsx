import { useEffect, useMemo, useState } from "react";
import { PROFILE } from "../config";
import { openWhatsApp, buildWhatsAppUrl, numberIsConfigured } from "../whatsapp";
import { useI18n } from "../i18n/context";
import { WhatsAppIcon, CalendarIcon, CodeIcon, CheckIcon } from "./Icons";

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

function Preview({ message, label }) {
  return (
    <details className="preview">
      <summary>{label}</summary>
      <pre>{message}</pre>
    </details>
  );
}

function BookingForm() {
  const { t, lang } = useI18n();
  const c = t.contact;
  const [f, setF] = useState({ name: "", type: 0, date: "", time: "", message: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const message = useMemo(() => {
    const fecha = f.date
      ? new Date(f.date + "T12:00:00").toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
      : c.msg.tbd;
    return [
      c.msg.bookHello,
      ``,
      `👤 ${c.msg.name}: ${f.name || "—"}`,
      `📌 ${c.msg.reason}: ${c.reasons[f.type]}`,
      `📅 ${c.msg.date}: ${fecha}`,
      `⏰ ${c.msg.time}: ${f.time || c.msg.tbd}`,
      ``,
      `💬 ${c.msg.message}:`,
      f.message || "—",
    ].join("\n");
  }, [f, c, lang]);

  const valid = f.name.trim().length > 1 && f.message.trim().length > 3;
  const submit = (e) => { e.preventDefault(); if (valid) openWhatsApp(message); };

  return (
    <form className="form" onSubmit={submit}>
      <div className="form__row">
        <Field label={c.name}>
          <input required minLength={2} value={f.name} onChange={set("name")} placeholder={c.namePh} />
        </Field>
        <Field label={c.reason}>
          <select value={f.type} onChange={(e) => setF({ ...f, type: Number(e.target.value) })}>
            {c.reasons.map((r, i) => <option key={r} value={i}>{r}</option>)}
          </select>
        </Field>
      </div>
      <div className="form__row">
        <Field label={c.date} hint={c.dateHint}>
          <input type="date" min={todayISO()} value={f.date} onChange={set("date")} />
        </Field>
        <Field label={c.time}>
          <input type="time" value={f.time} onChange={set("time")} />
        </Field>
      </div>
      <Field label={c.topic}>
        <textarea required minLength={4} rows={4} value={f.message} onChange={set("message")} placeholder={c.topicPh} />
      </Field>

      <Preview message={message} label={c.preview} />

      <button type="submit" className="btn btn--primary btn--lg" disabled={!valid}>
        <WhatsAppIcon width={20} height={20} /> {c.sendBook}
      </button>
    </form>
  );
}

function SoftwareForm() {
  const { t } = useI18n();
  const c = t.contact;
  const [f, setF] = useState({ name: "", company: "", type: 0, budget: 0, deadline: "", description: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const message = useMemo(() => [
    c.msg.softHello,
    ``,
    `👤 ${c.msg.name}: ${f.name || "—"}`,
    `🏢 ${c.msg.company}: ${f.company || "—"}`,
    `🧩 ${c.msg.type}: ${c.types[f.type]}`,
    `💰 ${c.msg.budget}: ${c.budgets[f.budget]}`,
    `🗓️ ${c.msg.deadline}: ${f.deadline || c.msg.flexible}`,
    ``,
    `📝 ${c.msg.description}:`,
    f.description || "—",
  ].join("\n"), [f, c]);

  const valid = f.name.trim().length > 1 && f.description.trim().length > 9;
  const submit = (e) => { e.preventDefault(); if (valid) openWhatsApp(message); };

  return (
    <form className="form" onSubmit={submit}>
      <div className="form__row">
        <Field label={c.name}>
          <input required minLength={2} value={f.name} onChange={set("name")} placeholder={c.namePh} />
        </Field>
        <Field label={c.company} hint={c.optional}>
          <input value={f.company} onChange={set("company")} placeholder={c.companyPh} />
        </Field>
      </div>
      <div className="form__row">
        <Field label={c.type}>
          <select value={f.type} onChange={(e) => setF({ ...f, type: Number(e.target.value) })}>
            {c.types.map((x, i) => <option key={x} value={i}>{x}</option>)}
          </select>
        </Field>
        <Field label={c.budget}>
          <select value={f.budget} onChange={(e) => setF({ ...f, budget: Number(e.target.value) })}>
            {c.budgets.map((x, i) => <option key={x} value={i}>{x}</option>)}
          </select>
        </Field>
      </div>
      <Field label={c.deadline} hint={c.optional}>
        <input value={f.deadline} onChange={set("deadline")} placeholder={c.deadlinePh} />
      </Field>
      <Field label={c.describe}>
        <textarea required minLength={10} rows={5} value={f.description} onChange={set("description")} placeholder={c.describePh} />
      </Field>

      <Preview message={message} label={c.preview} />

      <button type="submit" className="btn btn--primary btn--lg" disabled={!valid}>
        <WhatsAppIcon width={20} height={20} /> {c.sendSoft}
      </button>
    </form>
  );
}

export default function Contact() {
  const { t } = useI18n();
  const c = t.contact;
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
            <span className="eyebrow eyebrow--light">{c.eyebrow}</span>
            <h2 className="section__title">{c.title} <em>{c.titleEm}</em>.</h2>
            <p>{c.text}</p>

            <ul className="perks">
              {c.perks.map((p) => <li key={p}><CheckIcon width={18} height={18} /> {p}</li>)}
            </ul>

            <a className="contact__direct" href={buildWhatsAppUrl(c.directMsg)} target="_blank" rel="noreferrer">
              <WhatsAppIcon width={22} height={22} />
              <span>
                <strong>{c.directTitle}</strong>
                <small>{c.directSub}</small>
              </span>
            </a>

            <div className="contact__person">
              <img src={PROFILE.photo} alt="" />
              <div>
                <strong>{PROFILE.name}</strong>
                <span>{t.hero.title}</span>
              </div>
            </div>
          </aside>

          <div className="contact__panel reveal reveal--delay">
            {!configured && (
              <div className="alert" role="status">
                <strong>{c.alertTitle}</strong> {c.alertText}
              </div>
            )}

            <div className="tabs" role="tablist" aria-label={c.eyebrow}>
              <button role="tab" aria-selected={tab === "agendar"} className={`tab ${tab === "agendar" ? "is-active" : ""}`} onClick={() => setTab("agendar")}>
                <CalendarIcon width={18} height={18} /> {c.tabBook}
              </button>
              <button role="tab" aria-selected={tab === "software"} className={`tab ${tab === "software" ? "is-active" : ""}`} onClick={() => setTab("software")}>
                <CodeIcon width={18} height={18} /> {c.tabSoftware}
              </button>
            </div>

            <div className="tabs__body" key={tab}>
              {tab === "agendar" ? (
                <>
                  <h3 className="panel__title">{c.bookTitle}</h3>
                  <p className="panel__text">{c.bookText}</p>
                  <BookingForm />
                </>
              ) : (
                <>
                  <h3 className="panel__title">{c.softTitle}</h3>
                  <p className="panel__text">{c.softText}</p>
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
