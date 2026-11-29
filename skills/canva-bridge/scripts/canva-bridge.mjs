#!/usr/bin/env node
/**
 * Canva Bridge Executor — Canva Connect REST API v1
 * Supports:
 *   node scripts/canva-bridge.mjs upload   --file "./path/file.png" --name "Asset_Name"
 *   node scripts/canva-bridge.mjs autofill --template "EAG..." --title "Design_Title" --data '{...}'
 *   node scripts/canva-bridge.mjs export   --design "DAG..." --format "png"
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const API_BASE = 'https://api.canva.com/rest/v1';

function loadDotEnv() {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve('/home/antigravity/.env'),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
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

function getAccessToken() {
  loadDotEnv();
  const token = process.env.CANVA_ACCESS_TOKEN;
  if (!token || !token.trim()) {
    console.error(
      JSON.stringify({
        ok: false,
        error: 'MISSING_CANVA_ACCESS_TOKEN',
        message:
          'Falta CANVA_ACCESS_TOKEN en .env. Genera o renueva un token OAuth 2.0 en el Portal de Desarrolladores de Canva (https://www.canva.com/developers/) con los scopes asset:write, asset:read, design:content:write, design:content:read, brandtemplate:meta:read, brandtemplate:content:read.',
      })
    );
    process.exit(1);
  }
  return token.trim();
}

async function canvaFetch(endpoint, options = {}, token) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    ...(options.headers || {}),
  };
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }

  if (res.status === 401) {
    console.error(
      JSON.stringify({
        ok: false,
        status: 401,
        error: 'UNAUTHORIZED_OR_EXPIRED_TOKEN',
        message:
          'CANVA_ACCESS_TOKEN inválido o expirado (HTTP 401). Renueva el token OAuth 2.0 en el Portal de Desarrolladores de Canva y actualiza .env.',
        details: json,
      })
    );
    process.exit(1);
  }

  if (!res.ok) {
    console.error(
      JSON.stringify({
        ok: false,
        status: res.status,
        error: json?.code || 'CANVA_API_ERROR',
        message: json?.message || `Error HTTP ${res.status} en ${endpoint}`,
        details: json,
      })
    );
    process.exit(1);
  }

  return json;
}

async function pollJob(endpoint, token, maxAttempts = 60, intervalMs = 2000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const data = await canvaFetch(endpoint, { method: 'GET' }, token);
    const status = data?.job?.status;
    if (status === 'success') {
      return data.job;
    }
    if (status === 'failed') {
      console.error(
        JSON.stringify({
          ok: false,
          error: 'CANVA_JOB_FAILED',
          job: data.job,
        })
      );
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  console.error(
    JSON.stringify({
      ok: false,
      error: 'CANVA_JOB_TIMEOUT',
      message: `Tiempo de espera agotado consultando ${endpoint}`,
    })
  );
  process.exit(1);
}

async function handleUpload(args, token) {
  const filePath = args.file;
  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error(`Archivo no encontrado: ${filePath}`);
  }
  const assetName = args.name || path.basename(filePath, path.extname(filePath));
  const nameBase64 = Buffer.from(assetName, 'utf8').toString('base64');
  const fileBuffer = fs.readFileSync(filePath);

  const created = await canvaFetch(
    '/asset-uploads',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'Asset-Upload-Metadata': JSON.stringify({ name_base64: nameBase64 }),
      },
      body: fileBuffer,
    },
    token
  );

  const jobId = created?.job?.id;
  if (!jobId) {
    throw new Error('No se recibió job.id al iniciar asset-upload.');
  }

  const completedJob = await pollJob(`/asset-uploads/${jobId}`, token);
  const asset = completedJob?.asset;
  console.log(
    JSON.stringify(
      {
        ok: true,
        operation: 'upload',
        asset_id: asset?.id,
        name: asset?.name || assetName,
        thumbnail: asset?.thumbnail?.url || null,
      },
      null,
      2
    )
  );
}

async function handleAutofill(args, token) {
  const templateId = args.template || process.env.CANVA_DEFAULT_TEMPLATE_ID;
  if (!templateId) {
    throw new Error(
      'Debes indicar --template "ID_PLANTILLA" o definir CANVA_DEFAULT_TEMPLATE_ID en .env.'
    );
  }
  const title = args.title || 'Robert_Design_Autofill';
  const dataPayload = args.data ? JSON.parse(args.data) : {};

  const created = await canvaFetch(
    '/autofills',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand_template_id: templateId,
        title,
        data: dataPayload,
      }),
    },
    token
  );

  const jobId = created?.job?.id;
  if (!jobId) {
    throw new Error('No se recibió job.id al iniciar autofill.');
  }

  const completedJob = await pollJob(`/autofills/${jobId}`, token);
  const design = completedJob?.result?.design;
  console.log(
    JSON.stringify(
      {
        ok: true,
        operation: 'autofill',
        design_id: design?.id,
        title: design?.title || title,
        edit_url: design?.urls?.edit_url || design?.url || null,
        view_url: design?.urls?.view_url || null,
      },
      null,
      2
    )
  );
}

async function handleExport(args, token) {
  const designId = args.design;
  if (!designId) {
    throw new Error('Debes indicar --design "DESIGN_ID".');
  }
  const formatType = (args.format || 'png').toLowerCase();

  const created = await canvaFetch(
    '/exports',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        design_id: designId,
        format: { type: formatType },
      }),
    },
    token
  );

  const jobId = created?.job?.id;
  if (!jobId) {
    throw new Error('No se recibió job.id al iniciar export.');
  }

  const completedJob = await pollJob(`/exports/${jobId}`, token);
  console.log(
    JSON.stringify(
      {
        ok: true,
        operation: 'export',
        design_id: designId,
        format: formatType,
        urls: completedJob?.urls || [],
      },
      null,
      2
    )
  );
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || ['--help', '-h', 'help'].includes(command)) {
    console.log(
      [
        'Uso: node scripts/canva-bridge.mjs <upload|autofill|export> [opciones]',
        '  upload   --file "./ruta/archivo.png" --name "Nombre_Activo"',
        '  autofill --template "ID_PLANTILLA" --title "Titulo" --data \'{"campo":...}\'',
        '  export   --design "DESIGN_ID" --format "png|jpg|pdf|mp4"',
      ].join('\n')
    );
    process.exit(0);
  }

  const { values } = parseArgs({
    args: rest,
    options: {
      file: { type: 'string' },
      name: { type: 'string' },
      template: { type: 'string' },
      title: { type: 'string' },
      data: { type: 'string' },
      design: { type: 'string' },
      format: { type: 'string' },
    },
    allowPositionals: true,
  });

  const token = getAccessToken();

  if (command === 'upload') {
    await handleUpload(values, token);
  } else if (command === 'autofill') {
    await handleAutofill(values, token);
  } else if (command === 'export') {
    await handleExport(values, token);
  } else {
    throw new Error(`Comando desconocido: ${command}`);
  }
}

main().catch((err) => {
  console.error(
    JSON.stringify({
      ok: false,
      error: 'EXECUTION_ERROR',
      message: err.message,
    })
  );
  process.exit(1);
});
