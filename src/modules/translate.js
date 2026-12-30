(function () {
  let mutationCallback = null;

  const TARGET_SELECTOR = '[translate],.notranslate,.google-src-text';

  function removeTranslateNo(element) {
    if (element.nodeType !== Node.ELEMENT_NODE) return;
    element.removeAttribute('translate');
    element.classList.remove('notranslate');
    element.classList.remove('google-src-text');
  }

  function removeMetaTags() {
    const meta = document.querySelector('meta[name="google"][content="notranslate"]');
    if (meta) meta.remove();
  }

  function scanAndClean(node) {
    removeTranslateNo(node);
    node.querySelectorAll('*').forEach(removeTranslateNo);
  }

  // Fast bail: most nodes added by SPAs contain nothing to clean. One native
  // selector probe (early-exits on first match) replaces a JS loop making
  // three DOM calls on every descendant.
  function hasTargets(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    if (node.matches && node.matches(TARGET_SELECTOR)) return true;
    return Boolean(node.querySelector && node.querySelector(TARGET_SELECTOR));
  }

  // The notranslate meta tag only ever lives in the document head, so
  // only pay for a document-wide query when a head node actually changed.
  // Body mutations (the overwhelming majority on SPAs) skip it entirely.
  function maybeRemoveMeta(node) {
    if (
      node.tagName === 'META' ||
      node === document.head ||
      (document.head && document.head.contains(node))
    ) {
      removeMetaTags();
    }
  }

  LiberateEngine.registerModule('translate', {
    _active: false,
    onActivate: function () {
      removeMetaTags();
      if (hasTargets(document.documentElement)) {
        scanAndClean(document.documentElement);
      }
      mutationCallback = function (node) {
        if (!LiberateEngine.getModuleSettings('translate')) return;
        maybeRemoveMeta(node);
        if (hasTargets(node)) {
          scanAndClean(node);
        }
      };
      LiberateMutation.onNodeAdded(mutationCallback);
      LiberateEngine.log('Translate unlock active');
    },
    onDeactivate: function () {
      if (mutationCallback) {
        LiberateMutation.off(mutationCallback);
        mutationCallback = null;
      }
      LiberateEngine.log('Translate unlock inactive');
    },
  });
})();
