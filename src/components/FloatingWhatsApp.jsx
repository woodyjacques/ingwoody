import { buildWhatsAppUrl } from "../whatsapp";
import { useI18n } from "../i18n/context";
import { WhatsAppIcon } from "./Icons";

export default function FloatingWhatsApp() {
  const { t } = useI18n();
  return (
    <a
      className="fab"
      href={buildWhatsAppUrl(t.contact.directMsg)}
      target="_blank"
      rel="noreferrer"
      aria-label={t.fab.label}
    >
      <WhatsAppIcon width={28} height={28} />
      <span className="fab__pulse" />
    </a>
  );
}
