import { createFileRoute } from "@tanstack/react-router";
import html from "@/platecheck/profile.html?raw";
import { servePage } from "@/platecheck/serve";

export const Route = createFileRoute("/profile")({
  server: { handlers: { GET: () => servePage(html) } },
});
