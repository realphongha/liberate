document.addEventListener('DOMContentLoaded', function () {
  const toggle = document.getElementById('toggle');
  const statusText = document.getElementById('statusText');
  const domainLabel = document.getElementById('domainLabel');
  const disableAllBtn = document.getElementById('disableAllBtn');
  const resetSiteBtn = document.getElementById('resetSiteBtn');
  const moduleItems = document.querySelectorAll('.module-item');

  let currentDomain = '';
  let tabId = null;
  // Mirrors LiberateSettings DEFAULTS (settings.js): all off until opted in.
  let currentModules = {
    translate: false,
    selection: false,
    copy: false,
    rightClick: false,
  };

  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (!tabs || !tabs.length) return;
    tabId = tabs[0].id;
    const url = new URL(tabs[0].url);
    currentDomain = url.hostname.replace(/^www\./, '');

    if (url.protocol === 'chrome:' || url.protocol === 'about:' || url.protocol === 'edge:') {
      domainLabel.textContent = 'N/A';
      disableAllBtn.disabled = true;
      resetSiteBtn.disabled = true;
      return;
    }

    domainLabel.textContent = currentDomain;
    loadSettings();
  });

  function loadSettings() {
    chrome.storage.sync.get(
      {
        enabled: false,
        modules: Object.assign({}, currentModules),
        siteRules: {},
      },
      function (result) {
        toggle.checked = result.enabled === true;
        updateUI(result.enabled === true);

        currentModules = Object.assign({}, currentModules, result.modules || {});

        const siteRule = result.siteRules && result.siteRules[currentDomain];
        const siteModules = (siteRule && siteRule.modules) || {};

        moduleItems.forEach(function (item) {
          const moduleName = item.dataset.module;
          const cb = item.querySelector('input[type="checkbox"]');
          // Effective state: an explicit per-site setting wins (true or
          // false), otherwise the global module setting (off by default).
          cb.checked =
            moduleName in siteModules
              ? siteModules[moduleName] === true
              : currentModules[moduleName] === true;
          cb.disabled = result.enabled !== true;
        });
      }
    );
  }

  function sendToggle(moduleName, enabled) {
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'liberateToggle',
        module: moduleName,
        enabled: enabled,
      }, function () {});
    }
  }

  // Persists the full per-site module map (explicit true/false per module).
  // Passing null deletes the site rule, reverting to global settings.
  function saveSiteModules(modules) {
    chrome.storage.sync.get({ siteRules: {} }, function (result) {
      const siteRules = Object.assign({}, result.siteRules);
      if (modules) {
        siteRules[currentDomain] = { modules: modules };
      } else {
        delete siteRules[currentDomain];
      }
      chrome.storage.sync.set({ siteRules: siteRules });
    });
  }

  toggle.addEventListener('change', function () {
    const enabled = toggle.checked;
    chrome.storage.sync.set({ enabled: enabled });
    updateUI(enabled);
    moduleItems.forEach(function (item) {
      const cb = item.querySelector('input[type="checkbox"]');
      const moduleName = item.dataset.module;
      // The master switch only gates the modules; it must not force them
      // all on (or forget their individual settings). Each module keeps
      // the state shown by its own checkbox.
      cb.disabled = !enabled;
      sendToggle(moduleName, enabled && cb.checked);
    });
  });

  moduleItems.forEach(function (item) {
    const cb = item.querySelector('input[type="checkbox"]');
    cb.addEventListener('change', function () {
      const moduleName = item.dataset.module;
      sendToggle(moduleName, cb.checked);

      // Store every module's explicit state for this site. Only storing
      // the disabled ones (the old scheme) cannot represent "enabled"
      // now that the global default is off.
      const states = {};
      moduleItems.forEach(function (i) {
        const c = i.querySelector('input[type="checkbox"]');
        states[i.dataset.module] = c.checked;
      });
      saveSiteModules(states);
    });
  });

  disableAllBtn.addEventListener('click', function () {
    if (!currentDomain) return;
    const disabled = {};
    moduleItems.forEach(function (item) {
      const moduleName = item.dataset.module;
      const cb = item.querySelector('input[type="checkbox"]');
      cb.checked = false;
      disabled[moduleName] = false;
      sendToggle(moduleName, false);
    });
    saveSiteModules(disabled);
  });

  resetSiteBtn.addEventListener('click', function () {
    if (!currentDomain) return;
    saveSiteModules(null);
    moduleItems.forEach(function (item) {
      const cb = item.querySelector('input[type="checkbox"]');
      // Reset means back to the global module settings (all off by default).
      cb.checked = currentModules[item.dataset.module] === true;
      sendToggle(item.dataset.module, cb.checked);
    });
  });

  function updateUI(enabled) {
    statusText.textContent = enabled ? 'Enabled' : 'Disabled';
    statusText.style.color = enabled ? '#1a73e8' : '#5f6368';
  }
});
