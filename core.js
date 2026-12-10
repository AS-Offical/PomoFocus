/* Shared by server.js (browser mode) and main.js (desktop app). No I/O side effects on require. */
const path = require('node:path');

const root = __dirname;
const PUBLIC = { '/': 'index.html', '/index.html': 'index.html', '/audio.js': 'audio.js', '/sounds-data.js': 'sounds-data.js' };
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
const MAX_BODY = 12_000;

/** Map a URL path to an allow-listed file path (relative to root), or null. */
function resolveStatic(urlPath) {
  const url = urlPath.split('?')[0];
  return PUBLIC[url] || (/^\/sounds\/[a-z0-9-]+\.mp3$/.test(url) ? url.slice(1) : null);
}
function staticHeaders(rel) {
  return {
    'Content-Type': types[path.extname(rel)] || 'application/octet-stream',
    'Cache-Control': rel.startsWith('sounds/') ? 'public, max-age=31536000, immutable' : 'no-cache'
  };
}

/** Query a Notion database. Resolves { status, body } and never throws. */
async function notionQuery(rawBody) {
  try {
    const { token, dataSourceId } = JSON.parse(rawBody);
    if (!token || !dataSourceId) throw new Error('Add your Notion integration token and data source ID.');
    const headers = { Authorization: `Bearer ${token}`, 'Notion-Version': '2026-03-11', 'Content-Type': 'application/json' };
    const databaseResponse = await fetch(`https://api.notion.com/v1/databases/${encodeURIComponent(dataSourceId)}`, { headers });
    const database = await databaseResponse.json();
    if (!databaseResponse.ok) return { status: databaseResponse.status, body: { error: database.message || 'Notion could not read that database. Check the token, ID, and sharing permissions.' } };
    const sourceId = database.data_sources?.[0]?.id || dataSourceId;
    const results = [];
    let cursor;
    for (let page = 0; page < 5; page++) {
      const response = await fetch(`https://api.notion.com/v1/data_sources/${encodeURIComponent(sourceId)}/query`, {
        method: 'POST', headers, body: JSON.stringify(cursor ? { start_cursor: cursor } : {})
      });
      const payload = await response.json();
      if (!response.ok) return { status: response.status, body: { error: payload.message || 'Notion could not query that database.' } };
      results.push(...(payload.results || []));
      if (!payload.has_more || !payload.next_cursor) break;
      cursor = payload.next_cursor;
    }
    return { status: 200, body: { results } };
  } catch (error) {
    return { status: 400, body: { error: error.message || 'Could not connect to Notion.' } };
  }
}

module.exports = { root, CSP, MAX_BODY, resolveStatic, staticHeaders, notionQuery };
