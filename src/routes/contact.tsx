import { createFileRoute } from "@tanstack/react-router";
import html from "@/platecheck/contact.html?raw";
import { servePage } from "@/platecheck/serve";

// Plain Plate Check info page, served as-is like the other Plate Check pages.
export const Route = createFileRoute("/contact")({
  server: { handlers: { GET: () => servePage(html) } },
});
