import { createFileRoute } from "@tanstack/react-router";
import html from "@/platecheck/home.html?raw";
import { servePage } from "@/platecheck/serve";

// The recipe checker is the original Plate Check page, served verbatim.
export const Route = createFileRoute("/")({
  server: { handlers: { GET: () => servePage(html) } },
});
