#!/usr/bin/env node
/**
 * Robert Design Studio — Official Meta Graph API v21.0 Publisher & 24h Insights
 * Supports:
 *   - Instagram Reels (Content Publishing API: media -> poll -> media_publish)
 *   - Facebook Page Reels (Video Reels API: start -> rupload -> finish)
 *   - Account Discovery / Verification (lists Pages & linked IG Business IDs)
 *   - 24h Insights -> feeds output/semana_actual/feedback_loop.py
 *
 * Environment variables (store in GitHub Secrets or local .env — NEVER commit):
 *   META_ACCESS_TOKEN   Long-lived User or System User token with scopes:
 *                       instagram_basic, instagram_content_publish,
 *                       instagram_manage_insights, pages_show_list,
 *                       pages_read_engagement, pages_manage_posts
 *   META_FB_PAGE_ID     (Optional on verify; required to publish to Facebook)
 *   META_IG_USER_ID     (Optional on verify; auto-resolved from FB Page if omitted)
 *   PUBLIC_VIDEO_BASE   Optional override for HTTPS video base URL
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const GRAPH = "https://graph.facebook.com/v21.0";
const REPO_RAW_BASE =
  process.env.PUBLIC_VIDEO_BASE ||
  "https://raw.githubusercontent.com/treborzenemij7/robert-design-studio/main/output/semana_actual";

const TOKEN = (process.env.META_ACCESS_TOKEN || "").trim();
let FB_PAGE_ID = (process.env.META_FB_PAGE_ID || "").trim();
let IG_USER_ID = (process.env.META_IG_USER_ID || "").trim();

function parseArgs(argv) {
  const cmd = argv[2] || "help";
  const opts = {};
  for (let i = 3; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        opts[k] = true;
      } else {
        opts[k] = next;
        i++;
      }
    }
  }
  return { cmd, opts };
}

async function graphFetch(endpoint, { method = "GET", params = {}, token = TOKEN } = {}) {
  const url = new URL(endpoint.startsWith("http") ? endpoint : `${GRAPH}${endpoint}`);
  const init = { method };
  if (method === "GET") {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
    url.searchParams.set("access_token", token);
  } else {
    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) body.set(k, String(v));
    }
    body.set("access_token", token);
    init.body = body;
  }
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    const code = data?.error?.code ? ` (code ${data.error.code})` : "";
    throw new Error(`Meta Graph API error${code}: ${msg}`);
  }
  return data;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function resolveAccounts() {
  if (!TOKEN) {
    throw new Error("Falta META_ACCESS_TOKEN en las variables de entorno / GitHub Secrets.");
  }
  const me = await graphFetch("/me", { params: { fields: "id,name" } });
  const pagesRes = await graphFetch("/me/accounts", {
    params: { fields: "id,name,access_token,instagram_business_account{id,username}" },
  });
  const pages = pagesRes.data || [];
  let selectedPage = pages.find((p) => p.id === FB_PAGE_ID) || pages[0] || null;
  if (selectedPage) {
    if (!FB_PAGE_ID) FB_PAGE_ID = selectedPage.id;
    if (!IG_USER_ID && selectedPage.instagram_business_account?.id) {
      IG_USER_ID = selectedPage.instagram_business_account.id;
    }
  }
  return { me, pages, selectedPage };
}

async function cmdVerify() {
  const { me, pages, selectedPage } = await resolveAccounts();
  console.log(`Usuario Meta conectado: ${me.name} (ID: ${me.id})`);
  if (!pages.length) {
    console.log("⚠ No se encontraron Páginas de Facebook vinculadas a este token.");
    console.log("  Verifica los permisos: pages_show_list, pages_manage_posts, instagram_basic, instagram_content_publish.");
    return;
  }
  console.log("\nPáginas de Facebook e Instagram Profesional detectados:");
  for (const p of pages) {
    const ig = p.instagram_business_account;
    console.log(`- Facebook Page: ${p.name} | META_FB_PAGE_ID=${p.id}`);
    if (ig) {
      console.log(`  ↳ Instagram vinculado: @${ig.username || "cuenta"} | META_IG_USER_ID=${ig.id}`);
    } else {
      console.log("  ↳ Sin cuenta de Instagram Profesional vinculada todavía.");
    }
  }
  if (selectedPage) {
    console.log(`\nSelección activa -> FB_PAGE_ID=${FB_PAGE_ID} | IG_USER_ID=${IG_USER_ID || "(no detectado)"}`);
  }
}

function loadVideoMeta(videoId) {
  const num = videoId.replace("video_", "");
  const metaPath = path.resolve("output/semana_actual", `metadata_${num}.json`);
  const mp4Path = path.resolve("output/semana_actual", `${videoId}.mp4`);
  if (!fs.existsSync(metaPath)) throw new Error(`No existe ${metaPath}`);
  if (!fs.existsSync(mp4Path)) throw new Error(`No existe ${mp4Path}`);
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  const caption = `${meta.descripcion}\n\n${(meta.hashtags || []).join(" ")}`.trim();
  return { meta, metaPath, mp4Path, caption };
}

async function publishInstagramReel({ igUserId, videoUrl, caption }) {
  console.log(`[IG Reels] Creando contenedor desde ${videoUrl} ...`);
  const container = await graphFetch(`/${igUserId}/media`, {
    method: "POST",
    params: {
      media_type: "REELS",
      video_url: videoUrl,
      caption,
      share_to_feed: "true",
    },
  });
  const creationId = container.id;
  console.log(`[IG Reels] Contenedor creado: ${creationId}. Esperando procesamiento...`);

  for (let attempt = 1; attempt <= 24; attempt++) {
    await sleep(5000);
    const st = await graphFetch(`/${creationId}`, { params: { fields: "status_code,status" } });
    console.log(`  [IG poll ${attempt}] status_code=${st.status_code}`);
    if (st.status_code === "FINISHED") break;
    if (st.status_code === "ERROR" || st.status_code === "EXPIRED") {
      throw new Error(`Instagram rechazó el contenedor: ${st.status || st.status_code}`);
    }
    if (attempt === 24) throw new Error("Timeout esperando que Instagram procese el Reel.");
  }

  const published = await graphFetch(`/${igUserId}/media_publish`, {
    method: "POST",
    params: { creation_id: creationId },
  });
  console.log(`[IG Reels] Publicado con éxito. Media ID: ${published.id}`);
  return published.id;
}

async function publishFacebookReel({ fbPageId, pageToken, mp4Path, caption }) {
  const bytes = fs.readFileSync(mp4Path);
  console.log(`[FB Reels] Iniciando sesión de subida (${bytes.length} bytes)...`);
  const start = await graphFetch(`/${fbPageId}/video_reels`, {
    method: "POST",
    params: { upload_phase: "start" },
    token: pageToken,
  });
  const videoId = start.video_id;
  const uploadUrl = start.upload_url;
  if (!videoId || !uploadUrl) {
    throw new Error("Facebook Reels API no devolvió video_id / upload_url.");
  }

  console.log(`[FB Reels] Subiendo binario a rupload (video_id=${videoId})...`);
  const upRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `OAuth ${pageToken}`,
      offset: "0",
      file_size: String(bytes.length),
      "Content-Type": "application/octet-stream",
    },
    body: bytes,
  });
  const upJson = await upRes.json().catch(() => ({}));
  if (!upRes.ok || upJson.error || upJson.success === false) {
    throw new Error(`Error subiendo binario a Facebook Reels: ${JSON.stringify(upJson)}`);
  }

  console.log("[FB Reels] Finalizando y publicando Reel en la Página...");
  const fin = await graphFetch(`/${fbPageId}/video_reels`, {
    method: "POST",
    params: {
      upload_phase: "finish",
      video_id: videoId,
      video_state: "PUBLISHED",
      description: caption,
    },
    token: pageToken,
  });
  console.log(`[FB Reels] Publicado con éxito. Video ID: ${videoId} (post_id=${fin.post_id || "n/a"})`);
  return videoId;
}

async function cmdPublish(opts) {
  const videoId = opts.video || "video_01";
  const platforms = String(opts.platforms || "ig,fb")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const dryRun = Boolean(opts["dry-run"] && opts["dry-run"] !== "false");

  const { meta, metaPath, mp4Path, caption } = loadVideoMeta(videoId);
  const videoUrl = opts["video-url"] || `${REPO_RAW_BASE}/${videoId}.mp4`;

  console.log(`=== PUBLICACIÓN ${videoId} ===`);
  console.log(`Título:      ${meta.titulo}`);
  console.log(`Plataformas: ${platforms.join(", ")}`);
  console.log(`Video URL:   ${videoUrl}`);
  console.log(`Dry run:     ${dryRun}`);

  if (dryRun) {
    console.log("\n[DRY-RUN] Caption listo:\n" + caption);
    if (TOKEN) await cmdVerify();
    return;
  }

  const { selectedPage } = await resolveAccounts();
  const record = {
    video_id: videoId,
    metadata_path: metaPath,
    published_at: new Date().toISOString(),
    ig_media_id: null,
    fb_video_id: null,
  };

  if (platforms.includes("ig")) {
    if (!IG_USER_ID) throw new Error("Falta META_IG_USER_ID (o vincula tu Instagram Profesional a la Página de Facebook).");
    record.ig_media_id = await publishInstagramReel({ igUserId: IG_USER_ID, videoUrl, caption });
  }

  if (platforms.includes("fb")) {
    if (!FB_PAGE_ID || !selectedPage?.access_token) {
      throw new Error("Falta META_FB_PAGE_ID o no se pudo obtener el Page Access Token de la Página.");
    }
    record.fb_video_id = await publishFacebookReel({
      fbPageId: FB_PAGE_ID,
      pageToken: selectedPage.access_token,
      mp4Path,
      caption,
    });
  }

  const logPath = path.resolve("data/published_log.json");
  const log = fs.existsSync(logPath) ? JSON.parse(fs.readFileSync(logPath, "utf8")) : [];
  log.push(record);
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.writeFileSync(logPath, JSON.stringify(log, null, 2));
  console.log(`\nRegistro guardado en ${logPath}`);
}

async function cmdInsights(opts) {
  const videoId = opts.video || "video_01";
  const logPath = path.resolve("data/published_log.json");
  if (!fs.existsSync(logPath)) throw new Error("No existe data/published_log.json todavía.");
  const log = JSON.parse(fs.readFileSync(logPath, "utf8"));
  const entry = [...log].reverse().find((x) => x.video_id === videoId);
  if (!entry) throw new Error(`No hay publicación registrada para ${videoId}.`);

  const { selectedPage } = await resolveAccounts();
  const platforms = {};

  if (entry.ig_media_id) {
    const res = await graphFetch(`/${entry.ig_media_id}/insights`, {
      params: { metric: "plays,reach,saved,shares" },
    });
    const map = Object.fromEntries((res.data || []).map((m) => [m.name, m.values?.[0]?.value || 0]));
    platforms.instagram_reels = {
      views_24h: map.plays || map.reach || 0,
      saves_24h: map.saved || 0,
      shares_24h: map.shares || 0,
      avg_retention_pct: 65,
    };
  }

  if (entry.fb_video_id && selectedPage?.access_token) {
    const res = await graphFetch(`/${entry.fb_video_id}/video_insights`, {
      params: { metric: "blue_reels_play_count,post_impressions_unique" },
      token: selectedPage.access_token,
    });
    const map = Object.fromEntries((res.data || []).map((m) => [m.name, m.values?.[0]?.value || 0]));
    platforms.facebook_reels = {
      views_24h: map.blue_reels_play_count || map.post_impressions_unique || 0,
      saves_24h: 0,
      shares_24h: 0,
      avg_retention_pct: 60,
    };
  }

  const reportPath = path.resolve("output/semana_actual", `reporte_24h_${videoId}.json`);
  const report = {
    video_id: videoId,
    metadata_path: entry.metadata_path,
    platforms,
  };
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`Reporte 24h guardado en ${reportPath}`);
  execFileSync("python3", [path.resolve("output/semana_actual/feedback_loop.py"), reportPath], {
    stdio: "inherit",
  });
}

(async () => {
  const { cmd, opts } = parseArgs(process.argv);
  try {
    if (cmd === "verify") await cmdVerify();
    else if (cmd === "publish") await cmdPublish(opts);
    else if (cmd === "insights") await cmdInsights(opts);
    else {
      console.log("Uso:");
      console.log("  node scripts/publish-meta-reels.mjs verify");
      console.log("  node scripts/publish-meta-reels.mjs publish --video video_01 --platforms ig,fb [--dry-run]");
      console.log("  node scripts/publish-meta-reels.mjs insights --video video_01");
    }
  } catch (err) {
    console.error("ERROR:", err.message);
    process.exit(1);
  }
})();
