(function () {
  const serviceWorker = navigator.serviceWorker;
  if (!serviceWorker) return;

  let controller = serviceWorker.controller;
  let reloadPending = false;
  let reloading = false;

  function reloadWhenVisible() {
    if (!reloadPending || reloading || document.visibilityState !== 'visible') return;
    reloading = true;
    window.location.reload();
  }

  serviceWorker.addEventListener('controllerchange', () => {
    const nextController = serviceWorker.controller;
    if (controller && nextController && nextController !== controller) {
      reloadPending = true;
    }
    controller = nextController;
    reloadWhenVisible();
  });

  serviceWorker.register('/service-worker.js', { updateViaCache: 'none' })
    .then(registration => {
      function checkForUpdate() {
        if (document.visibilityState !== 'visible') return;
        reloadWhenVisible();
        if (!reloading) registration.update().catch(() => {});
      }

      registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
      document.addEventListener('visibilitychange', checkForUpdate);
      window.addEventListener('pageshow', checkForUpdate);
      window.addEventListener('online', checkForUpdate);
      checkForUpdate();
    })
    .catch(() => {});
})();
