# NUEVO — Backend: datos de publicación e imágenes para plantilla SEO de producto

Este documento añade únicamente los requisitos de backend que no puede resolver de forma segura el frontend. La plantilla SEO, la descripción, compatibilidad, preguntas frecuentes condicionales, canonical y los metadatos se generan en frontend con los campos ya disponibles.

## 1. Estado de publicación verificable

El frontend necesita distinguir una ficha publicada de un borrador u otro registro no destinado al público.

- Añadir `isPublished: boolean` al recurso de producto devuelto por `GET /products/product-mongo/:id` y a la respuesta de `GET /products/store` usada por el sitemap, o garantizar contractualmente que ambos endpoints solo devuelven productos publicados.
- Las fichas no publicadas deben responder `404` en el endpoint público o indicar `isPublished: false`; no deben aparecer en el sitemap.
- Al publicar una ficha, el estado y el resto de los datos SEO deben quedar disponibles en la misma operación para que entre en el sitemap y sea indexable sin edición manual.
- Al retirar una ficha, actualizar el estado de modo que el frontend aplique `noindex` y la excluya del sitemap. Indicar el comportamiento esperado para la URL antigua (404 o redirección permanente a un producto realmente equivalente).
- Proporcionar un `sku` público, estable y único cuando el producto no tenga referencia OEM/propia/distribuidor. Se utiliza como diferenciador visible de título y ficha; no debe ser un identificador interno inventado por el frontend.

## 2. Nombres de archivo para imágenes de producto

El frontend recibe URLs de imágenes ya almacenadas. No puede cambiar el nombre del objeto remoto sin una operación coordinada con el almacenamiento y la base de datos.

- En nuevas cargas, generar nombres legibles a partir de una descripción real disponible (pieza/subcategoría, referencia y secuencia), normalizados para URL; ejemplo ilustrativo: `faro-derecho-qashqai-26010jd90a-01.webp`.
- Conservar la extensión y el formato reales, devolver una URL HTTPS pública y estable y persistirla en el producto.
- Para imágenes existentes, no renombrar objetos sin actualizar las referencias guardadas y conservar una redirección o URL anterior para no romper enlaces indexados.
- Si el backend genera derivados optimizados, conservar proporción y calidad suficientes para identificar visualmente la pieza. El frontend ya usa imágenes adaptables y prioriza la primera fotografía.

## 3. Preguntas de clientes

La página construye preguntas frecuentes solo a partir de hechos comprobables de la ficha y de la información de envío/garantía que ya muestra el sitio. Si se quiere priorizar el texto exacto de consultas reales, se necesita una fuente agregada del sistema de atención o búsqueda.

- Si existe esa fuente, proporcionar únicamente preguntas frecuentes agregadas/anónimas por pieza o categoría, sin datos personales ni texto privado de clientes.
- Cada respuesta debe derivar de campos aprobados de producto o de políticas vigentes; no enviar respuestas inferidas libremente por el backend.
- Esta integración es opcional y no bloquea la plantilla inicial.

## Criterio de aceptación

- La publicación y retirada de fichas se refleja de forma coherente en la página pública, la directiva `robots` y el sitemap.
- Cada URL de imagen nueva mantiene nombre y acceso estables; migraciones existentes no rompen enlaces.
- Las respuestas del API distinguen claramente los datos publicados y los opcionales ausentes, sin rellenar referencias, compatibilidad ni estado con valores inventados.
