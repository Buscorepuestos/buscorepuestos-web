# NUEVO — Backend para taxonomía SEO y páginas por vehículo

Este documento contiene únicamente los datos/contratos que faltan para completar el nuevo ticket. Las páginas actuales de categoría/subcategoría, el filtrado paginado por categoría y el endpoint de productos relacionados ya existen; el perfilado del endpoint de categorías está documentado por separado en `ticket-9-backend-category-navigation-performance.md`.

## Situación encontrada en frontend

- Existen `/categoria/{categoria}` y `/categoria/{categoria}/{subcategoria}`, con metadatos básicos, breadcrumbs visuales y enlaces HTML a sus productos.
- Las fichas enlazan a categoría y subcategoría. Los enlaces de marca/modelo actualmente llevan a la tienda con una búsqueda, no a landings canónicas indexables.
- Se consume `GET /products/categories`, `GET /products/search` con filtros de categoría/subcategoría y `GET /products/related/:id`.
- Los contratos disponibles no exponen un árbol agregado con cantidades publicadas por categoría, subcategoría, marca y modelo ni datos de demanda/ventas. El frontend no puede determinar cuáles combinaciones deben priorizarse sin recorrer el catálogo o publicar rutas delgadas.

## NUEVO: endpoint agregado de taxonomía pública

Proporcionar un endpoint público cacheable, por ejemplo `GET /products/seo-taxonomy`, que devuelva únicamente nodos que cumplen el umbral de indexación configurado. La respuesta debe basarse en productos publicados y visibles públicamente, y agrupar aliases de categoría que compartan una URL canónica.

Contrato propuesto:

```json
{
  "generatedAt": "2026-12-01T12:00:00.000Z",
  "minimumProducts": 3,
  "categories": [
    {
      "name": "Alumbrado",
      "slug": "alumbrado",
      "productCount": 420,
      "searches30d": 1800,
      "sales90d": 35,
      "subcategories": [
        {
          "name": "Iluminación interior",
          "slug": "iluminacion-interior",
          "productCount": 18,
          "searches30d": 75,
          "sales90d": 4,
          "brands": [
            {
              "name": "BMW",
              "slug": "bmw",
              "productCount": 8,
              "models": [
                {
                  "name": "Serie 3 E46",
                  "slug": "serie-3-e46",
                  "productCount": 3
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

Los campos de demanda pueden omitirse si no hay medición fiable; no deben inventarse. Si no se dispone de búsquedas ni ventas agregadas, devolver al menos los conteos de producto para que el frontend pueda evitar páginas vacías y dejar el orden por conteo. No incluir información de compradores ni consultas identificables.

## NUEVO: reglas de publicación e indexación

- Los conteos deben excluir borradores, retirados y registros no visibles en la tienda.
- Acordar el umbral de productos por nodo. El frontend aplica provisionalmente un mínimo de 3 productos para categoría/subcategoría; backend debe confirmar o devolver el umbral oficial.
- Exponer nodos de marca/modelo solo cuando alcancen el umbral acordado dentro de su padre categoría/subcategoría.
- Proporcionar nombres y slugs estables; si cambia un slug, conservar una resolución/redirección permanente desde el slug anterior.
- Al publicar, retirar o modificar categoría, subcategoría, marca o modelo de un producto, actualizar la taxonomía dentro de la ventana de caché acordada.
- Indicar `lastModified` por nodo, o equivalente, para construir `lastmod` en el sitemap.

## Compatibilidad con búsqueda y enlaces de producto

Confirmar que `GET /products/search` soporta filtros combinados exactos para `category`, `subcategory`, `brand` y `model`, además de paginación y `totalResults`. Los valores de filtros deben resolverse por slug o el endpoint de taxonomía debe exponer los valores exactos de API que el frontend debe enviar.

El endpoint `GET /products/related/:id` debe priorizar y etiquetar relaciones comprobables: categoría/subcategoría, vehículo (marca/modelo/generación), referencias equivalentes y otros productos recomendados. Devolver solo productos públicos y publicados. Si ya satisface esas condiciones, no se requiere cambio; basta confirmar el comportamiento.

## Aceptación backend

1. La respuesta del árbol refleja conteos reales del catálogo publicado y no contiene nodos vacíos.
2. Categoría → subcategoría → marca → modelo es navegable con slugs estables y filtros exactos.
3. La prioridad por demanda/ventas solo usa métricas agregadas disponibles y documenta su ventana temporal.
4. Publicar/retirar un producto actualiza conteos y nodos de taxonomía dentro del SLA de caché acordado.
5. El endpoint es público, cacheable y no filtra datos privados; se documentan p95/p99 y límites de respuesta.
