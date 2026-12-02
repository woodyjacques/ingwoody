import { WHATSAPP_NUMBER } from "./config";

export const numberIsConfigured = () =>
  /^\d{8,15}$/.test(WHATSAPP_NUMBER) && !/^0+$/.test(WHATSAPP_NUMBER);

// Se usa api.whatsapp.com directamente: la redirección de wa.me
// a veces rompe los emojis del mensaje.
export function buildWhatsAppUrl(message) {
  return `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(message) {
  const a = document.createElement("a");
  a.href = buildWhatsAppUrl(message);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
