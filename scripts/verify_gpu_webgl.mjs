#!/usr/bin/env node
/**
 * Hard GPU WebGL Verification Script for Google Colab.
 * Queries WebGL UNMASKED_VENDOR_WEBGL + UNMASKED_RENDERER_WEBGL inside Remotion's
 * Chromium binary across valid Remotion v4 renderers: angle-egl, egl, vulkan.
 * Strictly REJECTS SwiftShader and llvmpipe.
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(new URL('../video-app/package.json', import.meta.url));
const { ensureBrowser } = require('@remotion/renderer');

const CANDIDATES = ['angle-egl', 'egl', 'vulkan'];
const GPU_REGEX = /(NVIDIA|Tesla|T4|L4|A100|V100|RTX|GTX)/i;
const SW_REGEX = /(SwiftShader|llvmpipe|Software)/i;

function findChromiumExecutable() {
  const roots = [
    '/content/bhopal_project/video-app/node_modules/.remotion',
    path.resolve('video-app/node_modules/.remotion'),
    '/root/.cache/remotion',
  ];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    const found = execFileSync('find', [r, '-type', 'f', '-name', 'chrome*'], { encoding: 'utf8' })
      .trim()
      .split('\n')
      .filter((p) => p && !p.endsWith('.so') && fs.statSync(p).mode & 0o111);
    if (found.length > 0) return found[0];
  }
  return null;
}

function probeGlBackend(chromeBin, glMode) {
  const glFlags =
    glMode === 'angle-egl'
      ? ['--use-gl=angle', '--use-angle=gl-egl', '--enable-webgl', '--ignore-gpu-blocklist']
      : glMode === 'egl'
      ? ['--use-gl=egl', '--enable-webgl', '--ignore-gpu-blocklist']
      : ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-webgl', '--ignore-gpu-blocklist'];

  const html = `data:text/html,<script>
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : 'NONE';
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'NONE';
    console.log('WEBGL_PROBE::' + JSON.stringify({ vendor, renderer }));
  </script>`;

  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-logging=stderr',
    '--v=0',
    '--dump-dom',
    ...glFlags,
    html,
  ];

  try {
    const out = execFileSync(chromeBin, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000 });
    return out;
  } catch (err) {
    return (err.stdout || '') + '\n' + (err.stderr || '');
  }
}

async function main() {
  await ensureBrowser({ chromeMode: 'chrome-for-testing' }).catch(() => {});
  const chromeBin = findChromiumExecutable();
  if (!chromeBin) {
    console.error('ERROR: Could not locate Remotion Chromium binary.');
    process.exit(2);
  }
  console.log('Using Chromium binary:', chromeBin);

  for (const mode of CANDIDATES) {
    console.log(`\nProbing Remotion --gl=${mode} ...`);
    const raw = probeGlBackend(chromeBin, mode);
    const match = raw.match(/WEBGL_PROBE::(\{.*\})/);
    if (!match) {
      console.log(`  No WebGL context returned for --gl=${mode}`);
      continue;
    }
    const info = JSON.parse(match[1]);
    console.log(`  UNMASKED_VENDOR_WEBGL:   ${info.vendor}`);
    console.log(`  UNMASKED_RENDERER_WEBGL: ${info.renderer}`);

    if (SW_REGEX.test(info.renderer)) {
      console.log(`  REJECTED: Software renderer detected (${info.renderer})`);
      continue;
    }
    if (GPU_REGEX.test(info.renderer) || GPU_REGEX.test(info.vendor)) {
      console.log(`  ACCEPTED HARDWARE GPU: --gl=${mode}`);
      fs.writeFileSync('/content/bhopal_project/.best_gl_mode', mode, 'utf8');
      process.exit(0);
    }
  }

  console.error('\nFATAL: No hardware NVIDIA WebGL backend passed verification (SwiftShader/llvmpipe rejected).');
  process.exit(1);
}

main();
