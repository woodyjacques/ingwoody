import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { MyProfile } from '../services/juniorService';
import { stackLabel, levelLabel } from '../data/stack';

/** PDF de una página con los datos del perfil, puntaje y un código QR al perfil público. Se genera en el navegador. */
export async function buildProfilePdf(p: MyProfile, publicUrl: string): Promise<Blob> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210;
  const M = 18;
  const ink: [number, number, number] = [21, 32, 27];
  const forest: [number, number, number] = [30, 90, 70];
  const muted: [number, number, number] = [116, 129, 123];

  // Cabecera
  doc.setFillColor(247, 244, 238);
  doc.rect(0, 0, W, 48, 'F');
  doc.setTextColor(...forest);
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.text('TALENTO · PERFIL VERIFICADO', M, 16);
  doc.setTextColor(...ink);
  doc.setFontSize(24);
  doc.text(p.fullName, M, 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...muted);
  doc.text(`${p.city ? `${p.city}, ` : ''}${p.country}`, M, 36);

  // Puntaje
  if (p.score !== null) {
    doc.setFillColor(223, 238, 231);
    doc.roundedRect(W - M - 46, 10, 46, 30, 5, 5, 'F');
    doc.setTextColor(...forest);
    doc.setFont('times', 'bold');
    doc.setFontSize(26);
    doc.text(String(p.score), W - M - 23, 24, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`/100 · ${levelLabel(p.level).toUpperCase()}`, W - M - 23, 33, { align: 'center' });
  }

  let y = 60;
  const section = (title: string) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...forest);
    doc.text(title.toUpperCase(), M, y); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...ink);
  };
  const para = (text: string, width = W - 2 * M - 50) => {
    const lines = doc.splitTextToSize(text, width) as string[];
    doc.text(lines, M, y); y += lines.length * 5.2 + 4;
  };

  section('Stack');
  para([...p.stack.map(stackLabel), ...(p.stackOther ? [p.stackOther] : [])].join(' · ') || 'Sin especificar');
  if (p.bio) { section('Sobre mí'); para(p.bio); }
  if (p.cvSummary) {
    section('Resumen profesional'); para(p.cvSummary.summary);
    if (p.cvSummary.experience) { section('Experiencia'); para(p.cvSummary.experience); }
    if (p.cvSummary.projects?.length) { section('Proyectos'); p.cvSummary.projects.slice(0, 5).forEach((x) => para(`• ${x}`)); }
    if (p.cvSummary.education) { section('Formación'); para(p.cvSummary.education); }
  }
  section('Enlaces');
  if (p.githubUrl) para(`GitHub: ${p.githubUrl}`);
  if (p.linkedinUrl) para(`LinkedIn: ${p.linkedinUrl}`);
  para(`Perfil público: ${publicUrl}`);

  // QR
  const qr = await QRCode.toDataURL(publicUrl, { margin: 1, width: 300, color: { dark: '#15201b', light: '#ffffff' } });
  doc.addImage(qr, 'PNG', W - M - 42, 60, 42, 42);
  doc.setFontSize(8); doc.setTextColor(...muted);
  doc.text('Escanea para ver el perfil,', W - M - 21, 107, { align: 'center' });
  doc.text('escuchar su respuesta y contactar', W - M - 21, 111, { align: 'center' });

  // Pie
  doc.setDrawColor(227, 221, 209);
  doc.line(M, 282, W - M, 282);
  doc.setFontSize(8); doc.setTextColor(...muted);
  doc.text(`Generado por Talento (talento.ingwoody.com), una plataforma creada por Ing. Woody · ${new Date().toLocaleDateString('es')}`, M, 288);

  return doc.output('blob');
}
