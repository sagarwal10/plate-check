<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- Plate Check pages (`/`, `/login`, `/reset-password`) are hand-written HTML in `src/platecheck/` served raw by route server handlers; the recipe-reading script is copied verbatim from the reference file, so never rewrite it or port it to React.
- Accounts and saved recipes use vanilla scripts in `public/pc-*.js` talking to the backend with the publishable key; the main script exposes `window.__PC` and calls `window.PCAuth`, so the original logic stays untouched.
