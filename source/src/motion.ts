// حركات الواجهة العشرة (31/12/2026) — تحسين تدريجي بس، من غير تغيير سلوك:
// magnetic button + velocity tilt + hold to confirm هنا، والباقي CSS في theme.css.
const reduced = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const finePointer = () =>
  window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

export function initMotion() {
  if (typeof window === "undefined") return;

  // 3) Magnetic button: الزر الرئيسي بيقرب من المؤشر وهو قريب منه.
  // 9) Velocity tilt: الكارت بيميل على قد سرعة حركة المؤشر فوقه.
  if (finePointer() && !reduced()) {
    let lastTilt: { el: HTMLElement; x: number; y: number; t: number } | null = null;
    document.addEventListener("pointermove", (e) => {
      const target = e.target as HTMLElement;
      const magnet = target.closest?.("[data-magnetic]") as HTMLElement | null;
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        magnet.style.transform = `translate(${dx * 0.18}px, ${dy * 0.28}px)`;
      }
      const tilt = target.closest?.("[data-tilt]") as HTMLElement | null;
      if (tilt) {
        const now = performance.now();
        if (lastTilt?.el === tilt) {
          const dt = Math.max(now - lastTilt.t, 1);
          const vx = (e.clientX - lastTilt.x) / dt;
          const vy = (e.clientY - lastTilt.y) / dt;
          const ry = Math.max(-7, Math.min(7, vx * 9));
          const rx = Math.max(-5, Math.min(5, -vy * 7));
          tilt.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`;
        }
        lastTilt = { el: tilt, x: e.clientX, y: e.clientY, t: now };
      }
    }, { passive: true });
    document.addEventListener("pointerout", (e) => {
      const target = e.target as HTMLElement;
      const magnet = target.closest?.("[data-magnetic]") as HTMLElement | null;
      if (magnet && !magnet.contains(e.relatedTarget as Node)) magnet.style.transform = "";
      const tilt = target.closest?.("[data-tilt]") as HTMLElement | null;
      if (tilt && !tilt.contains(e.relatedTarget as Node)) tilt.style.transform = "";
    }, { passive: true });
  }

  // 2) Hold to confirm: أزرار الحذف ما بتتنفذش إلا بضغطة مطولة (900ms)
  //    والشريط الأحمر بيتملى وانت ضاغط. الكيبورد: Enter/Space مطولًا برضه.
  const HOLD_MS = 900;
  let holdTimer = 0;
  let holdEl: HTMLElement | null = null;
  let holdDone: HTMLElement | null = null;
  const cancelHold = () => {
    window.clearTimeout(holdTimer);
    holdEl?.classList.remove("qw-holding");
    holdEl = null;
  };
  const startHold = (el: HTMLElement) => {
    cancelHold();
    holdEl = el;
    el.classList.add("qw-holding");
    holdTimer = window.setTimeout(() => {
      el.classList.remove("qw-holding");
      holdDone = el;
      holdEl = null;
      try { navigator.vibrate?.(40); } catch {}
      el.click();
    }, HOLD_MS);
  };
  document.addEventListener("pointerdown", (e) => {
    const el = (e.target as HTMLElement).closest?.("[data-hold]") as HTMLElement | null;
    if (el) startHold(el);
  });
  document.addEventListener("pointerup", cancelHold);
  document.addEventListener("pointercancel", cancelHold);
  document.addEventListener("keydown", (e) => {
    if (e.repeat || (e.key !== "Enter" && e.key !== " ")) return;
    const el = (e.target as HTMLElement).closest?.("[data-hold]") as HTMLElement | null;
    if (el) { e.preventDefault(); startHold(el); }
  });
  document.addEventListener("keyup", (e) => {
    if (e.key === "Enter" || e.key === " ") cancelHold();
  });
  // أي كليك عادي على زرار حذف بيتلغي؛ التنفيذ بس بعد اكتمال الضغطة المطولة.
  document.addEventListener("click", (e) => {
    const el = (e.target as HTMLElement).closest?.("[data-hold]") as HTMLElement | null;
    if (!el) return;
    if (holdDone === el) { holdDone = null; return; }
    e.preventDefault();
    e.stopPropagation();
    el.classList.remove("qw-hold-hint");
    void el.offsetWidth;
    el.classList.add("qw-hold-hint");
  }, true);
}
