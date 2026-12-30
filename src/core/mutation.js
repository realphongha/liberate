const LiberateMutation = (function () {
  const callbacks = [];
  let observer = null;
  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;

    observer = new MutationObserver(function (mutations) {
      // Snapshot: callbacks may unregister themselves during dispatch.
      const current = callbacks.slice();
      for (let m = 0; m < mutations.length; m++) {
        const nodes = mutations[m].addedNodes;
        for (let n = 0; n < nodes.length; n++) {
          const node = nodes[n];
          if (node.nodeType === Node.ELEMENT_NODE) {
            for (let c = 0; c < current.length; c++) {
              current[c](node);
            }
          }
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  function onNodeAdded(callback) {
    callbacks.push(callback);
    // Lazy start: the observer only runs while a callback is registered,
    // so pages with every module off pay no MutationObserver overhead.
    init();
  }

  function off(callback) {
    const index = callbacks.indexOf(callback);
    if (index !== -1) {
      callbacks.splice(index, 1);
    }
    if (callbacks.length === 0) {
      disconnect();
    }
  }

  function disconnect() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    initialized = false;
    callbacks.length = 0;
  }

  return { init, onNodeAdded, off, disconnect };
})();
