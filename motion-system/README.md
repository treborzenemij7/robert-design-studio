# Motion System (6 Módulos · React/Next.js + TypeScript + motion/react + Lenis)

Sistema modular de movimiento, física, geometría y sincronización diseñado para integrarse en cualquier proyecto React/Next.js **sin imponer paletas ni tokens de color** (hereda `currentColor`, `Canvas`/`CanvasText` y tus clases Tailwind).

## Dependencias
```bash
npm install motion lenis
```
*(Proyecto completo listo para ejecutar localmente: `npm install && npm run typecheck && npm run dev` → abrir `/motion-lab`.)*

## Módulos en `src/components/motion/`
1. **`ScrollStage3D.tsx`** — Láminas 3D vinculadas al scroll (`useScroll` + `useSpring` + `useTransform`) + expansión `clip-path: circle()` sobre titular display.
2. **`AnimatedMegaMenu.tsx`** — Navbar con indicador compartido (`layoutId`), altura interpolada vía `ResizeObserver`, grilla de tarjetas (`cards`) y lista editorial con preview sincronizado al hover (`editorial`).
3. **`RouteTransitionOverlay.tsx`** — Transiciones de ruta `dither` (matriz Bayer 4×4 en canvas), `tear` (corte partido `clip-path`) y `particles` (canvas ligero con cleanup seguro en unmount).
4. **`KineticText.tsx`** — 5 variantes (`directionalBlur`, `lineStagger`, `springSlide`, `jitter`, `offsetBadge`) con guardia automática de FPS (`maxBlurChars = 48`).
5. **`EditorialFooter.tsx`** — Variantes `monumentalMask` (wordmark gigante con textura enmascarada y parallax) y `atmosphericCta` (capas de profundidad + CTA/form).
6. **`Carousel3DStrip.tsx`** — Carrusel 3D horizontal con `perspective`, rotación lateral, drag elástico, rueda horizontal/Shift-wheel y navegación por teclado.

## Puntos de ajuste (`src/components/motion/motion-config.ts`)
- **Easings (`MOTION_EASE`):** `expoOut [0.16, 1, 0.3, 1]`, `curtain [0.76, 0, 0.24, 1]`, `editorial [0.22, 1, 0.36, 1]`.
- **Resortes (`MOTION_SPRING`):** `snappy` (420/34), `weighted` (260/28), `scrollSmooth` (140/26), `carousel` (220/26).
- **Duraciones (`MOTION_DURATION`):** `fast 0.22s`, `base 0.42s`, `routeCover 0.52s`, `staggerLine 0.065s`.
- **`clip-path`:** `focalOrigin` y `clipRadiusRange` en `ScrollStage3D` (`circleClipPath()`).
- **Fallback móvil y accesibilidad:** desactiva `rotateX/Y` en `< 768px` para `ScrollStage3D`, reduce ángulo a `45%` en `Carousel3DStrip`, recorta partículas de `120 → 56` en móvil y respeta `prefers-reduced-motion` en los 6 módulos + `SmoothScrollProvider`.
