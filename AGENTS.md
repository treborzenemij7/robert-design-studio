# AGENTS.md — Robert Design Studio (Antigravity Skills Suite)

Guía operativa, reglas de seguridad y compuertas de verificación para `treborzenemij7/robert-design-studio`.

## 1. Arquitectura de Skills Creativas

- **Skills propias (`skills/`, enlazadas desde `.agent/skills`):** `canva-bridge`, `figma-bridge`, `hyperframes` y `design-craft-mentor`. Conservar intacto el enlace `.agent/skills -> ../skills`.
- **Harness de Seguridad y Diagramas (`.agents/`):**
  - `.agents/hooks.json` + `.agents/scripts/security-guard.mjs`: gate determinista `PreToolUse`.
  - `.agents/rules/security-guardrails.md`: política siempre activa anti-prompt-injection y cero secretos.
  - `.agents/skills/`: `diagram-design` + 5 skills defensivas de `cybersecurity-skills`.

## 2. Regla Cero Secretos (Canva & Figma)

- **Prohibido** leer, imprimir, versionar o guardar en memoria `.env`, `CANVA_ACCESS_TOKEN`, `FIGMA_ACCESS_TOKEN` (`figd_...`) u otras credenciales OAuth. Usa solo `.env.example`.

## 3. Permisos Explícitos & Verification Gates

- **Permitido:** Edición de skills, scripts CLI (`npm run figma`, `npm run canva`, `npm run hyperframes`), diagramas editoriales (`diagram-design`) y auditorías defensivas.
- **Restringido (`force_ask`):** `sudo`, `chmod`, `chown`, escritura en `.env*`, publicación o sobrescritura masiva de diseños externos en Canva.
- **Prohibido (`deny`):** `rm -rf`, `Remove-Item -Recurse -Force`, `git push --force`, `git reset --hard`, `curl | bash`, `irm | iex`, lectura/fuga de `.env` o tokens (`figd_`, AWS, GitHub, API keys).
- **Prueba roja obligatoria:** Valida `.agents/scripts/security-guard.mjs` con entrada inválida (`deny`) antes de confiar en verde; no ocultes exit codes detrás de pipes.
- **Memoria Persistente Fase 2 (Opt-In):** Usa `agentmemory` en loopback (`127.0.0.1:3111`, plantillas en `.agents/agentmemory.env.example` y `.agents/mcp_config.agentmemory.example.json`, modo `noop` sin API key) con `project: "robert-design-studio"` para recordar tokens visuales, presets y decisiones editoriales. Kill-switch: `npx -y @agentmemory/agentmemory@0.9.40 stop`.
