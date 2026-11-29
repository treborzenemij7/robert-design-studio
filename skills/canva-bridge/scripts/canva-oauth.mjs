#!/usr/bin/env node
/**
 * Canva OAuth 2.0 PKCE Helper for Mobile / Remote Agents
 *
 * Generates a Canva authorization URL (with PKCE code_challenge) that you can tap
 * on your phone, and exchanges the returned ?code=... for CANVA_ACCESS_TOKEN + CANVA_REFRESH_TOKEN,
 * saving them locally into .env (gitignored) without printing the full token.
 *
 * Usage:
 *   1) Generate authorization link:
 *      node scripts/canva-oauth.mjs auth-url --client-id "OC-..." [--redirect-uri "http://127.0.0.1:3001/oauth/redirect"]
 *
 *   2) Exchange authorization code (paste the full redirect URL or just the code):
 *      node scripts/canva-oauth.mjs exchange --code "https://.../?code=...&state=..."
 *
 *   3) Refresh an expired access token automatically using CANVA_REFRESH_TOKEN:
 *      node scripts/canva-oauth.mjs refresh
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const ENV_PATH = path.resolve(process.cwd(), '.env');
const PKCE_STATE_PATH = path.resolve(process.cwd(), '.canva-pkce.tmp.json');

const DEFAULT_SCOPES = [
  'asset:read',
  'asset:write',
  'design:content:read',
  'design:content:write',
  'design:meta:read',
  'brandtemplate:meta:read',
  'brandtemplate:content:read',
].join(' ');

function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) return {};
  const map = {};
  for (const raw of fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx === -1) continue;
    const k = line.slice(0, idx).trim();
    let v = line.slice(idx + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    map[k] = v;
  }
  return map;
}

function upsertEnvVars(updates) {
  let content = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, 'utf8') : '';
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined || value === null) continue;
    const escaped = `"${String(value).replace(/"/g, '\\"')}"`;
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(content)) {
      content = content.replace(regex, `${key}=${escaped}`);
    } else {
      content = `${content.trimEnd()}\n${key}=${escaped}\n`.replace(/^\n/, '');
    }
  }
  fs.writeFileSync(ENV_PATH, content, { mode: 0o600 });
}

function base64Url(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { values } = parseArgs({
    args: rest,
    options: {
      'client-id': { type: 'string' },
      'client-secret': { type: 'string' },
      'redirect-uri': { type: 'string' },
      scopes: { type: 'string' },
      code: { type: 'string' },
    },
    allowPositionals: true,
  });

  const env = loadEnv();
  const clientId = values['client-id'] || env.CANVA_CLIENT_ID || process.env.CANVA_CLIENT_ID;
  const clientSecret =
    values['client-secret'] || env.CANVA_CLIENT_SECRET || process.env.CANVA_CLIENT_SECRET;
  const redirectUri =
    values['redirect-uri'] ||
    env.CANVA_REDIRECT_URI ||
    process.env.CANVA_REDIRECT_URI ||
    'http://127.0.0.1:3001/oauth/redirect';

  if (cmd === 'auth-url') {
    if (!clientId) {
      console.error('ERROR: Falta CANVA_CLIENT_ID (--client-id o en .env).');
      process.exit(1);
    }
    const verifier = base64Url(crypto.randomBytes(64));
    const challenge = base64Url(crypto.createHash('sha256').update(verifier).digest());
    const state = base64Url(crypto.randomBytes(24));
    const scopes = values.scopes || DEFAULT_SCOPES;

    fs.writeFileSync(
      PKCE_STATE_PATH,
      JSON.stringify({ verifier, state, redirectUri, createdAt: Date.now() }, null, 2),
      { mode: 0o600 }
    );

    if (values['client-id'] || values['client-secret'] || values['redirect-uri']) {
      upsertEnvVars({
        ...(values['client-id'] ? { CANVA_CLIENT_ID: values['client-id'] } : {}),
        ...(values['client-secret'] ? { CANVA_CLIENT_SECRET: values['client-secret'] } : {}),
        ...(values['redirect-uri'] ? { CANVA_REDIRECT_URI: values['redirect-uri'] } : {}),
      });
    }

    const url = new URL('https://www.canva.com/api/oauth/authorize');
    url.searchParams.set('code_challenge_method', 's256');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', scopes);
    url.searchParams.set('code_challenge', challenge);
    url.searchParams.set('state', state);

    console.log(
      JSON.stringify(
        {
          ok: true,
          authorization_url: url.toString(),
          redirect_uri: redirectUri,
          instructions:
            'Abre authorization_url en tu móvil, autoriza en Canva y copia la URL final a la que redirige (aunque diga que localhost no carga, la barra de direcciones tendrá ?code=...).',
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === 'exchange') {
    if (!clientId || !clientSecret) {
      console.error('ERROR: Faltan CANVA_CLIENT_ID o CANVA_CLIENT_SECRET en .env.');
      process.exit(1);
    }
    if (!fs.existsSync(PKCE_STATE_PATH)) {
      console.error('ERROR: No existe estado PKCE previo. Ejecuta primero auth-url.');
      process.exit(1);
    }
    const pkce = JSON.parse(fs.readFileSync(PKCE_STATE_PATH, 'utf8'));
    let rawInput = (values.code || '').trim();
    if (!rawInput) {
      console.error('ERROR: Pasa --code con el código o la URL completa de redirección.');
      process.exit(1);
    }
    let authCode = rawInput;
    if (rawInput.includes('code=')) {
      const parsed = new URL(rawInput.startsWith('http') ? rawInput : `http://x/?${rawInput}`);
      authCode = parsed.searchParams.get('code') || rawInput;
    }

    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code_verifier: pkce.verifier,
      code: authCode,
      redirect_uri: pkce.redirectUri || redirectUri,
    });

    const res = await fetch('https://api.canva.com/rest/v1/oauth/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    const data = await res.json();
    if (!res.ok) {
      console.error(JSON.stringify({ ok: false, status: res.status, details: data }, null, 2));
      process.exit(1);
    }

    upsertEnvVars({
      CANVA_ACCESS_TOKEN: data.access_token,
      ...(data.refresh_token ? { CANVA_REFRESH_TOKEN: data.refresh_token } : {}),
    });
    fs.unlinkSync(PKCE_STATE_PATH);

    console.log(
      JSON.stringify(
        {
          ok: true,
          saved_to: ENV_PATH,
          expires_in_seconds: data.expires_in,
          has_refresh_token: Boolean(data.refresh_token),
          scope: data.scope,
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === 'refresh') {
    const refreshToken = env.CANVA_REFRESH_TOKEN || process.env.CANVA_REFRESH_TOKEN;
    if (!clientId || !clientSecret || !refreshToken) {
      console.error(
        'ERROR: Se requieren CANVA_CLIENT_ID, CANVA_CLIENT_SECRET y CANVA_REFRESH_TOKEN en .env.'
      );
      process.exit(1);
    }
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    const res = await fetch('https://api.canva.com/rest/v1/oauth/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    const data = await res.json();
    if (!res.ok) {
      console.error(JSON.stringify({ ok: false, status: res.status, details: data }, null, 2));
      process.exit(1);
    }

    upsertEnvVars({
      CANVA_ACCESS_TOKEN: data.access_token,
      ...(data.refresh_token ? { CANVA_REFRESH_TOKEN: data.refresh_token } : {}),
    });

    console.log(
      JSON.stringify(
        {
          ok: true,
          refreshed: true,
          saved_to: ENV_PATH,
          expires_in_seconds: data.expires_in,
        },
        null,
        2
      )
    );
    return;
  }

  console.log(
    [
      'Uso: node scripts/canva-oauth.mjs <auth-url|exchange|refresh>',
      '  auth-url --client-id "OC-..." [--client-secret "..."] [--redirect-uri "..."]',
      '  exchange --code "<URL_DE_REDIRECCION_O_CODE>"',
      '  refresh',
    ].join('\n')
  );
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exit(1);
});
