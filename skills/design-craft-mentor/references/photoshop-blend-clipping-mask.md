# Guía Técnica: Modos de Fusión y Máscara de Recorte en Adobe Photoshop

Este documento estructura en formato JSON la secuencia operativa del tutorial de diseño editorial (`@wattsbranding`) y detalla las herramientas y atajos utilizados en **Adobe Photoshop** para integrar tipografía condensada con fotografía monocromática de alto contraste.

---

## 1. Extracción Estructurada del Video (JSON)

```json
{
  "metadata": {
    "software": "Adobe Photoshop",
    "document_name": "Goals @ 100% (RGB/8)",
    "creator_handle": "@wattsbranding",
    "design_style": "Editorial Typography & High-Contrast Monochrome",
    "typography_copy": "YOUR GOALS DONT CARE ABOUT YOUR EXCUSES."
  },
  "workflow_steps": [
    {
      "step": 1,
      "timestamp_range": "00:00 - 00:04",
      "technique": "Blend on White (Screen)",
      "active_tool": "Move Tool (V)",
      "shortcuts": {
        "macos": "Opt + Shift + S",
        "windows": "Alt + Shift + S"
      },
      "blend_mode": "Screen",
      "description": "Se desplaza el bloque tipográfico blanco hacia la derecha para superponerlo parcialmente sobre el retrato en escala de grises y el fondo negro, activando el modo de fusión Trama (Screen) para mantener visibles las altas luces."
    },
    {
      "step": 2,
      "timestamp_range": "00:05 - 00:09",
      "technique": "Clipping Mask",
      "active_tool": "Move Tool (V)",
      "shortcuts": {
        "macos": "Opt + Cmd + G",
        "windows": "Alt + Ctrl + G"
      },
      "blend_mode": "Normal (Clipped)",
      "description": "Se alinea la tipografía blanca sobre el segundo retrato en blanco y negro y se crea una máscara de recorte para confinar la fotografía estrictamente dentro de los trazos de las letras."
    },
    {
      "step": 3,
      "timestamp_range": "00:10 - 00:15",
      "technique": "Blend on Black (Multiply)",
      "active_tool": "Move Tool (V)",
      "shortcuts": {
        "macos": "Opt + Shift + M",
        "windows": "Alt + Shift + M"
      },
      "blend_mode": "Multiply",
      "description": "Se traslada la tipografía blanca sobre una fotografía con predominancia de tonos claros y medios, aplicando el modo de fusión Multiplicar (Multiply) para fusionar los valores oscuros y crear contraste sobre zonas claras."
    }
  ],
  "tools_inventory": [
    {
      "name": "Move Tool (Herramienta Mover)",
      "shortcut": "V",
      "purpose": "Posicionamiento preciso de capas tipográficas con guías inteligentes (Smart Guides) activas."
    },
    {
      "name": "Horizontal Type Tool (Herramienta Texto Horizontal)",
      "shortcut": "T",
      "purpose": "Creación de bloques tipográficos condensados en caja alta con interlineado compacto."
    },
    {
      "name": "Layer Blending Modes (Modos de Fusión de Capa)",
      "shortcut": "Shift + (+) / (-)",
      "purpose": "Cálculo matemático de luminancia entre la capa tipográfica y la capa fotográfica inferior."
    },
    {
      "name": "Clipping Mask (Máscara de Recorte)",
      "shortcut": "Alt + Ctrl + G / Opt + Cmd + G",
      "purpose": "Enmascaramiento no destructivo utilizando la silueta alfa de la capa base."
    }
  ]
}
```

---

## 2. Descripción Detallada de Herramientas y Atajos Utilizados

### A. Herramientas de la Barra Lateral (Workspace)
1. **Herramienta Mover (`V`):**
   * **Uso en el video:** Es la herramienta activa principal durante toda la demostración (visible en la esquina superior izquierda del panel de herramientas). Permite arrastrar las capas de texto sobre las fotografías utilizando las **Guías Inteligentes** (líneas magenta y etiquetas de distancia en pulgadas como `1.500 in`, `0.740 in`, `2.703 in`) para lograr una alineación exacta respecto a los márgenes del lienzo.
2. **Herramienta Texto Horizontal (`T`):**
   * **Uso en el video:** Empleada previamente para construir el bloque tipográfico jerárquico (*"YOUR GOALS DONT CARE ABOUT YOUR EXCUSES"*), combinando una fuente sans-serif condensada y pesada (*Impact / Bebas / Druk*) para las palabras clave (`DONT CARE`) y variantes más estrechas para los conectores.

### B. Modos de Fusión y Composición de Capas
1. **Blend on White — Modo Trama (`Screen`):**
   * **Atajo:** `Alt + Shift + S` (Windows) / `Opt + Shift + S` (macOS).
   * **Funcionamiento:** Multiplica los valores inversos de las capas. El negro puro (`#000000`) se vuelve transparente, mientras que el blanco (`#FFFFFF`) permanece sólido y brillante. Es ideal cuando la tipografía blanca cruza tanto fondos oscuros como rostros iluminados, manteniendo la legibilidad sobre las sombras.
2. **Clipping Mask — Máscara de Recorte:**
   * **Atajo:** `Alt + Ctrl + G` (Windows) / `Opt + Cmd + G` (macOS).
   * **Funcionamiento:** Utiliza el contorno de la capa inferior (la tipografía) como contenedor para la capa superior (el retrato). Todo píxel de la fotografía que quede fuera de la silueta de las letras se oculta de forma no destructiva, permitiendo reencuadrar la imagen dentro del texto en cualquier momento.
3. **Blend on Black — Modo Multiplicar (`Multiply`):**
   * **Atajo:** `Alt + Shift + M` (Windows) / `Opt + Shift + M` (macOS).
   * **Funcionamiento:** Multiplica la información de color de la capa base por la capa de fusión. En flujos editoriales de alto contraste (habitualmente invirtiendo la capa de texto a negro sobre fondos claros o combinándola con capas de ajuste), elimina los blancos puros y deja visibles únicamente los tonos oscuros de la composición.