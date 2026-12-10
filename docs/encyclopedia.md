# Enciclopedia oficial ElemGirls™ para Emochi

La fuente canónica de personajes es `src/catalog.json`. La enciclopedia extendida se genera automáticamente para que Emochi consuma fichas completas con una estructura estable sin duplicar ni alterar el canon.

## Archivos

- `src/catalog.json`: catálogo canónico actual (250 IDs, EG-001 a EG-250).
- `schemas/encyclopedia-profile.schema.json`: contrato JSON de una ficha individual.
- `scripts/build-encyclopedia.mjs`: transforma el catálogo canónico en perfiles extendidos.
- `public/emochi/catalog.json`: exportación del catálogo compacto para compatibilidad.
- `public/emochi/encyclopedia.json`: exportación extendida con las 250 fichas para Emochi.

## Generación

La tarea `prebuild` ejecuta primero la sincronización del catálogo y luego genera la enciclopedia:

```sh
npm run build
```

También se puede generar directamente:

```sh
node scripts/build-encyclopedia.mjs
```

## Contenido de cada ficha

Cada ID incluye secciones de identidad, apariencia, personalidad, comunicación, vida cotidiana, relaciones, historia, habilidades, contexto de Emochi, datos de juego, canon y metadatos.

Los hechos disponibles se copian de la fuente canónica: nombre, grupo, especie/categoría, emoji, color, personalidad, descripción, capítulo, presencia actual, amistades registradas e imagen oficial.

## Política de canon y campos pendientes

La estructura está completa para los 250 personajes, pero no se inventan datos para rellenar campos. Los valores `null` y las listas vacías significan que el dato todavía no está establecido en la fuente oficial. `metadata.verifiedFields` identifica datos disponibles y `metadata.fieldsAwaitingCanon` enumera los campos que requieren información oficial adicional.

Emochi debe respetar esta distinción: puede improvisar una conversación creativa, pero no presentar una improvisación como historia, relación, poder, apariencia o recuerdo oficial.

## Integración en Emochi

Emochi puede consumir el JSON publicado en:

`/emochi/encyclopedia.json`

La respuesta raíz incluye `version`, `source`, `totalCharacters` y `characters`. Cada elemento de `characters` es una ficha independiente y conserva el ID permanente EG-###.
