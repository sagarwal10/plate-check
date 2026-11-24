import { sb, esc } from "/pc-sb.js";

const $ = (s) => document.querySelector(s);
const root = $("#root");
const viewId = new URLSearchParams(location.search).get("u");
const GOALS = [["none", "No goal"], ["calories", "Lower calories"], ["protein", "More protein"], ["fiber", "More fiber"]];
const DIETS = [["vegan", "Vegan"], ["vegetarian", "Vegetarian"], ["keto", "Keto"], ["gluten_free", "Gluten free"]];
const CHECK = '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12l5 5l10 -10"/></svg>';

let me = null, profiles = [], following = new Set(), urls = {};

const fallbackName = (u) => (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || (u.email || "").split("@")[0];
const nameOf = (p) => (p && p.display_name) || "A Plate Check cook";
const initial = (n) => esc((n || "?").trim().charAt(0).toUpperCase() || "?");
function avatar(p, sm) {
  const u = p && urls[p.id];
  return '<div class="pcp-av' + (sm ? " sm" : "") + '" aria-hidden="true">' + (u ? '<img src="' + esc(u) + '" alt="">' : initial(nameOf(p))) + "</div>";
}

async function load() {
  const { data: s } = await sb.auth.getSession();
  if (!s.session) { location.href = "/login?next=profile"; return; }
  me = s.session.user;
  const [{ data: ps }, { data: fs }] = await Promise.all([
    sb.from("profiles").select("*"),
    sb.from("follows").select("followee_id").eq("follower_id", me.id),
  ]);
  profiles = ps || [];
  following = new Set((fs || []).map((f) => f.followee_id));
  if (!profiles.find((p) => p.id === me.id)) {
    const row = { id: me.id, display_name: fallbackName(me) };
    await sb.from("profiles").insert(row);
    profiles.push({ ...row, avatar_path: "", default_goal: "none", diets: [] });
  }
  const paths = profiles.filter((p) => p.avatar_path).map((p) => p.avatar_path);
  if (paths.length) {
    const { data } = await sb.storage.from("avatars").createSignedUrls(paths, 3600);
    (data || []).forEach((d, i) => { if (d.signedUrl) urls[profiles.filter((p) => p.avatar_path)[i].id] = d.signedUrl; });
  }
  viewId && viewId !== me.id ? renderOther() : renderMine();
}

function cookList(list, empty) {
  if (!list.length) return '<p class="note">' + empty + "</p>";
  return '<ul class="pcp-list">' + list.map((p) =>
    "<li>" + avatar(p, true) + '<a href="/profile?u=' + p.id + '">' + esc(nameOf(p)) + "</a>" +
    '<button class="btn' + (following.has(p.id) ? " btn-g" : "") + '" type="button" data-f="' + p.id + '" aria-label="' + (following.has(p.id) ? "Unfollow " : "Follow ") + esc(nameOf(p)) + '">' + (following.has(p.id) ? "Following" : "Follow") + "</button></li>"
  ).join("") + "</ul>";
}

function renderMine() {
  const p = profiles.find((x) => x.id === me.id);
  const others = profiles.filter((x) => x.id !== me.id);
  const radio = GOALS.map(([v, l]) => '<label><input type="radio" class="vh" name="goal" value="' + v + '"' + (p.default_goal === v ? " checked" : "") + ">" + CHECK + l + "</label>").join("");
  const diet = DIETS.map(([v, l]) => '<label><input type="checkbox" class="vh" name="diet" value="' + v + '"' + ((p.diets || []).includes(v) ? " checked" : "") + ">" + CHECK + l + "</label>").join("");
  const num = (id, label, val, hint) => '<div><label class="l" for="' + id + '" style="all:unset;display:block;font-size:14px;font-weight:600;margin-bottom:6px">' + label + '</label><input type="number" inputmode="numeric" id="' + id + '" value="' + (val ?? "") + '" placeholder="' + hint + '"></div>';
  root.innerHTML =
    '<section class="card raised" aria-labelledby="ph"><h1 id="ph">Your profile</h1><p class="note" style="margin-top:6px">Other signed-in cooks can see your name, photo, diet, health goal, daily targets and who you follow. See our <a href="/privacy">privacy policy</a>.</p>' +
    '<form id="pform" novalidate>' +
    '<div class="row pcp-head">' + avatar(p) + '<div><input type="file" id="photo" accept="image/*" class="vh"><label for="photo" class="btn" style="border-color:var(--ac);color:var(--acc)">Upload photo</label><p class="err" id="photoerr" aria-live="polite"></p></div></div>' +
    '<div class="row"><span class="l" id="nl">Your name</span><input type="text" id="dname" aria-labelledby="nl" maxlength="60" value="' + esc(p.display_name) + '"><p class="err" id="nameerr" aria-live="polite"></p></div>' +
    '<fieldset class="row"><legend>Default health goal</legend><p class="hint" style="margin-bottom:8px">Picked for you each time you start a new recipe.</p><div class="seg">' + radio + "</div></fieldset>" +
    '<fieldset class="row"><legend>Daily targets (optional)</legend><div class="grid3">' +
    num("cal", "Calories (kcal)", p.daily_calories, "2000") + num("pro", "Protein (g)", p.daily_protein, "50") + num("fib", "Fiber (g)", p.daily_fiber, "28") +
    '</div><p class="err" id="tgterr" aria-live="polite"></p></fieldset>' +
    '<fieldset class="row"><legend>Diet</legend><div class="seg">' + diet + "</div></fieldset>" +
    '<div class="acts"><button class="btn btn-p" type="submit">Save profile</button></div><p class="note" id="msg" aria-live="polite" style="margin-top:10px"></p></form></section>' +
    '<section class="card" aria-labelledby="fh"><h2 id="fh">People you follow</h2><p class="note">Their recipes show first in your Saved recipes card.</p>' +
    cookList(others.filter((o) => following.has(o.id)), "You're not following anyone yet.") + "</section>" +
    '<section class="card" aria-labelledby="ch"><h2 id="ch">Find cooks</h2>' + cookList(others.filter((o) => !following.has(o.id)), "No other cooks yet.") + "</section>";
}

function renderOther() {
  const p = profiles.find((x) => x.id === viewId);
  if (!p) { root.innerHTML = '<section class="card raised"><h1>Cook not found</h1><p class="note" style="margin-top:6px"><a href="/profile">Go to your profile</a></p></section>'; return; }
  document.title = nameOf(p) + " | Plate Check";
  const g = GOALS.find((x) => x[0] === p.default_goal);
  const diets = (p.diets || []).map((d) => '<span class="chip">' + esc((DIETS.find((x) => x[0] === d) || [d, d])[1]) + "</span>").join("");
  const t = [p.daily_calories && p.daily_calories + " kcal", p.daily_protein && p.daily_protein + " g protein", p.daily_fiber && p.daily_fiber + " g fiber"].filter(Boolean);
  const f = following.has(p.id);
  root.innerHTML = '<section class="card raised"><div class="pcp-head">' + avatar(p) + '<div><h1>' + esc(nameOf(p)) + "</h1>" +
    (g && g[0] !== "none" ? '<p class="note" style="margin-top:6px">Goal: ' + g[1].toLowerCase() + "</p>" : "") +
    (t.length ? '<p class="note">Daily targets: ' + t.join(" · ") + "</p>" : "") +
    (diets ? '<div class="chips">' + diets + "</div>" : "") + "</div></div>" +
    '<div class="acts"><button class="btn' + (f ? "" : " btn-p") + '" type="button" data-f="' + p.id + '">' + (f ? "Following · tap to unfollow" : "Follow") + "</button></div>" +
    '<p style="margin-top:12px"><a class="home" href="/profile">Your profile</a></p></section>';
}

const rerender = () => (viewId && viewId !== me.id ? renderOther() : renderMine());

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  const id = b.dataset.f;
  b.disabled = true;
  const { error } = following.has(id)
    ? await sb.from("follows").delete().eq("follower_id", me.id).eq("followee_id", id)
    : await sb.from("follows").insert({ follower_id: me.id, followee_id: id });
  if (!error) following.has(id) ? following.delete(id) : following.add(id);
  rerender();
  const nb = document.querySelector('[data-f="' + id + '"]');
  if (nb) nb.focus();
});

