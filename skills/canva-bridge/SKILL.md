---
name: canva-bridge
description: Conecta Google Antigravity con Canva Connect API v1 para subir activos multimedia (PNG, JPG, GIF, MP4), rellenar plantillas de marca (Autofill) y exportar diseños terminados desde escritorio o Remote Agents en el móvil. Úsala cuando el usuario pida subir renders a Canva, crear piezas desde una plantilla de Canva o exportar diseños de Canva.
---
# Canva Bridge Skill (Canva Connect API v1)

Skill operativa para automatizar el intercambio de activos y generación de piezas entre **Google Antigravity** y **Canva** mediante la API REST oficial (`https://api.canva.com/rest/v1`), compatible con ejecución local y aprobación remota desde el teléfono (**Remote Agents**).

## Requisitos de Entorno (Variables de Entorno)

Antes de ejecutar cualquier operación, verifica que existan las siguientes variables en el archivo `.env` en la raíz del proyecto (nunca las expongas en logs ni commits):

- `CANVA_ACCESS_TOKEN`: Token OAuth 2.0 activo con scopes `asset:write`, `asset:read`, `design:content:write`, `design:content:read`, `brandtemplate:meta:read`, `brandtemplate:content:read`.
- `CANVA_DEFAULT_TEMPLATE_ID`: *(Opcional)* ID de la plantilla de marca base (ej. `EAG...`).

## Capacidades y Comandos Disponibles

El agente opera mediante el ejecutor local `scripts/canva-bridge.mjs` (Node.js 18+ nativo):

1. **Subir activo generado a Canva (`upload`):**
   - Sube imágenes (`.png`, `.jpg`, `.webp`) o animaciones (`.gif`, `.mp4`) directamente a la biblioteca de medios del usuario en Canva.
   - Comando:
     `node scripts/canva-bridge.mjs upload --file "./ruta/archivo.gif" --name "Robert_Design_9x16"`
   - Devuelve el `asset_id` listo para insertar en cualquier plantilla.

2. **Rellenar Plantilla de Marca (`autofill`):**
   - Toma una plantilla de Canva con campos configurados y reemplaza textos e imágenes con los `asset_id` recién subidos.
   - Comando:
     `node scripts/canva-bridge.mjs autofill --template "ID_PLANTILLA" --title "Post_Robert_Design" --data '{"titulo":"ROBERT DESIGN","media_principal":{"type":"image","asset_id":"ASSET_ID"}}'`
   - Devuelve el `design_id` y la `edit_url` directa para abrirla en la app de Canva en el teléfono.

3. **Exportar Diseño Final (`export`):**
   - Renderiza el diseño en `png`, `jpg`, `pdf` o `mp4` y devuelve la URL de descarga temporal.
   - Comando:
     `node scripts/canva-bridge.mjs export --design "DESIGN_ID" --format "png"`

## Protocolo de Ejecución del Agente

1. **Validación previa:** Verifica que exista `.env` con `CANVA_ACCESS_TOKEN`. Si falta o el token expiró (`HTTP 401`), detén la ejecución e indica al usuario cómo renovar el token en el Portal de Desarrolladores de Canva.
2. **Flujo completo de producción (Render → Canva → Móvil):**
   - Paso 1: Ejecuta `upload` con el archivo generado localmente y captura el `asset_id`.
   - Paso 2: Si el usuario indicó una plantilla (`--template`), ejecuta `autofill` inyectando el `asset_id` y los textos solicitados.
   - Paso 3: Entrega al usuario el enlace directo (`edit_url`) para que pueda abrir y ajustar el diseño directamente desde la app móvil de Canva si lo desea, o ejecuta `export` para entregar el archivo final listo para publicar.
3. **Seguridad:** Jamás imprimas el valor completo de `CANVA_ACCESS_TOKEN` en la consola ni en respuestas al usuario.