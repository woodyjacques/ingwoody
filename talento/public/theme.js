// Aplica el tema guardado antes de pintar, para que no parpadee. Va en archivo aparte (no inline)
// para que la política de contenido (CSP) del sitio pueda prohibir scripts en línea.
try { document.documentElement.dataset.theme = localStorage.getItem('talento.theme') || 'dark'; }
catch (e) { document.documentElement.dataset.theme = 'dark'; }