document.addEventListener("change", async (e) => {
  if (e.target.id !== "photo") return;
  const file = e.target.files && e.target.files[0];
  const err = $("#photoerr");
  if (!file) return;
  if (!file.type.startsWith("image/")) { err.textContent = "Choose a photo file, like a JPG or PNG."; return; }
  if (file.size > 5 * 1024 * 1024) { err.textContent = "That photo is over 5 MB. Choose a smaller one."; return; }
  err.textContent = "";
  const path = me.id + "/avatar-" + Date.now();
  const up = await sb.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: true });
  if (up.error) { err.textContent = "We could not upload that photo. Try again."; return; }
  const p = profiles.find((x) => x.id === me.id);
  const old = p.avatar_path;
  await sb.from("profiles").update({ avatar_path: path, updated_at: new Date().toISOString() }).eq("id", me.id);
  if (old) sb.storage.from("avatars").remove([old]);
  p.avatar_path = path;
  const { data } = await sb.storage.from("avatars").createSignedUrl(path, 3600);
  if (data) urls[me.id] = data.signedUrl;
  const keep = { name: $("#dname").value };
  renderMine();
  $("#dname").value = keep.name;
  $("#msg").textContent = "Photo updated.";
});

document.addEventListener("submit", async (e) => {
  if (e.target.id !== "pform") return;
  e.preventDefault();
  const name = $("#dname").value.trim();
  $("#nameerr").textContent = name ? "" : "Add your name so other cooks know who you are.";
  const n = (id, lo, hi) => { const v = $("#" + id).value.trim(); if (!v) return null; const x = Math.round(+v); return x >= lo && x <= hi ? x : NaN; };
  const cal = n("cal", 500, 10000), pro = n("pro", 0, 500), fib = n("fib", 0, 200);
  const bad = [Number.isNaN(cal) && "calories between 500 and 10,000", Number.isNaN(pro) && "protein between 0 and 500 g", Number.isNaN(fib) && "fiber between 0 and 200 g"].filter(Boolean);
  $("#tgterr").textContent = bad.length ? "Use " + bad.join(", ") + "." : "";
  if (!name || bad.length) return;
  const row = {
    display_name: name,
    default_goal: (document.querySelector("input[name=goal]:checked") || {}).value || "none",
    daily_calories: cal, daily_protein: pro, daily_fiber: fib,
    diets: [...document.querySelectorAll("input[name=diet]:checked")].map((x) => x.value),
    updated_at: new Date().toISOString(),
  };
  $("#msg").textContent = "Saving.";
  const { error } = await sb.from("profiles").update(row).eq("id", me.id);
  if (!error) Object.assign(profiles.find((x) => x.id === me.id), row);
  $("#msg").textContent = error ? "We could not save your profile. Try again." : "Profile saved.";
});

load();
