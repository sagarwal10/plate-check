// Serves the original Plate Check HTML pages as-is, with the public backend config injected.
export function servePage(html: string): Response {
  const cfg = {
    url: import.meta.env['VITE_SUPABASE_URL'],
    key: import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'],
  };
  const tag = `<script>window.PC_CFG=${JSON.stringify(cfg)}</script>`;
  const out = html.replace("</head>", tag + "</head>");
  return new Response(out, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
  });
}
