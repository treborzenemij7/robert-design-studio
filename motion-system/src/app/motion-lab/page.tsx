"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AnimatedMegaMenu,
  Carousel3DStrip,
  EditorialFooter,
  KineticText,
  RouteTransitionOverlay,
  ScrollStage3D,
  type Carousel3DItem,
  type EditorialFooterVariant,
  type KineticTextVariant,
  type MegaMenuSection,
  type RouteTransitionVariant,
  type ScrollStageLayer,
} from "@/components/motion";

/** Lightweight geometric SVG plate (theme-inheriting, zero broken external images). */
function GeometricPlate({
  index,
  title,
  meta,
}: {
  index: number;
  title: string;
  meta: string;
}) {
  return (
    <div className="relative w-full h-full flex flex-col justify-between p-6 sm:p-8 overflow-hidden">
      <svg
        aria-hidden="true"
        viewBox="0 0 600 360"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        fill="none"
        stroke="currentColor"
      >
        <circle cx={140 + index * 95} cy={180} r={115} strokeWidth="1.2" />
        <circle cx={140 + index * 95} cy={180} r={68} strokeWidth="0.8" strokeDasharray="4 6" />
        <line x1="0" y1={70 + index * 45} x2="600" y2={290 - index * 35} strokeWidth="0.8" />
        <rect x={48 + index * 36} y={48} width="504" height="264" rx="18" strokeWidth="0.6" />
      </svg>
      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.22em] opacity-65">
        <span>Lámina 0{index + 1}</span>
        <span>{meta}</span>
      </div>
      <div className="relative z-10 space-y-1">
        <div className="text-2xl sm:text-3xl font-semibold tracking-tight">{title}</div>
        <div className="text-xs font-mono opacity-65">
          Geometría 3D · transform-only · 60 FPS
        </div>
      </div>
    </div>
  );
}

function FpsMonitor() {
  const [fps, setFps] = useState<number>(60);

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let rafId = 0;
    const loop = (now: number) => {
      frames++;
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-label="Monitor de FPS en tiempo real"
      className="fixed bottom-4 right-4 z-[80] px-3 py-1.5 rounded-full border border-current/25 backdrop-blur-md font-mono text-xs tabular-nums flex items-center gap-2"
      style={{ backgroundColor: "color-mix(in srgb, Canvas 82%, transparent)" }}
    >
      <span className="inline-block w-2 h-2 rounded-full bg-current opacity-80" />
      <span>{fps} FPS</span>
    </div>
  );
}

const MEGA_SECTIONS: MegaMenuSection[] = [
  {
    id: "cases",
    label: "Casos (Cards)",
    layout: "cards",
    items: [
      {
        id: "c1",
        title: "Arquitectura Scroll 3D",
        subtitle: "Alternancia de láminas con expansión focal circular.",
        href: "#scroll-stage",
        badge: "00:03",
        media: <GeometricPlate index={0} title="Stage" meta="Codrops" />,
      },
      {
        id: "c2",
        title: "Transiciones Interlude",
        subtitle: "Dither Bayer 4×4, corte Tear y partículas en canvas.",
        href: "#route-transition",
        badge: "00:13",
        media: <GeometricPlate index={1} title="Overlay" meta="Interlude" />,
      },
      {
        id: "c3",
        title: "Carrusel Curvo 3D",
        subtitle: "Perspectiva lateral, drag elástico y foco al hover.",
        href: "#carousel-3d",
        badge: "00:30",
        media: <GeometricPlate index={2} title="Strip 3D" meta="21ST" />,
      },
    ],
  },
  {
    id: "editorial",
    label: "Módulos (Editorial)",
    layout: "editorial",
    items: [
      {
        id: "e1",
        title: "Tipografía Cinética",
        description: "5 variantes con guardia automática de blur para mantener 60 FPS.",
        href: "#kinetic-text",
        preview: <GeometricPlate index={0} title="KineticText" meta="Animata · 00:19" />,
      },
      {
        id: "e2",
        title: "Footer Monumental & CTA",
        description: "Wordmark enmascarado con parallax y horizonte atmosférico.",
        href: "#editorial-footer",
        preview: <GeometricPlate index={1} title="EditorialFooter" meta="21ST · 00:23" />,
      },
      {
        id: "e3",
        title: "Carrusel de Perspectiva",
        description: "Navegación táctil, wheel y teclado con resorte calibrado.",
        href: "#carousel-3d",
        preview: <GeometricPlate index={2} title="Carousel3DStrip" meta="21ST · 00:30" />,
      },
    ],
  },
];

