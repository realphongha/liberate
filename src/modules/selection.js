(function () {
  let styleEl = null;
  let mutationCallback = null;

  function injectCSS() {
    // isConnected guard: if the page removed our style node, the stale
    // reference must not block re-injection.
    if (styleEl && styleEl.isConnected) return;
    styleEl = null;
    styleEl = document.createElement('style');
    styleEl.textContent =
      '* { user-select: text !important; -webkit-user-select: text !important; }';
    document.documentElement.appendChild(styleEl);
  }

  function removeCSS() {
    if (styleEl) {
      styleEl.remove();
      styleEl = null;
    }
  }

  LiberateEngine.registerModule('selection', {
    _active: false,
    onActivate: function () {
      injectCSS();
      LiberateEvents.intercept('selectstart');
      LiberateEvents.interceptCapture('selectstart');
      mutationCallback = function () {
        if (!LiberateEngine.getModuleSettings('selection')) return;
        injectCSS();
      };
      LiberateMutation.onNodeAdded(mutationCallback);
      LiberateEngine.log('Selection unlock active');
    },
    onDeactivate: function () {
      if (mutationCallback) {
        LiberateMutation.off(mutationCallback);
        mutationCallback = null;
      }
      removeCSS();
      LiberateEvents.release('selectstart');
      LiberateEvents.releaseCapture('selectstart');
      LiberateEngine.log('Selection unlock inactive');
    },
  });
})();
