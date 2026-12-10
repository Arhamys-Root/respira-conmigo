# Respira Conmigo y MedicAer Canarias

Sitio web de Clínica Respira Conmigo y del área de sueño, CPAP y dispositivos de MedicAer. Astro genera HTML estático. El navegador ejecuta JavaScript para buscar y filtrar productos, enviar el formulario de contacto y gestionar fallos de imagen. El catálogo se construye con Papa Parse a partir de la exportación de WooCommerce.

## Instalación y ejecución

Usa Node.js 22.23.4 o superior y npm. La sincronización de imágenes requiere curl y usa Sharp. En Windows, usa `npm.cmd` si PowerShell bloquea `npm.ps1`.

```sh
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev stop
npm run build
npm run check:site
npm run preview
```

Ejecuta estos comandos desde `tasty-transit`. Astro indica las URLs locales al iniciar desarrollo o vista previa.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/pages/index.astro` | Portada y accesos a la clínica y MedicAer |
| `src/pages/[...editorial].astro` y `src/data/editorial-pages.ts` | Páginas clínicas, perfil, instalaciones, servicios y textos legales de revisión |
| `src/pages/medicaer/catalogo/` y `src/data/catalog.ts` | Catálogo, filtros y fichas generadas a partir del CSV |
| `src/pages/recursos/` y `src/data/resource-articles.ts` | Contenidos educativos y enlaces a los servicios relacionados |
| `src/data/site-config.ts` | Navegación, dominio canónico y datos de contacto |
| `src/layouts/`, `src/components/`, `src/styles/` | Estructura común, componentes y paleta |
| `public/brand/` y `public/catalogo-imagenes/` | Logotipo original y fotos del export optimizadas para web |
| `public/_redirects` | Reglas 301 portables al alojamiento |
| `scripts/` | Sincronización de imágenes y comprobación del sitio compilado |

## Actualizar el catálogo

1. Exporta WooCommerce a CSV UTF-8 y reemplaza `src/data/woocommerce-products.csv`. Conserva los encabezados de estado, visibilidad, identificadores y categorías. Para vincular variantes, conserva `Superior` y la referencia SKU o ID del padre.
2. Ejecuta `npm run catalog:images` para descargar imágenes nuevas. El comando usa el CSV del proyecto y conserva las copias WebP ya descargadas. El manifiesto registra cada URL junto a su archivo local. Si falta una imagen local, se usa la referencia HTTPS del export cuando es válida.
3. Ejecuta `npm run build` y revisa los cambios en el listado y las fichas. El identificador se añade al slug para evitar colisiones. Si renombras un producto, añade una redirección de su URL anterior a la nueva.

El archivo de diciembre contiene **147 filas de datos** repartidas entre productos simples, variables, virtuales y variantes, con 85 columnas declaradas. Algunas filas omiten las últimas columnas opcionales. Se importan **65 fichas** de referencias simples o variables publicadas y visibles, con **28 variantes** asociadas. Los productos de servicios, cursos y probióticos se excluyen por el alcance del catálogo respiratorio. Las páginas de servicios se mantienen en su área correspondiente. El importador conserva los nombres, referencias, descripciones, marcas, fotos y atributos disponibles. Las fichas solicitan consulta de disponibilidad. La ficha de alquiler se mantiene en MedicAer como servicio.

El catálogo y las fichas muestran en euros los importes de `Precio normal` del CSV con formato es-ES. Para productos variables, se muestra el precio común o un rango si todas las variantes publicadas y visibles tienen un importe válido. Si solo algunas lo tienen, se muestra «Ver precios por variante». Los importes sin valor positivo válido se muestran como «Consultar precio». La columna `Precio rebajado` queda reservada para una futura decisión comercial con vigencia confirmada.

## Publicación y migración

La [demo de revisión](https://arhamys-root.github.io/respira-conmigo/) se genera en GitHub Pages al actualizar `main`. El flujo de GitHub Actions aplica el prefijo del repositorio y añade `noindex`. El formulario de la demo abre un borrador en la aplicación de correo del visitante.

1. Compila y sirve `dist/` en alojamiento estático con URLs de directorio. Habilita HTTPS, compresión Brotli o gzip para texto, caché para recursos con huella y una página 404 con código HTTP 404 real.
2. Para revisión, protege el entorno de pruebas con acceso privado, con la cabecera `X-Robots-Tag: noindex` o compilando con la variable `STAGING_NOINDEX=1`. En PowerShell ejecuta `$env:STAGING_NOINDEX='1'; npm.cmd run build` y luego `Remove-Item Env:STAGING_NOINDEX` para limpiar la variable. Compila de nuevo para producción y verifica que `origin` en `src/data/site-config.ts` coincida con el dominio definitivo.
3. Conserva una copia del WordPress y sus exportaciones. `public/_redirects` contiene 62 reglas 301 para rutas antiguas de respiraconmigo.com con destino equivalente. `npm run preview` permite comprobarlas localmente. El [inventario de URLs antiguas](./docs/seo/legacy-url-inventory.json) recoge ambos dominios y las rutas pendientes. Adapta las [40 reglas de MedicAer](./docs/seo/medicaercanarias-redirects.txt) al servidor de ese dominio. Tras publicar, comprueba los 301 desde cada dominio y el estado 200 de cada destino.
4. Confirma los datos comerciales, textos legales y permisos con la dirección antes de desplegar. Activa el envío del formulario siguiendo los pasos de la sección siguiente. Conecta Search Console y Perfil de Empresa después de aprobar el dominio. Queda pendiente configurar la medición de clics con eventos genéricos, sin nombres, contactos ni datos de salud.

### Activar el envío del formulario

El formulario usa Netlify Forms para recibir el mensaje desde la página y notificar al buzón correspondiente. Si se publica en otro alojamiento estático, hará falta conectar un receptor compatible.

1. En el proyecto de Netlify activa la detección de formularios y publica de nuevo la carpeta `dist`. Aparecerán `contacto-clinica` y `contacto-medicaer`.
2. Añade una notificación por correo para cada formulario en la configuración de notificaciones. Asigna `isabelzaldua@respiraconmigo.com` a `contacto-clinica` e `info@medicaercanarias.com` a `contacto-medicaer`.
3. Envía un mensaje de prueba para cada área desde el sitio publicado. Confirma que llega al buzón adecuado y que incluye el mensaje, el correo de respuesta y la referencia del producto cuando corresponde.

La vista previa local no procesa envíos reales. [Configurar Netlify Forms](https://docs.netlify.com/manage/forms/setup/) · [Configurar notificaciones](https://docs.netlify.com/manage/forms/notifications/)

## Verificación del plan maestro de diciembre de 2026

| Apartado | Resultado en la propuesta |
| --- | --- |
| §§ 1–3 · Marca, navegación y portada | Dos entradas de la misma jerarquía, logotipo original y bloques de método, áreas, ejercicio, Isabel, clínica, fotobiomodulación, MedicAer, catálogo, proceso y recursos. Se conserva «Nuestros productos» y la paleta solicitada posteriormente. El cierre incluye acceso a la ficha de Google y a la solicitud de cita. Pendientes las fotos clínicas autorizadas y la integración directa de reseñas. |
| §§ 4–13 · Isabel, especialidades y clínica | Perfil propio con trayectoria, docencia y Beca SEPAR. Página principal de fisioterapia respiratoria en Tenerife y páginas de pediatría, adultos, bronquiectasias, vía aérea superior, musculatura, cirugía y oncología, ejercicio, fotobiomodulación y clínica. La revisión clínica del contenido corresponde a dirección. |
| §§ 14–16 · MedicAer, catálogo y enlaces entre áreas | Páginas de sueño y CPAP, alquiler, mascarillas, dispositivos, servicios, poligrafía y MedicAer Care. El catálogo incluye fichas, variantes, precios del CSV y consultas de disponibilidad. Los enlaces desde musculatura, vía aérea superior y sueño van a las referencias de entrenamiento, el recambio PARI cuando está presente y el catálogo de CPAP. Las condiciones de alquiler, MedicAer Care y referencias vigentes requieren confirmación. |
| §§ 17–19 · Preguntas frecuentes, contacto y recursos | Ocho preguntas frecuentes y ocho recursos, con enlaces desde portada. Contacto y consultas de MedicAer separados, WhatsApp, correo, mapa y formulario con mensaje y aceptación de privacidad. Las páginas antiguas de contacto y personal publican horarios distintos. La web nueva ofrece confirmarlo por teléfono. Pendiente activar las notificaciones del formulario y confirmar horario y reserva externa si procede. |
| §§ 20–24 · SEO, migración y revisión de lanzamiento | Una URL clínica canónica, perfil de Isabel indexable, metadatos, sitemap, robots, JSON-LD, 62 reglas 301 para el dominio principal, 40 reglas preparadas para el segundo y 365 URLs históricas en el inventario. Quedan por decidir las rutas antiguas sin equivalencia, revisar resultados en el alojamiento y verificar el Perfil de Empresa de Google. |
| §§ 25–26 · Anexo editorial y fichas prioritarias | Los textos y las acciones de las páginas clínicas y de MedicAer incorporan el anexo. Las familias prioritarias presentes en el CSV tienen fichas o, para el alquiler, página propia. PARI LC Sprint Sinus Year Pack figura como recambio. Flutter y Acapella requieren referencias confirmadas antes de incorporarlos. Las descripciones revisadas mantienen la información del CSV sobre referencias, variantes, precios e imágenes. |
| § 27 · Datos internos | Las tarifas internas del plan quedan fuera de la web. Los precios del catálogo son los del CSV, tal como se solicitó. Pendientes la vigencia comercial, condiciones de alquiler, registro sanitario, validación de textos legales, permisos de fotos y cualquier mención al convenio AMATE. |
| § 28 · Entrega y aceptación | Hay instrucciones de edición, compilación, vista previa, copia del WordPress y migración. El envío del formulario requiere activación y prueba de buzones. El alojamiento definitivo, la revisión visual en dispositivos, la accesibilidad con tecnologías de asistencia, Core Web Vitals y la medición sin datos sanitarios se validan con el equipo responsable. |

### Pruebas ejecutadas

`npm run check:site` comprueba el sitemap, las canónicas, las referencias internas, los destinos 301 y el registro de los formularios sobre el resultado de `npm run build`. La entrega de correos y Core Web Vitals se comprueban en el alojamiento.

### Fuentes

- Plan maestro web de diciembre de 2026 y CSV WooCommerce adjunto.
- [Web actual de Respira Conmigo](https://respiraconmigo.com/) y [perfil profesional publicado](https://respiraconmigo.com/personal/).
- [Web actual de MedicAer](https://medicaercanarias.com/).
- [Logotipo original](https://respiraconmigo.com/wp-content/uploads/2020/05/logoRC.png).