const STAGE_LAYERS: ScrollStageLayer[] = [
  {
    id: "layer-1",
    label: "Lámina 1: Geometría base",
    content: <GeometricPlate index={0} title="Capas en profundidad" meta="useScroll + rotateX" />,
  },
  {
    id: "layer-2",
    label: "Lámina 2: Alternancia sincronizada",
    content: <GeometricPlate index={1} title="Ritmo y sincronización" meta="useSpring smooth" />,
  },
  {
    id: "layer-3",
    label: "Lámina 3: Expansión focal",
    content: <GeometricPlate index={2} title="Apertura circular" meta="clip-path: circle()" />,
  },
];

const CAROUSEL_ITEMS: Carousel3DItem[] = [
  { id: "k1", title: "ScrollStage3D", subtitle: "Láminas + clip-path circular", tag: "01", content: <GeometricPlate index={0} title="01" meta="Codrops" /> },
  { id: "k2", title: "AnimatedMegaMenu", subtitle: "Altura + contenido interpolado", tag: "02", content: <GeometricPlate index={1} title="02" meta="NavBar" /> },
  { id: "k3", title: "RouteTransitionOverlay", subtitle: "Dither · Tear · Particles", tag: "03", content: <GeometricPlate index={2} title="03" meta="Interlude" /> },
  { id: "k4", title: "KineticText", subtitle: "5 motores tipográficos", tag: "04", content: <GeometricPlate index={3} title="04" meta="Animata" /> },
  { id: "k5", title: "EditorialFooter", subtitle: "Mask & Atmospheric CTA", tag: "05", content: <GeometricPlate index={0} title="05" meta="21ST" /> },
  { id: "k6", title: "Carousel3DStrip", subtitle: "Curvatura 3D + drag/wheel", tag: "06", content: <GeometricPlate index={1} title="06" meta="21ST" /> },
];

const KINETIC_VARIANTS: KineticTextVariant[] = [
  "directionalBlur",
  "lineStagger",
  "springSlide",
  "jitter",
  "offsetBadge",
];

