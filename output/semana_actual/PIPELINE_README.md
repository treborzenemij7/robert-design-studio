# Pipeline Semanal de Video Vertical 9:16 — Robert Design Studio

## Estructura
- `./data/metrics_weights.json`: memoria de rendimiento semanal (pesos por ángulo, gancho, estructura visual y CTA).
- `./output/semana_actual/research_deconstruccion.json`: deconstrucción de tendencias y formatos de alta retención.
- `./output/semana_actual/guiones_semana.json`: lote semanal de 7 guiones (38–40 s) optimizados para retención sin sonido y con audio.
- `./output/semana_actual/video_01.mp4` ... `video_07.mp4`: 7 videos verticales 1080×1920 (H.264 + AAC, zona segura multiplataforma).
- `./output/semana_actual/metadata_01.json` ... `metadata_07.json`: título, descripción, hashtags, fecha y horarios sugeridos (VET, UTC-4).
- `./output/semana_actual/render_pipeline.py`: motor programático de renderizado (paleta oficial + isotipo R∞).
- `./output/semana_actual/feedback_loop.py`: actualización de pesos 24 h post-publicación.

## Regenerar el lote completo
```bash
python3 ./output/semana_actual/render_pipeline.py
```

## Actualizar pesos a las 24 h de publicar
```bash
python3 ./output/semana_actual/feedback_loop.py ./output/semana_actual/reporte_24h_video_01.json
```
