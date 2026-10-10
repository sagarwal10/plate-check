import { createFileRoute } from "@tanstack/react-router";
import html from "@/platecheck/login.html?raw";
import { servePage } from "@/platecheck/serve";

export const Route = createFileRoute("/reset-password")({
  server: { handlers: { GET: () => servePage(html) } },
});
