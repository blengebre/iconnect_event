/**
 * Tiny dependency-free confetti burst using the Web Animations API.
 * Silent no-op when the user prefers reduced motion or off-screen (SSR).
 */
const COLORS = ["var(--accent)", "var(--gold)", "var(--emerald)", "var(--blue)", "var(--purple)"];

export function confettiBurst(origin?: { x?: number; y?: number }) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 96; // near the top-center toast
  const layer = document.createElement("div");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;";
  document.body.appendChild(layer);
  const cleanup = () => layer.remove();

  const N = 20;
  for (let i = 0; i < N; i++) {
    const piece = document.createElement("div");
    const size = 6 + Math.random() * 6;
    piece.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size * 0.62}px;border-radius:2px;background:${COLORS[i % COLORS.length]};will-change:transform,opacity;`;
    layer.appendChild(piece);

    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15; // upward-ish spread
    const dist = 120 + Math.random() * 170;
    const dx = Math.cos(angle) * dist;
    const dyUp = Math.sin(angle) * dist; // negative = up
    const fall = 260 + Math.random() * 200;
    const rot = Math.random() * 720 - 360;
    const anim = piece.animate(
      [
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * 0.6}px, ${dyUp}px) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${dx}px, ${dyUp + fall}px) rotate(${rot}deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 700, easing: "cubic-bezier(0.2,0.6,0.3,1)", fill: "forwards" },
    );
    if (i === N - 1) anim.onfinish = cleanup;
  }
  // Safety net in case onfinish never fires.
  setTimeout(cleanup, 2400);
}
