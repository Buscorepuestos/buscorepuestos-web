# NUEVO — Rendimiento de páginas públicas de categoría

## Contexto

Las páginas públicas `/categoria/[category]` y `/categoria/[category]/[subcategory]` consultan el catálogo mediante `GET /products/search`. El frontend renderiza las tarjetas desde la respuesta del servidor. Se añadió caché revalidada y una interfaz de carga progresiva, pero la latencia del endpoint sigue determinando cuándo aparecen los productos y cuánto tarda en completarse la navegación.

El problema de restaurar una búsqueda distinta al regresar a `/tienda` se corrigió en frontend; no requiere cambios de backend.

## Solicitud al backend

1. Medir el tiempo de `GET /products/search` con filtros `category`, `subcategory`, `page` y `sortOrder`, en datos y volumen equivalentes a producción. Entregar p50/p95/p99 y duración de base de datos.
2. Revisar el plan de consulta y asegurar índices compatibles con los filtros públicos de categoría y subcategoría, paginación y orden por precio cuando se solicite. Evitar recorrer el catálogo completo o aplicar búsqueda textual para estos filtros.
3. Mantener paginación en servidor y devolver solo campos usados en las tarjetas: `_id`, `title`, `images`, `brand`, `articleModel`, `year`, `mainReference`, `buscorepuestosPrice`, `condition`, `availability`, además de `currentPage`, `totalPages` y `totalResults`.
4. Confirmar que las respuestas son públicas, consistentes y no varían por sesión/cookies. Esto permite cachearlas en la capa web/CDN sin mezclar resultados privados.
5. Si la búsqueda general no puede atender eficientemente este caso, exponer un endpoint público específico de catálogo, manteniendo el contrato de filtros y paginación anterior.
6. Definir invalidación o una duración de caché compatible con la publicación y actualización de productos; el frontend revalida respuestas de categoría cada 300 segundos.

## Criterio de aceptación

- Categoría y subcategoría se resuelven con filtros exactos y resultados paginados, incluidos conteos coherentes.
- Compartir una respuesta cacheada no expone datos privados ni cruza filtros distintos.
- El backend reporta mediciones antes/después; objetivo inicial sugerido: p95 menor a 500 ms para páginas cacheadas en base de datos con índices adecuados, sujeto a la infraestructura real.
- Publicar o actualizar un producto hace que aparezca dentro de la ventana acordada de caché.

## Cambios ya hechos en frontend

- Se agregó caché Next.js con revalidación de 300 segundos para resultados de categoría.
- Se agregó renderizado progresivo con esqueletos para navegación y tarjetas.
- Este documento solicita perfilado y optimización del endpoint; no presupone que falte un endpoint hasta medir el actual.
