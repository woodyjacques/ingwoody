# Ing. Woody — Portada personal

Landing page personal hecha con **React + Vite**. Presenta quién soy, mis
servicios como desarrollador full-stack, mis redes sociales y un apartado de
contacto que abre **WhatsApp** con el mensaje ya redactado, tanto para
agendar una reunión como para cotizar un software.

## 1. Pon tu número de WhatsApp (obligatorio)

Edita `src/config.js` y cambia la constante:

```js
export const WHATSAPP_NUMBER = "00000000000";
```

Formato internacional, solo dígitos, sin `+`, espacios ni guiones.
Ejemplo para Honduras (+504 9999-9999): `"50499999999"`.

Mientras el número no esté configurado, el formulario muestra un aviso amarillo.

## 2. Personaliza textos, redes y fotos

Los textos de la interfaz están en `src/i18n/translations.js`, en español (por
defecto), inglés y francés. Edita cada texto en los tres idiomas.

El resto está en `src/config.js`:

- `PROFILE`: nombre, marca y rutas de las fotos.
- `SOCIALS`: tus redes (TikTok, Instagram, YouTube, GitHub, Workana, Linktree).
- `SKILLS`: tecnologías. Los servicios se editan en las traducciones.

Las fotos están en `public/img/`:

- `foto-1.jpeg`: retrato de portada (también menú, contacto y favicon).
- `foto-2.jpeg`: foto principal de "Sobre mí".
- `foto-3.jpeg`: foto secundaria tipo polaroid en "Sobre mí".

Para cambiarlas, reemplaza los archivos o apunta `PROFILE.photo`,
`PROFILE.photoAlt` y `PROFILE.photoCasual` a nuevas imágenes.

## Idioma y tema

- **Idioma**: selector ES / EN / FR en el menú. Español por defecto; la elección
  se guarda en el navegador (`localStorage`, clave `ingwoody.lang`).
- **Tema**: oscuro por defecto, con interruptor sol/luna en el menú. Se guarda en
  `ingwoody.theme`. Los colores del tema oscuro están al final de `src/index.css`
  bajo `[data-theme="dark"]`.

## 3. Proyectos y videos

- **Sitios en producción**: `DEPLOYED_SITES` en `src/config.js` (nombre, URL,
  descripción y captura en `public/projects/`). Al hacer clic se abre el sitio.
- **Repos de GitHub**: se cargan en vivo desde la API pública de GitHub
  (`GITHUB_USER` en `src/config.js`) y se muestran en un slider automático.
  Si la API falla, se muestra `FALLBACK_REPOS`. Los repos sin descripción en GitHub muestran un texto
  genérico: agrega la descripción en GitHub y aparecerá sola.
- **Videos (YouTube)**: `YOUTUBE_VIDEOS`, en un slider automático. Al hacer clic
  en una tarjeta se abre el video directamente en YouTube.
- **Reels**: `TIKTOK_VIDEOS`, slider automático con el reproductor oficial de
  TikTok por video. Solo hace falta el ID (el número al final de la URL del video).
  Las publicaciones de fotos no se reproducen en el embed; usa solo videos.
- Los sliders se pausan al pasar el cursor o tocar, y la velocidad se ajusta con
  la prop `seconds` de `AutoSlider`.

## 4. Ejecutar y publicar

```bash
npm install        # solo la primera vez
npm run dev        # desarrollo: http://localhost:5173
npm run build      # genera la carpeta dist/ lista para publicar
npm run preview    # prueba la versión de producción
```

La carpeta `dist/` se puede subir a Vercel, Netlify, GitHub Pages o cualquier
hosting estático.

## Estructura

```
src/
├── config.js              # Datos personales, redes, sitios y número de WhatsApp
├── i18n/
│   ├── translations.js    # Textos en es / en / fr
│   └── context.jsx        # Proveedor de idioma y hook useI18n
├── theme.js               # Tema claro/oscuro (oscuro por defecto)
├── whatsapp.js            # Construye y abre el enlace de WhatsApp
├── useReveal.js           # Animación de aparición al hacer scroll
├── index.css              # Estilos (paleta natural, responsivo)
└── components/
    ├── Nav.jsx            # Menú fijo con versión móvil
    ├── Hero.jsx           # Portada con foto y llamadas a la acción
    ├── About.jsx          # Sobre mí, estadísticas y tecnologías
    ├── Services.jsx       # Servicios de desarrollo
    ├── Projects.jsx       # Sitios en producción (Netlify) + repos de GitHub en vivo
    ├── Videos.jsx         # Sección Videos (YouTube)
    ├── TikTokReels.jsx    # Sección Reels: slider de TikToks
    ├── AutoSlider.jsx     # Slider automático infinito reutilizable
    ├── Socials.jsx        # Tarjetas de redes sociales
    ├── Contact.jsx        # Pestañas: agendar reunión / desarrollar software
    ├── Footer.jsx
    ├── FloatingWhatsApp.jsx
    └── Icons.jsx
```

## Talento (talento.ingwoody.com)

Este repositorio también contiene la plataforma **Talento** para desarrolladores junior:

- `talento/` — frontend (React + Vite + Tailwind). Se despliega como **otro sitio de Netlify** con base directory `talento`. Ver `talento/README.md`.
- `api/` — backend (NestJS + MySQL en Clever Cloud). Ver `api/README.md` para variables, DNS (correo, subdominios) y despliegue.

El sitio principal solo enlaza a Talento (menú y sección "¿Estudias ingeniería?").
