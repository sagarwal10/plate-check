import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

// Plate Check colors and fonts, scoped to the 404 page (the app pages are plain HTML with their own styles).
const PC404_CSS = `
.pc404{--page:#0D1628;--sf:#132038;--raise:#1A2A47;--line:#2B3D60;--t1:#F4EFE6;--t2:#BAC6DB;--acc:#F5A35A;--ac:#F08D33;--pr:#F08D33;--cta:#F5C34D;
  min-height:100vh;display:flex;flex-direction:column;background:radial-gradient(52rem 38rem at -6% -4%,rgba(232,110,46,.28),transparent 62%),radial-gradient(46rem 34rem at 104% 6%,rgba(245,195,77,.20),transparent 62%),radial-gradient(52rem 42rem at 0% 88%,rgba(90,175,95,.24),transparent 62%),#0D1628;
  color:var(--t1);font-family:'Figtree',system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.55;font-size:16px}
:root[data-theme=light] .pc404{--page:#F5EDE0;--sf:#FFFAF2;--raise:#FFFFFF;--line:#E7D8C4;--t1:#2B1B12;--t2:#6A5444;--acc:#A8460F;--ac:#C2620C;
  background:radial-gradient(52rem 38rem at -6% -4%,rgba(232,110,46,.30),transparent 62%),radial-gradient(46rem 34rem at 104% 6%,rgba(245,200,70,.42),transparent 62%),radial-gradient(52rem 42rem at 0% 88%,rgba(98,160,60,.28),transparent 62%),#F5EDE0}
.pc404 main{flex:1;display:flex;align-items:center;justify-content:center;padding:32px 16px}
.pc404 .card{max-width:480px;width:100%;text-align:center;background:var(--raise);border-radius:24px;padding:32px 24px;box-shadow:0 1px 2px rgba(0,0,0,.3),0 16px 36px -14px rgba(0,0,0,.6)}
.pc404 .big{font-family:'Comfortaa','Figtree',sans-serif;font-size:64px;font-weight:700;line-height:1;margin:0;color:var(--acc)}
.pc404 h1{font-family:'Comfortaa','Figtree',sans-serif;font-size:24px;font-weight:700;margin:14px 0 8px}
.pc404 p{margin:0;color:var(--t2)}
.pc404 .btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:22px;padding:8px 22px;border-radius:9999px;font-weight:600;color:#2B1B12;text-decoration:none;background:linear-gradient(135deg,var(--pr),var(--cta))}
.pc404 .btn:hover{background:linear-gradient(135deg,#F5A35A,#F8D06A)}
.pc404 a:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.pc404 footer{max-width:760px;width:100%;margin:0 auto;padding:20px 16px 32px;border-top:1px solid var(--line);font-size:14px;color:var(--t2);display:grid;gap:8px}
.pc404 footer strong{color:var(--t1)}
.pc404 footer a{color:var(--acc);font-weight:600;text-underline-offset:3px;overflow-wrap:anywhere}
.pc404 nav{display:flex;flex-wrap:wrap;gap:4px 18px}
.pc404 nav a{display:inline-flex;align-items:center;min-height:44px;text-decoration:none}
.pc404 nav a:hover{text-decoration:underline}
`;
const PC_THEME_SCRIPT =
  'try{var t=JSON.parse(localStorage.getItem("rn.theme")||\'"dark"\');document.documentElement.setAttribute("data-theme",t==="light"?"light":"dark")}catch(e){}';

function NotFoundComponent() {
  return (
    <div className="pc404">
      <style>{PC404_CSS}</style>
      <script dangerouslySetInnerHTML={{ __html: PC_THEME_SCRIPT }} />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Comfortaa:wght@500;700&family=Figtree:wght@400;500;600;700&display=swap"
      />
      <main>
        <div className="card">
          <p className="big" aria-hidden="true">
            404
          </p>
          <h1>We couldn't find that page</h1>
          <p>The link may be old, or the page may have moved. Let's get you back to the kitchen.</p>
          <a className="btn" href="/">
            Back to Plate Check
          </a>
        </div>
      </main>
      <footer>
        <nav aria-label="Plate Check pages">
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms of use</a>
        </nav>
        <p>
          <strong>Plate Check</strong> · Made by Shalabh A of the TECH36A collective ·{" "}
          <a href="mailto:shalabh@tech36a.com">shalabh@tech36a.com</a>
        </p>
      </footer>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Plate Check" },
      {
        name: "description",
        content:
          "Paste any recipe and see its calories, protein, fat, carbs and more, for the whole dish and per serving.",
      },
      { name: "author", content: "Shalabh A, TECH36A collective" },
      { property: "og:site_name", content: "Plate Check" },
      { property: "og:title", content: "Plate Check" },
      {
        property: "og:description",
        content:
          "Paste any recipe and see its calories, protein, fat, carbs and more, for the whole dish and per serving.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://pixel-perfect-align-90.lovable.app/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
