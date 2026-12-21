import { useEffect, useRef } from "react";
import "./MainApp.css";

function wheelPixels(deltaMode, deltaY, feed) {
  if (deltaMode === WheelEvent.DOM_DELTA_PAGE) return deltaY * feed.clientHeight;
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) {
    const style = getComputedStyle(feed);
    return deltaY * (parseFloat(style.lineHeight) || parseFloat(style.fontSize));
  }
  return deltaY;
}

function PoemFeed({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!window.CSS?.supports("-moz-appearance", "none")) return;

    const feed = ref.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motion = null;
    let frame;

    function animate() {
      const { from, to, start, snapping } = motion;
      const duration = snapping ? 180 : 90;
      const progress = Math.min(1, (performance.now() - start) / duration);
      feed.scrollTop = from + (to - from) * (1 - (1 - progress) ** 3);
      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      } else {
        feed.style.scrollSnapType = "";
        motion = null;
      }
    }

    function handleWheel(event) {
      if (!event.cancelable || event.defaultPrevented || reducedMotion.matches ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          event.target.closest("nav")) return;

      const { deltaMode, deltaX, deltaY } = event;
      if (Math.abs(deltaY) <= Math.abs(deltaX)) return;

      const delta = wheelPixels(deltaMode, deltaY, feed);
      event.preventDefault();
      const from = feed.scrollTop;
      if (motion) {
        const sameDirection = (motion.to - motion.from) * delta > 0;
        // Finish a page turn without restarting it on every wheel tick.
        if (motion.snapping && sameDirection) return;
        cancelAnimationFrame(frame);
        feed.style.scrollSnapType = "";
        // Within a tall poem add each tick to the pending destination.
        if (sameDirection || motion.snapping) feed.scrollTop = motion.to;
        motion = null;
      }

      // Ask Firefox for the native snap destination, then rewind before paint
      // so we can animate there without its instant jump or long smooth scroll.
      const base = feed.scrollTop;
      feed.scrollBy({ top: delta, behavior: "instant" });
      const to = feed.scrollTop;
      if (to === from) return;

      const distance = Math.abs(to - base);
      const snapping = distance > Math.abs(delta) + 1 || distance > feed.clientHeight / 2;
      feed.style.scrollSnapType = "none";
      feed.scrollTop = from;
      motion = { from, to, start: performance.now(), snapping };
      frame = requestAnimationFrame(animate);
    }

    // React's wheel listener is passive, so it cannot cancel the instant scroll.
    feed.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      feed.removeEventListener("wheel", handleWheel);
      cancelAnimationFrame(frame);
      feed.style.scrollSnapType = "";
    };
  }, []);

  return <main ref={ref} className={`App poem-feed ${className}`.trim()}>{children}</main>;
}

export default PoemFeed;
