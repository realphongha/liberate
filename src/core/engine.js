const LiberateEngine = (function () {
  const modules = {};
  let currentSettings = null;
  const manualOverrides = {};

  let cachedDomain = null;

  function getDomain() {
    // Hostname never changes within a document; cache it instead of
    // re-running the regex on every mutation callback.
    if (cachedDomain === null) {
      cachedDomain = window.location.hostname.replace(/^www\./, '');
    }
    return cachedDomain;
  }

  function log(...args) {
    console.log('[Liberate]', ...args);
  }

  function getModuleSettings(moduleName) {
    if (!currentSettings) return false;
    if (!currentSettings.enabled) return false;

    if (manualOverrides[moduleName] !== undefined) {
      return manualOverrides[moduleName];
    }

    const domain = getDomain();
    const siteRule = currentSettings.siteRules && currentSettings.siteRules[domain];

    // An explicit per-site setting (true or false) wins over the global one.
    if (
      siteRule &&
      siteRule.modules &&
      siteRule.modules[moduleName] !== undefined
    ) {
      return siteRule.modules[moduleName];
    }

    if (currentSettings.modules && currentSettings.modules[moduleName] !== undefined) {
      return currentSettings.modules[moduleName];
    }

    return false;
  }

  function registerModule(name, module) {
    modules[name] = module;
  }

  function activateModule(name) {
    const mod = modules[name];
    if (!mod || mod._active) return;
    mod._active = true;
    if (mod.onActivate) {
      mod.onActivate();
      log(name + ' activated');
    }
  }

  function deactivateModule(name) {
    const mod = modules[name];
    if (!mod || !mod._active) return;
    mod._active = false;
    if (mod.onDeactivate) {
      mod.onDeactivate();
      log(name + ' deactivated');
    }
  }

  function refreshModule(name) {
    if (getModuleSettings(name)) {
      activateModule(name);
    } else {
      deactivateModule(name);
    }
  }

  function toggleModule(name, enabled) {
    manualOverrides[name] = enabled;
    refreshModule(name);
  }

  function clearOverrides() {
    for (const name in manualOverrides) {
      delete manualOverrides[name];
    }
  }

  function updateState(settings) {
    currentSettings = settings;
    clearOverrides();

    if (!settings.enabled) {
      for (const name in modules) {
        deactivateModule(name);
      }
      LiberateMutation.disconnect();
      return;
    }

    // No eager MutationObserver here: LiberateMutation starts lazily
    // when the first active module registers a callback (see mutation.js).

    for (const name in modules) {
      refreshModule(name);
    }

    const domain = getDomain();
    const activeList = Object.keys(modules).filter((n) => modules[n]._active);
    log('Domain:', domain, '| Active modules:', activeList.join(', '));
  }

  function init(settings) {
    // LiberateEvents patches prototypes lazily on first intercept() call,
    // so a fully-off extension costs (almost) nothing per page.
    updateState(settings);
  }

  return {
    registerModule, init, updateState, getDomain, log,
    toggleModule, refreshModule, getModuleSettings,
  };
})();
