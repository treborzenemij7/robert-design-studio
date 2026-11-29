---
name: figma-bridge
description: Conecta Antigravity Remote con la API REST de Figma para extraer vectores SVG, nodos, estilos y exportar imágenes directamente desde una URL de Figma sin depender del plugin de escritorio.
---
# Figma Bridge Skill (REST API v1)

Permite leer archivos, frames y exportar vectores/imágenes desde Figma en sesiones remotas (`antigravity.google.com/remote`) utilizando `FIGMA_ACCESS_TOKEN`.

## Extracción desde URL de Figma

Cuando el usuario comparta un enlace de Figma (ej. `https://www.figma.com/design/FILE_KEY/Nombre?node-id=1-2`):
1. Extrae `FILE_KEY` de la ruta (`/design/<FILE_KEY>/` o `/file/<FILE_KEY>/`) y convierte `node-id` reemplazando `-` por `:` (ej. `1:2`).
2. Ejecuta el script `scripts/figma-bridge.mjs` para descargar el SVG o PNG en alta resolución dentro del workspace.

## Comandos

- **Exportar nodo a SVG o PNG:**
  `node scripts/figma-bridge.mjs export --file "FILE_KEY" --node "1:2" --format "svg" --out "./assets/logo-figma.svg"`
- **Inspeccionar estructura y colores del nodo:**
  `node scripts/figma-bridge.mjs inspect --file "FILE_KEY" --node "1:2"`