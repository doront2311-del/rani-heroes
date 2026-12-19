// A new release waits (SPEC S13): the new service worker is installed in the background and
// only takes over when the game is on its start screen, then the page reloads once.
// Progress is in IndexedDB and is untouched by the swap.
let waiting: ServiceWorker | null = null;
let allowed = false;
let reloading = false;
/** This page asked a waiting worker to take over: reload when it does. */
let swapped = false;

function swap() {
  if (!waiting || !allowed) return;
  swapped = true;
  waiting.postMessage("SKIP_WAITING");
  waiting = null;
}

/** Call from the registration code: watches for a new worker that is ready and waiting. */
export function watchRegistration(reg: ServiceWorkerRegistration): void {
  const consider = (w: ServiceWorker | null) => {
    if (!w || !navigator.serviceWorker.controller) return; // first install: nothing to replace
    const check = () => {
      if (w.state === "installed") {
        waiting = w;
        swap();
      }
    };
    check();
    w.addEventListener("statechange", check);
  };
  consider(reg.waiting);
  consider(reg.installing);
  reg.addEventListener("updatefound", () => consider(reg.installing));
  // Reload only for a swap this page asked for (the first install also "changes" the controller).
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading || !swapped) return;
    reloading = true;
    location.reload();
  });
}

/** The game says whether now is a safe moment (start screen, no session). */
export function setUpdateAllowed(ok: boolean): void {
  allowed = ok;
  swap();
}
