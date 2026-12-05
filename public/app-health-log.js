// App Health browser logs. Public, origin-pinned key; nothing here is secret.
// Logs form submits, clicks on [data-log] elements, and client errors to the
// Logs tab at health.sassmaker.com. window.appHealthLog(event, options) is
// available for custom events. Source: app-health/examples/dropin-log-client.
(function () {
  var KEY = "ahk_pub_5bf5a9051a94105f660b28ef1e15c01915f3798773baf090b2ff4cb81625bc76", ENV = "production", logEndpoint = "https://ingest.sassmaker.com/v1/logs";
  var bootstrap = document.currentScript;
  var trackerReady;
  function startTracker(event) {
    if (!event.isTrusted || trackerReady) return;
    var script = document.createElement("script");
    script.src = "https://ingest.sassmaker.com/tracker.js";
    Object.assign(script.dataset, bootstrap.dataset);
    trackerReady = new Promise(function (resolve) {
      script.onload = function () {
        resolve();
        if (window.appHealth) window.dispatchEvent(new Event("paths-tracker-ready"));
      };
      script.onerror = function () { resolve(); };
    });
    document.head.appendChild(script);
    for (var type of ["pointerdown", "keydown", "click"]) window.removeEventListener(type, startTracker, true);
  }
  for (var type of ["pointerdown", "keydown", "click"]) window.addEventListener(type, startTracker, true);
  function id() { return crypto.randomUUID(); }
  function send(event, o) {
    o = o || {};
    var props = {}, src = o.props || {};
    for (var k in src) if (src[k] !== undefined) props[k] = typeof src[k] === "string" ? src[k].slice(0, 500) : src[k];
    var body = JSON.stringify({ public_key: KEY, batch_id: id(), schema_version: "v1", environment: ENV,
      logs: [{ log_id: id(), timestamp: Date.now(), event: event, level: o.level || "info", title: o.title, description: o.description, icon: o.icon, props: props }] });
    if (document.visibilityState === "hidden" && navigator.sendBeacon) { navigator.sendBeacon(logEndpoint, new Blob([body], { type: "text/plain" })); return; }
    fetch(logEndpoint, { method: "POST", headers: { "content-type": "text/plain" }, body: body, keepalive: true }).catch(function () {});
  }
  window.appHealthLog = send;
  document.addEventListener("submit", function (e) {
    var f = e.target; if (!f || f.tagName !== "FORM") return;
    send("form.submitted", { title: f.id || f.getAttribute("name") || f.getAttribute("action") || "form", props: { page: location.pathname } });
  }, true);
  document.addEventListener("click", function (e) {
    var eventTarget = e.target && e.target.closest ? e.target.closest("[data-health-event]") : null;
    var eventName = eventTarget && eventTarget.getAttribute("data-health-event");
    if (eventName && /^[a-z][a-z0-9_.:-]{0,63}$/.test(eventName) && (window.appHealth || trackerReady)) {
      var link = eventTarget.closest("a[href]");
      var destination = link && new URL(link.href, location.href);
      var sameTabNavigation = link && destination.origin === location.origin &&
        destination.pathname !== location.pathname && e.button === 0 &&
        !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey &&
        link.target !== "_blank" && !link.hasAttribute("download");
      if (sameTabNavigation) e.preventDefault();
      var delivery = Promise.resolve(trackerReady).then(function () {
        if (!window.appHealth) return;
        window.appHealth.track(eventName);
        if (sameTabNavigation && window.appHealth.flush) return window.appHealth.flush();
      }).catch(function () {});
      if (sameTabNavigation) {
        var navigated = false;
        var navigate = function () {
          if (navigated) return;
          navigated = true;
          location.assign(link.href);
        };
        setTimeout(navigate, 4500);
        delivery.then(navigate);
      }
    }
    var t = e.target && e.target.closest ? e.target.closest("[data-log]") : null;
    var name = t && t.getAttribute("data-log");
    if (name) send(name, { title: (t.textContent || "").trim().slice(0, 120) || name, props: { page: location.pathname } });
  }, true);
  window.addEventListener("error", function (e) {
    send("client.error", { level: "error", title: String(e.message || "error").slice(0, 200), props: { page: location.pathname } });
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e.reason && e.reason.message ? e.reason.message : String(e.reason);
    send("client.error", { level: "error", title: r.slice(0, 200), props: { page: location.pathname, kind: "rejection" } });
  });
})();
