# Cómo abrir la visualización

## Para revisarla en local

### Opción A · Doble clic sobre `index.html`

Funciona directamente. Los datos están embebidos como `data/bundle.js`, así que el navegador no necesita pedirlos por red.

### Opción B · Servidor local

Si prefieres trabajar con servidor (recomendado si vas a editar archivos):

```bash
cd visualizacion
python3 -m http.server 8080
```

Después abre **http://localhost:8080** en el navegador.

Alternativas equivalentes:

```bash
npx http-server -p 8080
# o
php -S localhost:8080
```

## Para la entrega

La PEC3 pide subir un PDF con la **URL pública** de la visualización. Para eso hay que publicar la carpeta `visualizacion/` en un sitio accesible. La opción recomendada es **GitHub Pages**: gratis, estable y con URL bonita.

Las instrucciones completas están en `../publicar_en_github_pages.md`.

## Estructura

```
visualizacion/
├── index.html
├── css/style.css
├── js/main.js
├── data/
│   ├── bundle.js              ← datos embebidos como variable global (carga en file://)
│   ├── bundle.json            ← misma información en JSON, para referencia
│   └── hotel_bookings_clean.csv
├── README_COMO_ABRIR.md
```

## Tecnologías

- HTML + CSS + JavaScript vanilla.
- **Plotly.js 2.35** desde CDN.
- **Google Fonts** (Inter y Source Serif Pro).

Sin conexión a internet, las fuentes y Plotly no cargan y los gráficos no se dibujan. Para grabar el vídeo, asegúrate de tener internet activo.

## Dependencias para volver a generar los datos

Solo si necesitas regenerar `bundle.js` o el CSV limpio. Requiere Python 3 con `pandas`. Toda la lógica está en `entrega_pec3_visualizacion/01_exploracion/explorar_dataset.py` (carpeta de trabajo, fuera de la entrega final).

## Compatibilidad

Probado con Chrome 138 (headless) sobre `file://` y sobre `http://localhost`. Funciona en navegadores modernos (Chrome, Firefox, Safari, Edge).
