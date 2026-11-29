#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

function loadDotEnv() {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve("/home/antigravity/.env"),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf8");
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eqIdx = line.indexOf("=");
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (!(key in process.env)) {
          process.env[key] = val;
        }
      }
      return envPath;
    }
  }
  return null;
}

loadDotEnv();

const TOKEN = process.env.FIGMA_ACCESS_TOKEN;
const BASE_URL = "https://api.figma.com/v1";

if (!TOKEN) {
  console.error("ERROR: Falta la variable de entorno FIGMA_ACCESS_TOKEN");
  process.exit(1);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
      args[key] = val;
    } else {
      args._.push(argv[i]);
    }
  }
  return args;
}

(async () => {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];
  const fileKey = args.file;
  const nodeId = (args.node || "").replace("-", ":");

  try {
    if (command === "export") {
      const format = args.format || "svg";
      const scale = args.scale || "2";
      const res = await fetch(
        `${BASE_URL}/images/${fileKey}?ids=${encodeURIComponent(nodeId)}&format=${format}&scale=${scale}`,
        { headers: { "X-Figma-Token": TOKEN } }
      );
      const data = await res.json();
      const imageUrl = data.images?.[nodeId];
      if (!imageUrl) throw new Error("No se pudo generar la URL de exportación desde Figma.");

      const fileRes = await fetch(imageUrl);
      const buffer = Buffer.from(await fileRes.arrayBuffer());
      const outPath = path.resolve(args.out || `./figma-export.${format}`);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, buffer);

      console.log(JSON.stringify({ status: "ok", saved_to: outPath }, null, 2));
    } else if (command === "inspect") {
      const res = await fetch(
        `${BASE_URL}/files/${fileKey}/nodes?ids=${encodeURIComponent(nodeId)}`,
        { headers: { "X-Figma-Token": TOKEN } }
      );
      const data = await res.json();
      console.log(JSON.stringify(data.nodes?.[nodeId]?.document || data, null, 2));
    } else {
      console.log("Uso: node scripts/figma-bridge.mjs <export|inspect> --file KEY --node ID [--format svg|png]");
    }
  } catch (err) {
    console.error("ERROR:", err.message);
    process.exit(1);
  }
})();
