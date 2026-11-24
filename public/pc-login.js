import { sb } from "/pc-sb.js";
import { createLovableAuth } from "https://esm.sh/@lovable.dev/cloud-auth-js@1.2.1";
const lovableAuth = createLovableAuth();

const $ = (s) => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const next = qs.get("next");
const home = next === "saved" ? "/#savedcard" : next === "profile" ? "/profile" : "/";
let mode = location.pathname === "/reset-password" ? "recover" : qs.get("mode") === "signup" ? "signup" : "login";

const T = {
  login: { h: "Log in to Plate Check", btn: "Log in", alt: "New here? Create an account", altMode: "signup" },
  signup: { h: "Create your Plate Check account", btn: "Create account", alt: "Already have an account? Log in", altMode: "login" },
  forgot: { h: "Reset your password", btn: "Send reset link", alt: "Back to log in", altMode: "login" },
  recover: { h: "Choose a new password", btn: "Save new password", alt: "Back to log in", altMode: "login" },
};

function setErr(id, msg) {
  const el = $("#" + id);
  el.textContent = msg || "";
  const input = el.previousElementSibling;
  if (input && input.tagName === "INPUT") input.setAttribute("aria-invalid", msg ? "true" : "false");
}

function show() {
  const t = T[mode];
  $("#lh").textContent = t.h;
  $("#go").textContent = t.btn;
  $("#alt").textContent = t.alt;
  $("#emailrow").hidden = mode === "recover";
  $("#pwrow").hidden = mode === "forgot";
  $("#forgot").hidden = mode !== "login";
  $("#pw").setAttribute("autocomplete", mode === "login" ? "current-password" : "new-password");
  $("#pwlabel").textContent = mode === "recover" ? "New password" : "Password";
  $("#pwhint").hidden = mode === "login";
  $("#consent").hidden = mode === "forgot" || mode === "recover";
  $("#msg").textContent = "";
  setErr("emailerr", "");
  setErr("pwerr", "");
}

$("#alt").addEventListener("click", () => {
  mode = T[mode].altMode;
  if (location.pathname === "/reset-password") history.replaceState(null, "", "/login");
  show();
  $(mode === "recover" ? "#pw" : "#email").focus();
});
$("#forgot").addEventListener("click", () => {
  mode = "forgot";
  show();
  $("#email").focus();
});

$("#google").addEventListener("click", async () => {
  const err = $("#googleerr");
  err.textContent = "";
  const r = await lovableAuth.signInWithOAuth("google", { redirect_uri: location.origin + "/" });
  if (r.redirected) return;
  if (r.error) {
    err.textContent = "Google sign-in did not finish. Try again or use your email.";
    return;
  }
  const { error } = await sb.auth.setSession(r.tokens);
  if (error) err.textContent = "Google sign-in did not finish. Try again or use your email.";
  else location.href = home;
});

$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("#email").value.trim();
  const pw = $("#pw").value;
  setErr("emailerr", "");
  setErr("pwerr", "");
  $("#msg").textContent = "";
  let bad = false;
  if (mode !== "recover" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setErr("emailerr", "Enter your email address, like name@example.com.");
    bad = true;
  }
  if (mode !== "forgot" && (mode === "login" ? !pw : pw.length < 8)) {
    setErr("pwerr", mode === "login" ? "Enter your password." : "Use at least 8 characters.");
    bad = true;
  }
  if (bad) {
    (document.querySelector('[aria-invalid="true"]') || $("#email")).focus();
    return;
  }
  const go = $("#go");
  go.disabled = true;
  try {
    if (mode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email, password: pw });
      if (error) {
        if (/confirm/i.test(error.message)) setErr("emailerr", "Confirm your email first. Check your inbox for the link.");
        else setErr("pwerr", "That email and password do not match. Try again or reset your password.");
        $("#pw").focus();
        return;
      }
      location.href = home;
    } else if (mode === "signup") {
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.origin + home } });
      if (error) {
        if (/registered|exists/i.test(error.message)) setErr("emailerr", "There is already an account with this email. Log in instead.");
        else if (/password/i.test(error.message)) setErr("pwerr", "Choose a stronger password. Try a longer one that is harder to guess.");
        else setErr("emailerr", "We could not create your account. Try again in a moment.");
        return;
      }
      if (data.session) location.href = home;
      else {
        const r = await sb.auth.signInWithPassword({ email, password: pw });
        if (r.error) $("#msg").textContent = "Your account is ready. Log in to continue.";
        else location.href = home;
      }
    } else if (mode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/reset-password" });
      if (error) setErr("emailerr", "We could not send the link. Try again in a moment.");
      else $("#msg").textContent = "If there is an account for " + email + ", a reset link is on its way.";
    } else if (mode === "recover") {
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) setErr("pwerr", "This reset link has expired. Ask for a new one.");
      else {
        $("#msg").textContent = "Your new password is saved. Taking you back to Plate Check.";
        setTimeout(() => (location.href = "/"), 1200);
      }
    }
  } finally {
    go.disabled = false;
  }
});

show();
if (mode !== "recover") {
  sb.auth.getSession().then(({ data }) => {
    if (data.session) location.href = home;
  });
}
