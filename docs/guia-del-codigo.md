# Guía del código de Respira Conmigo y MedicAer

Respira Conmigo y MedicAer Canarias comparten un sitio estático construido con Astro. La clínica reúne servicios y recursos educativos. MedicAer presenta su área de sueño, CPAP y dispositivos respiratorios, con un catálogo generado desde una exportación de WooCommerce. Esta guía describe los archivos fuente, sus datos, los recursos públicos y la configuración que permite compilar, verificar y publicar el sitio.

# Cómo leer el proyecto

Los archivos `.astro` suelen empezar con un bloque entre dos líneas `---`. Allí se importan componentes, se leen datos y se calculan los valores de la plantilla. El marcado que sigue usa expresiones entre llaves para producir HTML. Los bloques `<script>` de algunas plantillas aportan comportamiento en el navegador. `Astro.props` contiene los argumentos que recibe cada componente. [Componentes de Astro](https://docs.astro.build/en/basics/astro-components/)

Astro asigna rutas según los nombres de archivo de `src/pages/`. Por ejemplo, `contacto.astro` crea `/contacto/`, un archivo llamado `index.astro` representa su directorio y los nombres entre corchetes indican parámetros. Las plantillas dinámicas implementan `getStaticPaths()` para enumerar los valores que Astro debe compilar. [Rutas de Astro](https://docs.astro.build/en/guides/routing/)

```mermaid
flowchart LR
  CSV["CSV de WooCommerce"] --> Catalogo["catalog.ts"]
  Catalogo --> Rutas["Portada, catálogo y fichas"]
  Editorial["Datos editoriales y artículos"] --> Rutas
  Rutas --> Layout["BaseLayout y componentes"]
  CSS["global.css"] --> Layout
  Layout --> Dist["HTML y otros archivos en dist"]
  Public["Recursos de public"] --> Dist
  Dist --> Navegador["Navegador"]
```

# Páginas y rutas

| Archivo | Qué contiene y qué genera |
| --- | --- |
| `src/pages/index.astro` | La portada. Presenta las dos áreas, el método de trabajo, servicios, ejercicio adaptado, perfil profesional, instalaciones, MedicAer, recursos y enlaces de contacto y opiniones. Busca tres IDs de producto en el catálogo para el bloque destacado y renderiza los que están disponibles en los datos. Define los datos estructurados de la portada. |
| `src/pages/[...editorial].astro` | Plantilla común de las páginas informativas. `getStaticPaths()` toma cada `slug` de `editorial-pages.ts`; los puntos suspensivos permiten slugs de varios niveles como `medicaer/sueno-y-cpap`. Pinta el encabezado y las secciones de texto. Usa el grupo de la página para seleccionar enlaces, llamadas a la acción y algunos datos estructurados. Tiene integraciones específicas para el índice de recursos y referencias relacionadas del catálogo. |
| `src/pages/recursos/[articulo].astro` | Genera una página por entrada de `resource-articles.ts` bajo `/recursos/`. Usa el título, la introducción y las secciones del artículo. Añade navegación hacia los recursos y enlaces relacionados. |
| `src/pages/preguntas-frecuentes.astro` | Contiene las preguntas y respuestas de la web. Las dibuja como desplegables de HTML nativo con `details` y `summary`. Incluye los metadatos de la página mediante el layout compartido. |
| `src/pages/contacto.astro` | Reúne datos de contacto de la clínica y de MedicAer, mapa, anclas y formulario. En GitHub Pages prepara un borrador en la aplicación de correo del visitante. En la compilación para Netlify registra los formularios de ambos destinatarios y envía la consulta al que corresponde. |
| `src/pages/medicaer/catalogo/index.astro` | Genera el listado completo de productos, los controles de búsqueda y categoría, un contador y un estado vacío. Cada tarjeta incluye atributos `data-search` y `data-category` que usa su script. El listado se entrega como HTML y los controles se habilitan cuando el script está listo. |
| `src/pages/medicaer/catalogo/[producto].astro` | Genera una ficha por producto a partir del slug. Presenta nombre, información comercial, precio, fotos, atributos y variantes cuando hay datos. Los enlaces de contacto pueden incluir la referencia del producto para identificar la consulta. |
| `src/pages/catalogo-imagenes/[variante].webp.ts` | Endpoint de archivos WebP. Enumera las variantes derivadas de imágenes locales del catálogo y usa Sharp para producir los archivos de menor ancho. El nombre construye rutas que el navegador recibe en `srcset`. |
| `src/pages/sitemap.xml.ts` | Construye el XML de URLs canónicas. Combina portada, contacto, FAQ, índice del catálogo, páginas editoriales, artículos y fichas. Convierte cada ruta en una URL absoluta con el dominio configurado. |
| `src/pages/robots.txt.ts` | Devuelve texto plano que permite el rastreo y declara la URL del sitemap. La decisión de indexación de la demo y del entorno de revisión se aplica en el HTML mediante `noindex`. |
| `src/pages/404.astro` | Página de error con enlaces para recuperar la navegación y metadatos `noindex`. Astro compila `404.html`. La respuesta con estado HTTP 404 depende del servidor que sirve ese archivo. |

## Qué hace el JavaScript del navegador

- **Catálogo.** Divide la búsqueda en términos normalizados y comprueba que todos aparezcan en el texto de cada tarjeta. Combina esa condición con la categoría seleccionada. Lee una categoría inicial de `?categoria=`, actualiza la visibilidad y el contador y permite limpiar el filtro sin recargar la página.
- **Contacto.** Lee `motivo` y `producto` de la URL. Valida el motivo contra las opciones disponibles y limita la referencia que muestra. Comprueba el mensaje, prepara los campos y hace un POST al receptor del alojamiento. Para una cita usa `contacto-clinica`; para los demás motivos usa `contacto-medicaer`. Deshabilita temporalmente el botón y comunica éxito o error. La recepción y el correo dependen de la configuración de Netlify descrita en el README.
- **Imágenes.** El componente de imagen maneja el error de carga para mostrar el contenido alternativo del contenedor. El menú móvil y las preguntas frecuentes usan elementos desplegables nativos.

# Estructura común y componentes

| Archivo | Qué contiene |
| --- | --- |
| `src/layouts/BaseLayout.astro` | Plantilla HTML en español. Recibe título, descripción, imagen social y opciones de metadatos. Genera URL canónica, Open Graph, tarjeta social y JSON-LD opcional. Importa `global.css`. Construye cabecera, accesos de contacto, logo responsive, navegación en escritorio y móvil, enlace para saltar al contenido, pie y acceso flotante a WhatsApp. Inserta el cuerpo de cada página en el `slot`. |
| `src/components/PageHead.astro` | Encabezado visible dentro de una página. Recibe `title`, `lead`, `parent` y `compact`. Presenta el H1, la introducción y, cuando se pasa una página padre, el enlace de orientación. El elemento `head` del documento se construye en `BaseLayout`. |
| `src/components/LinkList.astro` | Componente de listas de enlaces. Lee pares de etiqueta y destino y pasa los destinos por `siteHref()`. Se reutiliza en bloques editoriales y en la portada. |
| `src/components/ProductImage.astro` | Genera el contenedor de imagen y el texto alternativo. Consulta dimensiones y variantes, compone `srcset` y `sizes` y decide la prioridad de carga a partir de sus props. Incluye una presentación de respaldo para imágenes ausentes o que fallan. |

# Datos del sitio

| Archivo | Contenido y uso |
| --- | --- |
| `src/data/site-config.ts` | Dominio canónico, teléfono en formato de lectura y marcado, correos, dirección, redes sociales y enlace al mapa. Contiene las rutas de clínica y catálogo, los enlaces de contacto por motivo y los grupos de navegación general, clínica y MedicAer. |
| `src/data/site-paths.ts` | Trabaja con `import.meta.env.BASE_URL`. `siteHref()` añade el prefijo de despliegue a enlaces internos desde la raíz y deja pasar URLs externas. `withoutSiteBase()` retira el prefijo cuando se necesita la ruta editorial o canónica. Estas funciones permiten servir la demo dentro de un subdirectorio. |
| `src/data/editorial-pages.ts` | Define los datos de las páginas informativas mediante objetos TypeScript con slug, título, introducción, grupo y secciones según la entrada. Incluye servicios respiratorios, ejercicio, perfil de Isabel, clínica, páginas de MedicAer, índice de recursos y textos legales. El slug se usa en las rutas y el grupo selecciona el contexto de la plantilla. |
| `src/data/resource-articles.ts` | Define ocho artículos sobre sinusitis, musculatura respiratoria, respiración nasal y sueño, higiene nasal, bronquiectasias, PIM y PEM, fisioterapia en bebés y preparación para cirugía. Los datos alimentan el índice de recursos, las páginas individuales y el sitemap. |
| `src/data/woocommerce-products.csv` | Exportación WooCommerce en UTF-8. Contiene ID, SKU, tipo de fila, estado, visibilidad, nombre, categorías, descripciones, precios, fotos y atributos. Las filas de variante indican la referencia del padre en `Superior`. |
| `src/data/catalog.ts` | Importador y modelo del catálogo. Carga el CSV, comprueba los encabezados y errores relevantes, interpreta filas y exporta `products`, `categories` y `normalize()`. Las páginas consumen este resultado preparado durante la compilación. |
| `src/data/catalog-copy.ts` | Descripciones revisadas que el importador asocia con IDs concretos. Permite afinar el texto público de productos seleccionados con independencia de las siguientes exportaciones del CSV. |
| `src/data/catalog-images.json` | Manifiesto persistente de imágenes. Cada clave es una URL de origen y su valor es la ruta de una copia local WebP. Lo escribe el script de sincronización y lo consulta el importador. |
| `src/data/catalog-image-sizes.ts` | Recibe una ruta de imagen, comprueba que corresponda a un WebP local del catálogo y lee sus dimensiones con Sharp. Guarda la consulta de metadatos en memoria. Devuelve las variantes de 320 y 640 px que sean menores que el original. Lo usan tanto el componente de imagen como el endpoint que escribe las variantes. |

## Cómo se convierte una fila en una ficha

1. `catalog.ts` carga el CSV como texto con `import.meta.glob()` y lo pasa a Papa Parse con encabezados. Revisa las columnas obligatorias y maneja las filas del export que omiten columnas opcionales al final.
2. Selecciona referencias simples o variables que cumplen las condiciones de publicación, visibilidad y alcance del catálogo respiratorio. Normaliza texto para clasificar y buscar, limpia descripciones y construye un slug que incorpora el ID para evitar colisiones.
3. Asocia variantes publicadas y visibles usando su vínculo con el padre. Recoge atributos, referencias, fotos y precios. Las URLs de imágenes con copia local se resuelven a través del manifiesto. Cuando corresponde se conserva una URL HTTPS válida del export.
4. Lee el importe de `Precio normal` y lo formatea en euros con la configuración regional `es-ES`. Para productos variables muestra precio común o rango si todos los importes de variante son válidos. Si solo algunos son válidos, remite a los precios por variante. La ausencia de importe positivo se refleja como una consulta de precio.
5. Con el resultado, Astro crea la URL de cada ficha, el listado y sus filtros, las entradas del sitemap y las referencias destacadas de la portada.

# Estilos globales y responsive

`src/styles/global.css` es la hoja compartida. Empieza por los valores de diseño y reglas base de la página. Después define contenedores, tipografía, enlaces, foco visible, cabecera y navegación. Sigue con botones, portada, cuadrículas, secciones editoriales, encabezados, pie, catálogo, formularios, galerías y FAQ. Las reglas específicas de cada conjunto controlan los espacios, la alineación, el tamaño de las imágenes y el comportamiento al enfocar o pasar el puntero. Astro incorpora la hoja a través del import de `BaseLayout.astro`. [Estilos en Astro](https://docs.astro.build/en/guides/styling/)

| Media query | Efecto principal |
| --- | --- |
| Hasta `25rem`, unos 400 px | Reduce la separación de la cabecera y el relleno horizontal del botón principal. |
| De `22rem` a `37.99rem`, unos 352 a 608 px | Compacta la portada y muestra sus dos entradas en columnas con espaciado y tipografía adaptados. |
| Desde `38rem`, unos 608 px | Amplía los márgenes de `.wrap`. Las entradas, bloques partidos, filtros y catálogo pasan a dos columnas. Los pasos y el pie pasan a tres. |
| Desde `63rem`, unos 1008 px | Ajusta el bloque de entrada de la portada. El catálogo y los pasos pasan a cuatro columnas. |
| Desde `72rem`, unos 1152 px | Muestra la navegación de escritorio y el texto del botón de cita. Oculta el menú móvil. |
| `prefers-reduced-motion` y `hover: hover` | Ajusta el movimiento a la preferencia del usuario y aplica algunos efectos visuales de ratón solo cuando el dispositivo admite hover. |

Las equivalencias en píxeles toman 16 px como valor inicial de referencia. Los cinco anchos de 640, 768, 1024, 1280 y 1536 px sirven para leer el comportamiento resultante. Los umbrales de la tabla son los que declaran las media queries de la hoja actual. Las imágenes tienen además reglas de selección de tamaño mediante el atributo HTML `sizes`.

# Recursos públicos y migración SEO

| Archivo o carpeta | Contenido |
| --- | --- |
| `public/brand/respira-conmigo.png` | Logotipo PNG conservado como recurso de marca. |
| `public/brand/respira-conmigo.webp` | Logo WebP que usa la cabecera y candidato grande de su `srcset`. |
| `public/brand/respira-conmigo-180.webp` | Candidato pequeño de 180 px para el logo adaptable. |
| `public/brand/respira-conmigo-social.png` | Imagen social de 1200 × 630 usada como valor predeterminado en los metadatos. |
| `public/favicon.png` | Icono de 32 × 32 px que el layout enlaza en la cabecera HTML. Usa el símbolo del logotipo. |
| `public/favicon.ico` | Versión de compatibilidad con tamaños de 16, 32 y 64 px. |
| `public/catalogo-imagenes/*.webp` | 88 fotos locales del catálogo con nombres derivados de la URL de origen. El manifiesto `catalog-images.json` identifica la procedencia de cada archivo. Astro copia estos originales y genera aparte las variantes de ancho. |
| `public/_redirects` | Reglas 301 de rutas históricas de Respira Conmigo con equivalencia en la web nueva. Se copian a `dist/_redirects`. La vista previa las interpreta y el alojamiento debe soportar ese formato o aplicar reglas equivalentes. |
| `docs/seo/legacy-url-inventory.json` | Inventario histórico de ambos dominios. Cada registro recoge URL, ruta, destino propuesto y estado de revisión. Sirve para seguir pendientes y preparar la migración. |
| `docs/seo/medicaercanarias-redirects.txt` | Reglas preparadas para el dominio anterior de MedicAer. Es una referencia de despliegue para el servidor que reciba las peticiones de ese dominio. |

# Scripts, configuración y despliegue

| Archivo | Qué hace |
| --- | --- |
| `scripts/sync-catalog-images.mjs` | Lee el CSV con Papa Parse, recoge URLs de imágenes, reutiliza las copias disponibles, descarga las pendientes con curl y usa Sharp para escribir WebP con nombres derivados de las URLs. Actualiza el manifiesto e informa de las descargas pendientes. Por defecto lee el CSV del proyecto y admite una ruta como argumento. |
| `scripts/check-site.mjs` | Recorre la salida en `dist/`. Comprueba cobertura y unicidad del sitemap, canónicas, existencia de enlaces internos y anclas, validez de redirecciones 301 y HTML esperado del formulario según el modo de compilación. También verifica el `noindex` de la demo y del 404. |
| `astro.config.mjs` | Define el prefijo de rutas con `PAGES_BASE_PATH` y usa `/` como valor predeterminado. |
| `preview.config.mjs` | Configura Vite para servir la compilación como sitio de varias páginas. Lee el sitemap y `_redirects` de `dist` para resolver redirecciones y normalizar rutas de directorio. Devuelve el HTML del 404 con código HTTP 404 para rutas ausentes. |
| `package.json` | Declara el proyecto como módulo, la versión mínima de Node, los scripts npm y las dependencias. Astro construye el sitio, Lucide aporta iconos, Papa Parse lee CSV, Sharp procesa imágenes y Vite sirve la vista previa. |
| `package-lock.json` | Fija el árbol de versiones directas y transitivas e incluye información de resolución e integridad. `npm ci` lo utiliza para instalaciones reproducibles. |
| `tsconfig.json` | Extiende la configuración estricta de Astro para TypeScript, incluye tipos generados y excluye la salida `dist`. |
| `.github/workflows/pages.yml` | Flujo de GitHub Actions que se ejecuta al actualizar `main` o manualmente. Instala dependencias con Node 24, compila, ejecuta la comprobación, sube `dist` y despliega en GitHub Pages. Establece el prefijo del repositorio y las variables de demo y noindex. |
| `.gitignore` | Excluye dependencias, salida de compilación, tipos generados, archivos de entorno indicados, logs y configuración local de algunos editores. |
| `.vscode/extensions.json` | Recomienda la extensión de Astro en Visual Studio Code. |
| `.vscode/launch.json` | Define un lanzamiento de desarrollo en la terminal de VS Code. Para iniciar el servidor en segundo plano desde consola se aplica el comando de `AGENTS.md`. |
| `AGENTS.md` | Instrucciones de trabajo del repositorio. Indica el modo de desarrollo en segundo plano, los comandos de estado, parada y logs y las guías de Astro pertinentes. |
| `README.md` | Documentación de instalación, desarrollo, importación de catálogo, despliegue, migración, activación de Netlify Forms y verificaciones del proyecto. |

## Directorios generados

- `node_modules/` se crea con la instalación de npm y contiene las dependencias.
- `.astro/` agrupa tipos y otros archivos generados por Astro.
- `dist/` es el resultado publicable. Contiene las páginas HTML, `404.html`, `robots.txt`, `sitemap.xml`, los recursos públicos y los archivos de cliente compilados bajo `_astro/`.

# Dónde empezar para hacer un cambio

| Cambio | Archivos que conviene abrir |
| --- | --- |
| Teléfono, correo, menú o enlace a cita | `src/data/site-config.ts` y, si cambia el marcado de cabecera o pie, `src/layouts/BaseLayout.astro`. |
| Texto de un servicio o de una página de MedicAer | `src/data/editorial-pages.ts`. Si cambia el patrón visual de varias páginas, abrir también `src/pages/[...editorial].astro`. |
| Añadir un recurso educativo | `src/data/resource-articles.ts`. Un slug único alimenta la ruta individual y el sitemap. |
| Incorporar productos o renovar fotos | `src/data/woocommerce-products.csv`. Ejecutar la sincronización de imágenes y compilar. Revisar la ficha y las redirecciones si cambia un slug. |
| Mejorar la búsqueda o el selector de categoría | `src/pages/medicaer/catalogo/index.astro`. Revisar `normalize()` o `classify()` en `src/data/catalog.ts` si cambia el criterio de datos. |
| Ajustar navegación móvil, columnas o espacios | `src/styles/global.css`. Consultar el marcado en `BaseLayout.astro` o en la página afectada. |
| Cambiar el formulario o sus destinos | `src/pages/contacto.astro` para campos y lógica. Consultar `README.md` para el registro y las notificaciones de Netlify. |
| Resolver una URL antigua | Buscarla en `docs/seo/legacy-url-inventory.json` y aplicar la regla en el archivo correspondiente al dominio de origen cuando exista un destino equivalente. |

## Comandos habituales

```powershell
npm.cmd ci
npm.cmd run dev -- --background
npm.cmd run astro -- dev status
npm.cmd run astro -- dev logs
npm.cmd run astro -- dev stop
npm.cmd run build
npm.cmd run check:site
npm.cmd run preview
```

`check:site` lee la última compilación. Ejecuta `build` antes de comprobar los cambios. La vista previa sirve esa misma salida, por lo que permite revisar el HTML y las redirecciones compiladas.
