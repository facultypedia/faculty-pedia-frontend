import AOS from "aos";
import "aos/dist/aos.css";

let initialized = false;

// AOS.init registers global listeners and a MutationObserver every time it
// runs, so initialise once and only refresh on subsequent mounts.
export function initAOS() {
  if (typeof window === "undefined") return;
  if (!initialized) {
    AOS.init({ duration: 1000, once: true });
    initialized = true;
  } else {
    AOS.refreshHard();
  }
}
