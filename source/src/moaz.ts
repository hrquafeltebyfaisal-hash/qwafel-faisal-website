// Enhancements adapted from Moaz "Moza Flutter" reels to the web/PWA:
// - toastification: stacked toasts with progress bar instead of alert()
// - liquid pull-to-refresh: refresh fires immediately on release
// - screenshot protection (web can't block capture): blur ID photos when
//   the tab/window loses focus, so previews/recents don't leak them
// - iOS keyboard Done: inputMode/enterKeyHint/autocomplete on every field
// - haptic feedback on key actions (navigator.vibrate)

const en = () => { try { return localStorage.getItem("qwafel-lang") === "en"; } catch { return false; } };

function toast(message: string, kind: "error" | "success" | "info" = "info") {
  let host = document.getElementById("qwafel-toasts");
  if (!host) {
    host = document.createElement("div");
    host.id = "qwafel-toasts";
    host.style.cssText = "position:fixed;top:calc(12px + env(safe-area-inset-top));inset-inline:12px;z-index:10000;display:grid;gap:8px;justify-items:center;pointer-events:none";
    document.body.appendChild(host);
  }
  const el = document.createElement("div");
  el.setAttribute("role", kind === "error" ? "alert" : "status");
  el.dir = en() ? "ltr" : "rtl";
  const colors = { error: "#b91c1c", success: "#0f766e", info: "#013a75" } as const;
  const icons = { error: "⚠", success: "✓", info: "ℹ" } as const;
  el.style.cssText = `pointer-events:auto;position:relative;overflow:hidden;max-width:520px;width:100%;background:${colors[kind]};color:#fff;border-radius:16px;padding:12px 16px;font-weight:700;font-size:14px;box-shadow:0 18px 40px -18px rgba(0,0,0,.55);display:flex;gap:10px;align-items:flex-start;cursor:pointer`;
  const icon = document.createElement("span"); icon.textContent = icons[kind]; icon.setAttribute("aria-hidden", "true");
  const text = document.createElement("span"); text.textContent = message;
  const bar = document.createElement("span");
  bar.style.cssText = "position:absolute;bottom:0;inset-inline-start:0;height:3px;background:rgba(255,255,255,.85);width:100%;transform-origin:inline-start;transition:transform 5s linear";
  el.append(icon, text, bar);
  host.appendChild(el);
  requestAnimationFrame(() => { bar.style.transform = "scaleX(0)"; });
  const close = () => { el.style.opacity = "0"; el.style.transition = "opacity .25s"; setTimeout(() => el.remove(), 260); };
  const timer = setTimeout(close, 5000);
  el.addEventListener("click", () => { clearTimeout(timer); close(); });
  try { navigator.vibrate?.(kind === "error" ? [40, 40, 40] : 25); } catch {}
}
(window as any).qwafelToast = toast;

export function initMoaz() {
  // Toastification: alert() becomes a non-blocking toast.
  window.alert = (msg?: unknown) => toast(String(msg ?? ""), "error");

  // Keyboard hints (iOS Done / right keyboard / autofill) on all fields,
  // including ones React renders later.
  const hint = (root: ParentNode) => {
    root.querySelectorAll?.("input").forEach((input) => {
      const t = (input.getAttribute("type") || "text").toLowerCase();
      const name = `${input.name} ${input.id} ${input.placeholder}`.toLowerCase();
      if (t === "tel" || /phone|mobile|هاتف|موبايل|رقم/.test(name)) {
        input.inputMode = "tel"; if (!input.autocomplete) input.autocomplete = "tel";
      } else if (t === "email" || /email|بريد|ايميل|إيميل/.test(name)) {
        input.inputMode = "email"; if (!input.autocomplete) input.autocomplete = "email";
      } else if (t === "password") {
        if (!input.autocomplete) input.autocomplete = /new|جديد|إنشاء|انشاء/.test(name) ? "new-password" : "current-password";
      } else if (t === "number") {
        input.inputMode = "numeric";
      }
      if (!input.enterKeyHint) input.enterKeyHint = "done";
    });
  };
  hint(document);
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => {
    if (n instanceof HTMLElement) hint(n);
  }))).observe(document.body, { childList: true, subtree: true });

  // ID-photo privacy: blur sensitive images whenever the page is hidden
  // or the window loses focus (recents preview / screen-share leak).
  const sensitive = () => document.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
    const label = `${img.alt} ${img.title}`;
    if (/بطاقة|هوية|id card|identity/i.test(label)) img.dataset.qwafelSensitive = "1";
  });
  const setBlur = (on: boolean) => {
    sensitive();
    document.querySelectorAll<HTMLImageElement>('img[data-qwafel-sensitive="1"]').forEach((img) => {
      img.style.filter = on ? "blur(18px)" : "";
    });
  };
  document.addEventListener("visibilitychange", () => setBlur(document.visibilityState !== "visible"));
  window.addEventListener("blur", () => setBlur(true));
  window.addEventListener("focus", () => setBlur(false));

  // Pull-to-refresh in the portal/admin only; refresh starts the moment
  // the finger lifts (Moaz's settleDuration lesson), animation aside.
  let startY = 0, pulling = false;
  const indicator = document.createElement("div");
  indicator.style.cssText = "position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translate(-50%,-60px);z-index:9998;background:#013a75;color:#fff;border-radius:999px;padding:8px 16px;font-weight:800;font-size:13px;transition:transform .2s;pointer-events:none";
  indicator.textContent = en() ? "Release to refresh" : "سيب عشان تحدّث";
  document.body.appendChild(indicator);
  const inPortal = () => /portal|admin/.test(location.hash);
  document.addEventListener("touchstart", (e) => {
    pulling = inPortal() && window.scrollY <= 0 && !document.activeElement?.matches("input,textarea,select");
    startY = e.touches[0]?.clientY ?? 0;
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!pulling) return;
    const dy = (e.touches[0]?.clientY ?? 0) - startY;
    indicator.style.transform = `translate(-50%,${dy > 80 ? 0 : -60}px)`;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!pulling) return;
    pulling = false;
    indicator.style.transform = "translate(-50%,-60px)";
    const dy = (e.changedTouches[0]?.clientY ?? 0) - startY;
    if (dy > 80) { try { navigator.vibrate?.(30); } catch {} window.location.reload(); }
  }, { passive: true });
}
