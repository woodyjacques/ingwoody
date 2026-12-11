/* Textos de referencia (placeholder). Edita este archivo con tus términos definitivos. */
function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="container max-w-3xl py-12">
      <span className="eyebrow">Legal</span>
      <h1 className="title">{title}</h1>
      <p className="text-sm text-muted">Última actualización: diciembre de 2026.</p>
      <div className="mt-8 grid gap-5 text-ink-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:text-ink">{children}</div>
    </section>
  );
}

export function Terms() {
  return (
    <LegalPage title="Términos de uso">
      <p>Talento es una plataforma operada por Ing. Woody (ingwoody.com) que conecta a desarrolladores junior de habla hispana con empresas. Al crear una cuenta aceptas estos términos.</p>
      <h2>1. Cuentas</h2>
      <p>Debes tener al menos 18 años, usar tu nombre real y un correo que te pertenezca. Eres responsable de la seguridad de tu contraseña.</p>
      <h2>2. Perfiles y examen</h2>
      <p>El examen técnico se califica con inteligencia artificial y es orientativo. Puedes presentarlo una vez cada 30 días. Registramos señales de uso (como cambios de pestaña) para proteger la integridad de la evaluación.</p>
      <h2>3. Empresas y créditos</h2>
      <p>Las empresas compran créditos para contactar candidatos. Un crédito se consume al enviar un contacto. Si el candidato no responde en 48 horas, el crédito se devuelve. Los créditos no vencen y no son reembolsables en dinero.</p>
      <h2>4. Datos de contacto</h2>
      <p>El correo del candidato solo se comparte con la empresa cuando el candidato acepta el contacto, y viceversa.</p>
      <h2>5. Conducta</h2>
      <p>No está permitido publicar información falsa, suplantar a otros ni usar la plataforma para spam. Podemos suspender cuentas que incumplan estas reglas.</p>
      <h2>6. Cambios</h2>
      <p>Podemos actualizar estos términos. Avisaremos los cambios relevantes por correo.</p>
    </LegalPage>
  );
}

export function Privacy() {
  return (
    <LegalPage title="Política de privacidad">
      <p>Explicamos qué datos recogemos en Talento y para qué los usamos.</p>
      <h2>Qué recogemos</h2>
      <p>Correo, contraseña (cifrada), nombre, país, ciudad, stack, enlaces públicos (GitHub, LinkedIn), foto, CV en PDF y tus respuestas del examen técnico. La fecha de nacimiento se usa solo para verificar la mayoría de edad y no se muestra a nadie.</p>
      <h2>Qué es público</h2>
      <p>Tu perfil público muestra nombre, foto, país, stack, puntaje, nivel y el resumen de tu CV. Nunca tu correo, teléfono ni fecha de nacimiento. Puedes ocultar tu perfil cuando quieras.</p>
      <h2>Inteligencia artificial</h2>
      <p>El texto de tu CV y tu stack se envían a un proveedor de IA (Anthropic) para resumir el CV y generar las preguntas del examen. El examen se corrige en nuestros servidores. No se usan para entrenar modelos.</p>
      <h2>Publicidad y medición</h2>
      <p>Usamos el píxel de Meta (Facebook e Instagram) para medir el rendimiento de nuestros anuncios: registra las páginas que visitas y cuándo completas un registro. Si usas un bloqueador de anuncios, el píxel simplemente no se carga y la plataforma funciona igual.</p>
      <h2>Dónde se guardan</h2>
      <p>Base de datos en Clever Cloud; archivos (fotos, CV) en Clever Cloud Cellar; correos a través de Resend; pagos a través de PayPal (no almacenamos datos de tarjetas).</p>
      <h2>Eliminar tu cuenta</h2>
      <p>Desde tu panel puedes eliminar la cuenta. Borramos tus datos y archivos de inmediato.</p>
      <h2>Contacto</h2>
      <p>Para cualquier duda sobre privacidad escribe a hola@talento.ingwoody.com.</p>
    </LegalPage>
  );
}