export default function MotionLabPage() {
  const [routeVariant, setRouteVariant] = useState<RouteTransitionVariant>("dither");
  const [routeActive, setRouteActive] = useState(false);
  const [routeTargetLabel, setRouteTargetLabel] = useState("RUTA / PROYECTO");
  const [kineticVariant, setKineticVariant] = useState<KineticTextVariant>("directionalBlur");
  const [replayCount, setReplayCount] = useState(0);
  const [footerVariant, setFooterVariant] = useState<EditorialFooterVariant>("monumentalMask");

  const triggerRouteTransition = useCallback(
    (variant: RouteTransitionVariant, label: string, targetHash?: string) => {
      setRouteVariant(variant);
      setRouteTargetLabel(label);
      setRouteActive(true);
      setTimeout(() => {
        if (targetHash && targetHash.startsWith("#")) {
          document.querySelector(targetHash)?.scrollIntoView({ behavior: "instant" });
        }
        setRouteActive(false);
      }, 620);
    },
    []
  );

  return (
    <div className="min-h-screen">
      {/* Live FPS HUD for QA */}
      <FpsMonitor />

      {/* MODULE 3: RouteTransitionOverlay */}
      <RouteTransitionOverlay
        isActive={routeActive}
        variant={routeVariant}
        label={routeTargetLabel}
      />

      {/* MODULE 2: AnimatedMegaMenu */}
      <div className="sticky top-0 z-50">
        <AnimatedMegaMenu
          brand={
            <span className="font-mono text-xs uppercase tracking-[0.24em] font-semibold">
              Motion Lab · 6 Módulos
            </span>
          }
          sections={MEGA_SECTIONS}
          onNavigate={(href) =>
            triggerRouteTransition(routeVariant, `NAVEGANDO ${href.toUpperCase()}`, href)
          }
          trailing={
            <button
              type="button"
              onClick={() => triggerRouteTransition(routeVariant, `TRANSICIÓN · ${routeVariant.toUpperCase()}`)}
              className="px-3.5 py-1.5 rounded-full border border-current/25 text-xs font-mono uppercase tracking-widest hover:bg-current/10 transition-colors cursor-pointer"
            >
              Probar transición
            </button>
          }
        />
      </div>

      {/* MODULE 1: ScrollStage3D */}
      <div id="scroll-stage">
        <ScrollStage3D
          layers={STAGE_LAYERS}
          headline="Física, geometría y ritmo sincronizado."
          subheadline="Haz scroll para alternar las láminas 3D y disparar la apertura circular focal sobre este titular."
        />
      </div>

      {/* MODULE 3 QA CONTROLS: RouteTransitionOverlay */}
      <section
        id="route-transition"
        className="max-w-5xl mx-auto px-6 py-24 border-t border-current/12 space-y-6"
      >
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-[0.22em] opacity-60">
            Módulo 03 · RouteTransitionOverlay (Interlude)
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Transiciones de ruta seleccionables
          </h2>
          <p className="text-sm opacity-75 max-w-2xl">
            Dispara cada variante para validar tiempos de cobertura, limpieza de canvas en unmount y adaptación al tema activo sin colores impuestos.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {(["dither", "tear", "particles"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => triggerRouteTransition(v, `VARIANTE · ${v.toUpperCase()}`)}
              className={`px-5 py-2.5 rounded-full border text-xs font-mono uppercase tracking-[0.18em] cursor-pointer transition-colors ${
                routeVariant === v
                  ? "border-current bg-current/10"
                  : "border-current/20 hover:border-current/45"
              }`}
            >
              Disparar {v}
            </button>
          ))}
        </div>
      </section>

      {/* MODULE 4: KineticText */}
      <section
        id="kinetic-text"
        className="max-w-5xl mx-auto px-6 py-24 border-t border-current/12 space-y-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-[0.22em] opacity-60">
              Módulo 04 · KineticText (Animata)
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
              Motores tipográficos cinéticos
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setReplayCount((c) => c + 1)}
            className="px-4 py-2 rounded-full border border-current/25 text-xs font-mono uppercase tracking-widest hover:bg-current/10 cursor-pointer"
          >
            Reproducir de nuevo ↻
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {KINETIC_VARIANTS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setKineticVariant(v);
                setReplayCount((c) => c + 1);
              }}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-mono cursor-pointer transition-colors ${
                kineticVariant === v
                  ? "border-current bg-current/10"
                  : "border-current/20 opacity-75 hover:opacity-100"
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-current/15 bg-current/[0.025] p-8 sm:p-12 min-h-[220px] flex flex-col justify-center gap-6">
          <KineticText
            variant={kineticVariant}
            replayKey={replayCount}
            inView={false}
            badge="LIVE QA"
            text={
              kineticVariant === "lineStagger"
                ? "Movimiento preciso.\nCero fricción visual.\nRitmo editorial."
                : "Movimiento preciso con física real."
            }
            className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08]"
          />
          <p className="text-xs font-mono opacity-65">
            Guardia FPS: `directionalBlur` desactiva `filter: blur()` automáticamente si el texto supera 48 caracteres.
          </p>
        </div>
      </section>

      {/* MODULE 6: Carousel3DStrip */}
      <section
        id="carousel-3d"
        className="max-w-6xl mx-auto px-6 py-24 border-t border-current/12 space-y-8"
      >
        <div className="space-y-2 text-center max-w-2xl mx-auto">
          <div className="text-[11px] font-mono uppercase tracking-[0.22em] opacity-60">
            Módulo 06 · Carousel3DStrip (21ST)
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Carrusel horizontal con perspectiva 3D
          </h2>
          <p className="text-sm opacity-75">
            Arrastra con el dedo/mouse, usa scroll horizontal (o Shift + rueda) o las flechas del teclado.
          </p>
        </div>

        <Carousel3DStrip items={CAROUSEL_ITEMS} initialIndex={2} />
      </section>

      {/* MODULE 5: EditorialFooter */}
      <section id="editorial-footer" className="pt-12">
        <div className="max-w-5xl mx-auto px-6 pb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.22em] opacity-60">
            Módulo 05 · EditorialFooter (21ST)
          </div>
          <div className="flex gap-2">
            {(["monumentalMask", "atmosphericCta"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setFooterVariant(v)}
                className={`px-3.5 py-1.5 rounded-full border text-xs font-mono cursor-pointer ${
                  footerVariant === v
                    ? "border-current bg-current/10"
                    : "border-current/20 opacity-75"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <EditorialFooter
          variant={footerVariant}
          wordmark="MOTION"
          ctaTitle="Listo para integrar en tu arquitectura."
          ctaSubtitle="Capas de profundidad vinculadas al scroll + bloque de conversión heredando los estilos de tu tema."
          ctaSlot={
            <form
              onSubmit={(e) => {
                e.preventDefault();
                triggerRouteTransition("particles", "FORMULARIO ENVIADO");
              }}
              className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto"
            >
              <input
                type="email"
                required
                placeholder="tu@correo.com"
                className="flex-1 px-4 py-2.5 rounded-full border border-current/25 bg-transparent text-sm focus:outline-none focus:border-current"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full border border-current font-mono text-xs uppercase tracking-widest cursor-pointer hover:bg-current/10"
              >
                Probar CTA
              </button>
            </form>
          }
          columns={[
            {
              heading: "Módulos",
              links: [
                { label: "ScrollStage3D", href: "#scroll-stage" },
                { label: "RouteTransitionOverlay", href: "#route-transition" },
                { label: "KineticText", href: "#kinetic-text" },
              ],
            },
            {
              heading: "Interacción",
              links: [
                { label: "Carousel3DStrip", href: "#carousel-3d" },
                { label: "EditorialFooter", href: "#editorial-footer" },
              ],
            },
          ]}
          bottomNote={
            <>
              <span>Motion System · QA Lab</span>
              <span>prefers-reduced-motion soportado en los 6 módulos</span>
            </>
          }
        />
      </section>
    </div>
  );
}
