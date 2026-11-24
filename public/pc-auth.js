import { sb, esc } from "/pc-sb.js";

const $ = (s) => document.querySelector(s);
const PC = () => window.__PC;
const SAVE_IC =
  '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 4h10l4 4v10a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2"/><circle cx="12" cy="14" r="2"/><path d="M14 4l0 4l-6 0l0 -4"/></svg>';
const USER_IC =
  '<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0"/><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/></svg>';

const A = {
  user: null,
  list: [],
  loading: false,
  err: "",
  armed: null,
  async refresh() {
    A.loading = true;
    A.render();
    const { data, error } = await sb
      .from("saved_recipes")
      .select("id,user_id,author_name,name,text,servings,goal,overrides,per_serving,created_at,updated_at")
      .order("updated_at", { ascending: false });
    A.loading = false;
    A.err = error ? "We could not load your saved recipes. Try again in a moment." : "";
    const all = data || [];
    const [{ data: fs }, { data: pr }] = await Promise.all([
      sb.from("follows").select("followee_id").eq("follower_id", A.user.id),
      sb.from("profiles").select("id,display_name,default_goal"),
    ]);
    const fset = new Set((fs || []).map((f) => f.followee_id));
    A.names = {};
    for (const p of pr || []) if (p.display_name) A.names[p.id] = p.display_name;
    A.profile = (pr || []).find((p) => p.id === A.user.id) || null;
    if (!A.profile) {
      A.profile = { id: A.user.id, display_name: A.label(A.user), default_goal: "none" };
      sb.from("profiles").insert({ id: A.user.id, display_name: A.profile.display_name });
    }
    A.applyGoal();
    A.list = all.filter((r) => r.user_id === A.user.id);
    A.friends = all.filter((r) => fset.has(r.user_id));
    A.others = all.filter((r) => r.user_id !== A.user.id && !fset.has(r.user_id));
    A.render();
  },
  render() {
    const el = $("#savedcard");
    if (!el) return;
    if (!A.user) {
      if (PC()) PC().render();
      return;
    }
    A.renderSaved(el);
  },
  renderSaved(el) {
    let h = '<h2 id="sh">Saved recipes</h2>';
    if (A.err) h += '<p class="err">' + esc(A.err) + "</p>";
    if (A.loading && !A.list.length) h += '<p class="note">Loading your recipes.</p>';
    else if (!A.list.length) h += '<p class="note">No saved recipes yet. Check a recipe, then choose Save recipe.</p>';
    else {
      h += '<ul class="pcsaved">';
      for (const r of A.list) {
        const cal = r.per_serving && r.per_serving.cal != null ? Math.round(r.per_serving.cal).toLocaleString() + " kcal per serving" : "No calories yet";
        const d = new Date(r.updated_at || r.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
        const armed = A.armed === r.id;
        h +=
          '<li><div><strong>' + esc(r.name) + '</strong><p class="note">' + r.servings + " servings · " + cal + " · Saved " + esc(d) +
          '</p></div><div class="acts"><button class="btn" data-pc="open" data-id="' + r.id + '" aria-label="Open ' + esc(r.name) + '">Open</button>' +
'<button class="btn btn-g' + (armed ? " btn-warn" : "") + '" data-pc="del" data-id="' + r.id + '" aria-label="' + (armed ? "Tap again to delete " : "Delete ") + esc(r.name) + '">' +
          (armed ? "Tap again to delete " + esc(r.name) : "Delete") + "</button></div></li>";
      }
      h += "</ul>";
    }
    const block = (title, o, empty) => {
    h += '<h3 class="pcsub">' + title + '</h3>';
    if (!o.length) h += '<p class="note">' + empty + '</p>';
    else {
      h += '<ul class="pcsaved">';
      for (const r of o) {
        const cal = r.per_serving && r.per_serving.cal != null ? Math.round(r.per_serving.cal).toLocaleString() + " kcal per serving" : "No calories yet";
        h += '<li><div><strong>' + esc(r.name) + '</strong><p class="note">By ' + '<a href="/profile?u=' + r.user_id + '">' + esc((A.names && A.names[r.user_id]) || r.author_name || "a Plate Check cook") + '</a>' + " · " + r.servings + " servings · " + cal +
          '</p></div><div class="acts"><button class="btn" data-pc="open" data-id="' + r.id + '" aria-label="Open ' + esc(r.name) + '">Open</button></div></li>';
      }
      h += "</ul>";
    }
    };
    block("Recipes from people you follow", A.friends || [], 'Follow cooks from your <a href="/profile">profile</a> to see their recipes here first.');
    block("Recipes from other cooks", A.others || [], "No recipes from other cooks yet.");
    el.innerHTML = h;
  },
  applyGoal() {
    const P = PC();
    if (A.goalDone || !P || !A.profile) return;
    A.goalDone = true;
    const g = A.profile.default_goal;
    if (!g || g === "none" || P.S.returning || P.S.goal !== "none") return;
    P.S.goal = g;
    P.syncControls();
    P.render();
  },
  label(u) {
    if (A.profile && A.profile.display_name) return A.profile.display_name;
    const m = u.user_metadata || {};
    return m.full_name || m.name || (u.email || "").split("@")[0];
  },
  async save() {
    const P = PC();
    if (!P) return;
    const S = P.S;
    if (!S.text.trim()) {
      S.saveMsg = "Add a recipe first, then save it.";
      P.render();
      return;
    }
    const name = (S.name || "").trim() || "Untitled recipe";
    const t = P.totals || { sum: {} };
    const sum = t.sum || {};
    const per = {};
    for (const k in sum) per[k] = sum[k] / (S.servings || 1);
    const row = {
      name,
      text: S.text,
      servings: S.servings,
      goal: S.goal,
      overrides: JSON.parse(P.ovOut() || "{}"),
      totals: sum,
      per_serving: per,
      updated_at: new Date().toISOString(),
      author_name: A.label(A.user),
    };
    S.saveMsg = "Saving.";
    P.render();
    const same = A.list.find((r) => r.name.toLowerCase() === name.toLowerCase());
    let error;
    if (same) ({ error } = await sb.from("saved_recipes").update(row).eq("id", same.id));
    else {
      ({ error } = await sb.from("saved_recipes").insert(row));
      if (error && error.code === "23505") {
        const { data } = await sb.from("saved_recipes").select("id,name").eq("user_id", A.user.id);
        const m = (data || []).find((r) => r.name.toLowerCase() === name.toLowerCase());
        if (m) ({ error } = await sb.from("saved_recipes").update(row).eq("id", m.id));
      }
    }
    S.saveMsg = error ? "We could not save this recipe. Try again." : same ? "Saved. Your earlier version of " + name + " was updated." : "Saved to your recipes.";
    P.render();
    if (!error) A.refresh();
  },
  open(id) {
    const P = PC();
    const r = A.list.find((x) => x.id === id) || (A.others || []).find((x) => x.id === id) || (A.friends || []).find((x) => x.id === id);
    if (!P || !r) return;
    const S = P.S;
    S.text = r.text;
    S.name = r.user_id === A.user.id ? r.name : r.name + " (my copy)";
    S.servings = r.servings;
    S.goal = r.goal || "none";
    S.ov = P.ovIn(JSON.parse(JSON.stringify(r.overrides || {})));
    S.ui = {};
    S.cleared = null;
    S.loadedFrom = null;
    S.fileErr = "";
    S.returning = false;
    S.saveMsg = "";
    P.syncControls();
    P.render();
    P.flush();
    const t = $("#eh");
    t.setAttribute("tabindex", "-1");
    t.scrollIntoView({ block: "start" });
    t.focus({ preventScroll: true });
  },
  async del(id) {
    if (A.armed !== id) {
      A.armed = id;
      A.render();
      clearTimeout(A.armT);
      A.armT = setTimeout(() => {
        A.armed = null;
        A.render();
      }, 5000);
      const b = document.querySelector('[data-pc="del"][data-id="' + id + '"]');
      if (b) b.focus();
      return;
    }
    A.armed = null;
    const { error } = await sb.from("saved_recipes").delete().eq("id", id);
    A.err = error ? "We could not delete that recipe. Try again." : "";
    if (!error) A.list = A.list.filter((r) => r.id !== id);
    A.render();
    $("#savedcard").focus({ preventScroll: true });
  },
  toggleMenu(force) {
    const m = $("#pcmenu");
    const b = document.querySelector('[data-a="nav-account"]');
    const open = force !== undefined ? force : m.hidden;
    m.hidden = !open;
    b.setAttribute("aria-expanded", String(open));
    if (open) m.querySelector("a,button").focus();
  },
  setUser(u) {
    A.user = u;
    const nav = document.querySelector('[data-a="nav-account"]');
    const sbtn = $("#savebtn");
    const card = $(".heronav");
    let m = $("#pcmenu");
    if (!m && card) {
      m = document.createElement("div");
      m.id = "pcmenu";
      m.className = "navnote pcmenu";
      m.hidden = true;
      card.parentNode.insertBefore(m, card.nextSibling);
    }
    if (u) {
      const label = (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || u.email;
      nav.innerHTML = USER_IC + '<span class="pcname">' + esc(label) + "</span>";
      nav.setAttribute("aria-haspopup", "true");
      nav.setAttribute("aria-expanded", "false");
      nav.setAttribute("aria-controls", "pcmenu");
      m.innerHTML = '<p class="note">Signed in as ' + esc(u.email) + '</p><a class="btn" href="/profile">Your profile</a><button class="btn btn-g" data-pc="logout">Log out</button>';
      sbtn.innerHTML = SAVE_IC + "Save recipe";
      A.refresh();
    } else {
      nav.innerHTML = USER_IC + "Log in / Sign up";
      nav.removeAttribute("aria-haspopup");
      nav.removeAttribute("aria-expanded");
      if (m) m.hidden = true;
      sbtn.innerHTML = SAVE_IC + "Log in to save recipe";
      A.list = [];
      A.profile = null;
      A.goalDone = false;
      A.render();
    }
  },
};
window.PCAuth = A;

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pc]");
  if (!b) {
    const m = $("#pcmenu");
    if (m && !m.hidden && !e.target.closest('[data-a="nav-account"]')) A.toggleMenu(false);
    return;
  }
  const a = b.dataset.pc;
  if (a === "open") A.open(b.dataset.id);
  else if (a === "del") A.del(b.dataset.id);
  else if (a === "logout") {
    A.toggleMenu(false);
    sb.auth.signOut();
  }
});
document.addEventListener("keydown", (e) => {
  const m = $("#pcmenu");
  if (e.key === "Escape" && m && !m.hidden) {
    A.toggleMenu(false);
    document.querySelector('[data-a="nav-account"]').focus();
  }
});

const style = document.createElement("style");
style.textContent =
  ".pcsaved{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:10px}.pcsaved li{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;padding:12px 14px;border:1px solid var(--line);border-radius:18px;background:var(--raise)}.pcsaved li>div:first-child{min-width:0;flex:1 1 200px;overflow-wrap:anywhere}.pcsaved .acts{margin:0}.pcsaved .btn-g{margin-top:0}.pcsub{font-family:Comfortaa,sans-serif;font-size:17px;margin:22px 0 4px}.pcmenu{display:grid;gap:6px}.pcmenu[hidden]{display:none}.pcname{max-width:22ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#savedcard a{color:var(--acc);font-weight:600;text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--acc) 35%,transparent);text-underline-offset:3px}#savedcard a:hover{text-decoration-color:currentColor}";
document.head.appendChild(style);

let cur = undefined;
sb.auth.onAuthStateChange((_ev, session) => {
  const u = session ? session.user : null;
  if ((u && u.id) === (cur && cur.id) && cur !== undefined) return;
  cur = u;
  setTimeout(() => A.setUser(u), 0);
});
