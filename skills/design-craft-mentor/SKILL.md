---
name: design-craft-mentor
description: Sistema de dirección de arte y mentoría activa en diseño gráfico para Robert Design Studio. Úsala en cada proyecto visual, web, branding, social media o motion para aplicar principios editoriales (Modos de Fusión Screen/Multiply, Clipping Masks, jerarquía tipográfica condensada, contraste tonal y grilla) y explicar a Robert el fundamento técnico y su equivalencia entre Photoshop, Figma, CSS/SVG y HyperFrames.
file_names:
    - references/photoshop-blend-clipping-mask.md
    - references/equivalencias-ps-figma-css.md
---
# Design Craft Mentor — Dirección de Arte & Escuela Activa (`Robert Design Studio`)

Esta skill transforma cada entrega técnica o visual en una **práctica real de Diseño Gráfico de alto nivel**, conectando el lenguaje clásico de **Adobe Photoshop / Illustrator** con **Figma**, **CSS/Canvas Web** y **HyperFrames**.

## Regla de Oro Pedagógica (En Cada Proyecto)

Siempre que construyas o edites una pieza visual (landing page, póster, carrusel de Canva, UI en Figma o video en HyperFrames):
1. **Aplica al menos 1 técnica consciente de dirección de arte** (composición por luminancia, *Clipping Mask* no destructivo, contraste de pesos tipográficos, tensión figura-fondo o ritmo de grilla).
2. **Incluye una breve cápsula "Criterio de Diseño Aplicado"** explicando:
   - **Qué decisión visual se tomó y por qué funciona** para el ojo humano (jerarquía, legibilidad, peso óptico).
   - **Cómo se hace en Photoshop / Figma** (atajos reales) vs. **cómo se programó en código** (`mix-blend-mode`, `background-clip: text`, `<clipPath>`, `globalCompositeOperation`).

---

## Las 3 Técnicas Editoriales Base (`@wattsbranding` Protocol)

### 1. Blend on White — Modo Trama (`Screen`)
- **Matemática visual:** $1 - (1 - A)(1 - B)$. El negro puro (`#000000`) desaparece por completo y el blanco (`#FFFFFF`) permanece intacto e ilumina los medios tonos.
- **Cuándo usarla:** Cuando un titular o tu **Isotipo B1** cruza simultáneamente un fondo oscuro y un retrato/objeto iluminado, manteniendo lectura limpia sobre las sombras.
- **Equivalencia multi-herramienta:**
  - **Photoshop:** `Alt + Shift + S` (Win) / `Opt + Shift + S` (Mac) → Modo *Screen (Trama)*.
  - **Figma:** Panel *Layer* → *Screen*.
  - **Web / HyperFrames:** `mix-blend-mode: screen;` o Canvas `ctx.globalCompositeOperation = 'screen'`.

### 2. Clipping Mask — Máscara de Recorte No Destructiva
- **Matemática visual:** La silueta alfa ($\alpha$) de la capa base (tipografía pesada o tu **Isotipo B1 sin letras**) confina estrictamente la textura, fotografía o video superior sin destruir píxeles.
- **Cuándo usarla:** Cuando quieres que una forma icónica (como tu monograma `R + ∞` o un titular condensado en caja alta) **hable por sí sola** revelando textura metálica, retrato editorial o video en movimiento dentro de su contorno.
- **Equivalencia multi-herramienta:**
  - **Photoshop:** `Alt + Ctrl + G` (Win) / `Opt + Cmd + G` (Mac).
  - **Figma:** `Ctrl + Alt + M` / *Use as Mask*.
  - **Web / HyperFrames:** `background-clip: text; color: transparent;` para tipografía, o `<clipPath id="isotipo-b1">` / `mask-image: url(isotipo-robert-negro.svg)` para tu isotipo.

### 3. Blend on Black — Modo Multiplicar (`Multiply`)
- **Matemática visual:** $A \times B$. El blanco puro (`#FFFFFF`) se vuelve 100% transparente y los tonos oscuros se suman con riqueza editorial tipo tinta impresa sobre papel/piel clara.
- **Cuándo usarla:** Composiciones sobre fondos claros, fotografía *high-key* o papel editorial donde el negro y el verde esmeralda profundo deben fundirse orgánicamente con la textura subyacente.
- **Equivalencia multi-herramienta:**
  - **Photoshop:** `Alt + Shift + M` (Win) / `Opt + Shift + M` (Mac) → Modo *Multiply (Multiplicar)*.
  - **Figma:** Panel *Layer* → *Multiply*.
  - **Web / HyperFrames:** `mix-blend-mode: multiply;`.

---

## Checklist de Calidad Gráfica antes de Entregar

- **Contraste Tipográfico:** ¿Hay contraste claro entre el bloque protagonista (sans condensada pesada, `tracking` cerrado, interlineado compacto `0.88–0.95`) y los metadatos secundarios (`tracking` amplio `+0.15em`, peso medio)?
- **Alineación Óptica (Smart Guides):** ¿Los márgenes y ejes respetan una retícula intencional y dejan respirar al **Isotipo B1**?
- **No Destructividad:** ¿Las máscaras y modos de fusión permiten cambiar la foto, textura o copy sin rehacer la pieza desde cero?
