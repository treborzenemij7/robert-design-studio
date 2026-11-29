# Robert Design Studio

Suite de **Skills para Google Antigravity** (Desktop y Remote Agents) diseñada para automatizar flujos creativos entre **Figma**, **HyperFrames** (HTML → Video) y **Canva Connect API v1**.

## Skills Incluidas

| Skill | Ruta | Descripción |
| :--- | :--- | :--- |
| **`canva-bridge`** | [`skills/canva-bridge/`](./skills/canva-bridge/SKILL.md) | Sube activos multimedia (`PNG`, `JPG`, `GIF`, `MP4`), rellena plantillas de marca (*Autofill*) y exporta diseños finales mediante Canva Connect REST API v1. |
| **`figma-bridge`** | [`skills/figma-bridge/`](./skills/figma-bridge/SKILL.md) | Extrae vectores `SVG`, imágenes `PNG` de alta resolución e inspecciona nodos/estilos directamente desde URLs de Figma usando Figma REST API v1. |
| **`hyperframes`** | [`skills/hyperframes/`](./skills/hyperframes/SKILL.md) | Motor determinista para crear, animar y renderizar videos desde HTML/CSS/GSAP cuadro por cuadro, con presets editoriales, referencias de motion y CLI integrada. |
| **`design-craft-mentor`** | [`skills/design-craft-mentor/`](./skills/design-craft-mentor/SKILL.md) | Sistema de dirección de arte y escuela activa: aplica Modos de Fusión (`Screen` / `Multiply`), *Clipping Masks* y jerarquía editorial explicando su equivalencia entre Photoshop, Figma y CSS/SVG. |

> Nota: El directorio `.agent/skills` apunta automáticamente a `skills/` para compatibilidad inmediata al abrir este repositorio como workspace en Antigravity.

---

## Configuración Rápida

1. Clona el repositorio y entra al directorio:
   ```bash
   git clone https://github.com/treborzenemij7/robert-design-studio.git
   cd robert-design-studio
   ```

2. Crea tu archivo `.env` a partir de `.env.example` (protegido por `.gitignore`):
   ```bash
   cp .env.example .env
   ```
   Completa tus credenciales:
   - `CANVA_ACCESS_TOKEN` (OAuth 2.0 en Canva Developers)
   - `CANVA_DEFAULT_TEMPLATE_ID` *(opcional)*
   - `FIGMA_ACCESS_TOKEN` (Personal Access Token de Figma)

---

## Uso Rápido por CLI (Node.js 18+)

### 1. Figma Bridge
```bash
# Exportar un nodo de Figma a SVG o PNG
npm run figma -- export --file "FILE_KEY" --node "1:2" --format "svg" --out "./assets/logo.svg"

# Inspeccionar estructura y colores de un nodo
npm run figma -- inspect --file "FILE_KEY" --node "1:2"
```

### 2. Canva Bridge
```bash
# Subir un activo generado a Canva
npm run canva -- upload --file "./assets/render.mp4" --name "Robert_Design_9x16"

# Rellenar una plantilla de marca (Autofill)
npm run canva -- autofill --template "ID_PLANTILLA" --title "Post_Robert_Design" --data '{"titulo":"ROBERT DESIGN"}'

# Exportar un diseño terminado
npm run canva -- export --design "DESIGN_ID" --format "png"
```

### 3. HyperFrames
```bash
# Inicializar o validar una composición de video HTML
npm run hyperframes -- --help
```

---

## Instalación Global de las Skills en Antigravity

Si deseas sincronizar estas skills en tu carpeta global `~/.gemini/skills/`:

```bash
mkdir -p ~/.gemini/skills
cp -r skills/* ~/.gemini/skills/
```
