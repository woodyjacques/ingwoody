import { PROFILE, SOCIALS } from "../config";
import { useI18n } from "../i18n/context";
import { SOCIAL_ICONS } from "./Icons";

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <img src={PROFILE.photo} alt="" />
          <div>
            <strong>{PROFILE.brand}</strong>
            <span>{t.hero.title}</span>
          </div>
        </div>
        <div className="footer__socials">
          {SOCIALS.map((s) => {
            const Icon = SOCIAL_ICONS[s.id];
            return (
              <a key={s.id} href={s.url} target="_blank" rel="noreferrer" aria-label={s.label} title={s.label}>
                <Icon width={20} height={20} />
              </a>
            );
          })}
        </div>
        <p className="footer__copy">
          © {new Date().getFullYear()} {PROFILE.name}. {t.footer.made}
        </p>
      </div>
    </footer>
  );
}
