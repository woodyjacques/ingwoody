# Talento · Frontend (React + Vite)

Interfaz de **talento.ingwoody.com**. React 19 + TypeScript + Tailwind v4, con el sistema de diseño de ingwoody.com (paleta oscura con verde menta, títulos serif).

## Desarrollo local

```bash
cd talento
npm install
# .env ya trae VITE_BACKEND_URL (dev) y VITE_BACKEND_URL_PROD (producción); se elige según el modo de Vite
npm run dev               # http://localhost:5174
npm run build             # genera dist/
```

Necesita el API corriendo (ver `../api/README.md`).

## Despliegue en Netlify (sitio nuevo, separado de ingwoody.com)

1. Netlify → **Add new site → Import from Git** → repo `woodyjacques/ingwoody`.
2. **Base directory:** `talento` · **Build command:** `npm run build` · **Publish directory:** `talento/dist` (el `netlify.toml` de esta carpeta ya lo define).
3. No hace falta definir variables en Netlify: `.env` va en el repo y en producción se usan las `*_PROD`.
4. **Domain management → Add domain:** `talento.ingwoody.com`. Como la zona `ingwoody.com` ya está en Netlify DNS, Netlify crea el registro solo y emite el certificado.

Cada `git push` a `main` vuelve a desplegar. Para que el sitio de ingwoody.com no se reconstruya por cambios solo en `talento/` o `api/`, en cada sitio puedes definir *Build settings → Ignore builds* con `git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- . ':!talento' ':!api'` (sitio principal) y `git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- talento` (sitio Talento).

## Rutas

- Público: `/`, `/entrar`, `/registro`, `/registro/junior`, `/registro/empresa`, `/verificar`, `/recuperar`, `/restablecer`, `/u/:slug`, `/contactos/:token`, `/terminos`, `/privacidad`
- Junior: `/junior`, `/junior/perfil`, `/junior/examen`, `/junior/contactos`, `/junior/cuenta`
- Empresa: `/empresa`, `/empresa/buscar`, `/empresa/guardados`, `/empresa/contactos`, `/empresa/creditos`, `/empresa/cuenta`
- Admin: `/admin`, `/admin/juniors`, `/admin/empresas`, `/admin/examenes`, `/admin/pedidos`, `/admin/contactos`, `/admin/configuracion`

## Examen técnico

Selección múltiple: la IA genera 10 preguntas con 4 opciones según el stack del junior; el API entrega una pregunta a la vez (sin la respuesta correcta), controla el tiempo por pregunta y corrige en el servidor al terminar. El resultado muestra la opción elegida, la correcta y una explicación por pregunta.
