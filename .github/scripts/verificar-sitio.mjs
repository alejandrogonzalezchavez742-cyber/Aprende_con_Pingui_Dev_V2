// Pruebas del sitio estático: se ejecutan en la CI sobre el resultado de unir la rama del PR con main.
// Uso: node .github/scripts/verificar-sitio.mjs [carpeta]   (sin dependencias)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.argv[2] ?? '.';
const BASE = '/Aprende_con_Pingui_Dev_V2';
const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);

function walk(dir, out = []) {
    for (const name of readdirSync(dir)) {
        if (name === '.git' || name === '.github' || name === 'node_modules') continue;
        const path = join(dir, name);
        statSync(path).isDirectory() ? walk(path, out) : out.push(path);
    }
    return out;
}

/** Convierte una URL del sitio en el archivo que GitHub Pages serviría (o null si es externa). */
function target(url) {
    if (/^(https?:|mailto:|tel:|data:|#|\/\/)/i.test(url)) return null;
    if (!url.startsWith(BASE + '/') && url !== BASE) return 'FUERA_DE_BASE';
    let path = decodeURIComponent(url.slice(BASE.length).split(/[?#]/)[0]) || '/';
    if (path.endsWith('/')) path += 'index.html';
    return join(ROOT, path);
}

// 1. Archivos imprescindibles.
for (const file of ['index.html', '404.html', '.nojekyll', 'buscar/index.html', 'search-index.json']) {
    if (!existsSync(join(ROOT, file))) fail(file, 'falta este archivo');
}

const files = walk(ROOT);
const html = files.filter((f) => f.endsWith('.html'));
const rel = (f) => relative(ROOT, f).split(sep).join('/');

// 2. Cada página: sin marcadores de conflicto, con CSP, sin enlaces al panel y con enlaces internos que existen.
for (const file of html) {
    const content = readFileSync(file, 'utf8');
    // En el HTML real "<" va escapado (&lt;), así que "<<<<<<< " o ">>>>>>> " al inicio de línea solo puede venir de un conflicto mal resuelto.
    if (/^(<{7}|>{7}) /m.test(content)) fail(rel(file), 'tiene marcadores de conflicto de Git (<<<<<<< ======= >>>>>>>)');
    if (!content.includes('http-equiv="Content-Security-Policy"')) fail(rel(file), 'no tiene la meta Content-Security-Policy');
    if (!/<title>[^<]+<\/title>/.test(content)) fail(rel(file), 'no tiene <title>');
    if (/(href|action|src)="[^"]*\/admin(\/|")/.test(content)) fail(rel(file), 'enlaza al panel de administración');

    for (const [, url] of content.matchAll(/\s(?:href|src|action)="([^"]+)"/g)) {
        const path = target(url.replaceAll('&amp;', '&'));
        if (path === 'FUERA_DE_BASE') fail(rel(file), `enlace interno sin la ruta base ${BASE}: ${url}`);
        else if (path && !existsSync(path)) fail(rel(file), `enlace roto: ${url}`);
    }
}

// 3. Recursos referenciados desde el CSS (fuentes, imágenes).
for (const file of files.filter((f) => f.endsWith('.css'))) {
    for (const [, url] of readFileSync(file, 'utf8').matchAll(/url\(["']?(\/[^)"']+)["']?\)/g)) {
        const path = target(url);
        if (path === 'FUERA_DE_BASE' || (path && !existsSync(path))) fail(rel(file), `recurso roto: ${url}`);
    }
}

// 4. Índice del buscador: JSON válido y cada lección apunta a una página que existe.
try {
    const index = JSON.parse(readFileSync(join(ROOT, 'search-index.json'), 'utf8'));
    if (!Array.isArray(index) || index.length === 0) fail('search-index.json', 'debe ser una lista con al menos una lección');
    for (const [i, item] of (Array.isArray(index) ? index : []).entries()) {
        for (const key of ['url', 'title', 'topic', 'root']) {
            if (!item[key]) fail('search-index.json', `la entrada ${i} no tiene "${key}"`);
        }
        const path = item.url && target(item.url);
        if (path && (path === 'FUERA_DE_BASE' || !existsSync(path))) fail('search-index.json', `la entrada "${item.title}" apunta a ${item.url}, que no existe`);
    }
} catch (e) {
    fail('search-index.json', `no es JSON válido (${e.message})`);
}

if (errors.length) {
    console.error(`✗ ${errors.length} problema(s) en ${html.length} páginas:\n` + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
}
console.log(`✓ ${html.length} páginas y ${files.length} archivos revisados: sin enlaces rotos ni problemas.`);
