import { buildWhatsAppUrl } from "../whatsapp";
import { WhatsAppIcon } from "./Icons";

export default function FloatingWhatsApp() {
  return (
    <a
      className="fab"
      href={buildWhatsAppUrl("¡Hola Woody! Vi tu página y quiero hablar contigo.")}
      target="_blank"
      rel="noreferrer"
      aria-label="Escribir por WhatsApp"
    >
      <WhatsAppIcon width={28} height={28} />
      <span className="fab__pulse" />
    </a>
  );
}
