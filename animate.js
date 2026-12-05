(function () {
  if (!("IntersectionObserver" in window)) return;

  var SELECTORS = [
    ".page-heading",
    ".sub-heading",
    ".content > p",
    ".info-table",
    ".button-row",
    ".contact-button",
    ".banner-card",
    ".icon-card",
    ".products-item",
    ".eq-card",
    ".form-group",
    "form .form-row",
    ".company-table",
  ];

  var GRID_PARENTS = ["#products-gacha-grid", "#products-vend-grid", "#equipment-list", ".card-grid"];

  function isInGrid(el) {
    return GRID_PARENTS.some(function (sel) {
      return el.closest(sel);
    });
  }

  function setupAnimations() {
    if (document.body.classList.contains("ck-edit-mode")) return;

    var gridCounters = {};

    SELECTORS.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (el.dataset.animReady) return;
        el.dataset.animReady = "1";
        el.classList.add("sa-ready");

        if (isInGrid(el)) {
          var parent = el.parentElement;
          if (!parent._saGridCount) parent._saGridCount = 0;
          el.style.transitionDelay = (parent._saGridCount * 0.08) + "s";
          parent._saGridCount++;
        }
      });
    });

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("sa-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll(".sa-ready").forEach(function (el) {
      obs.observe(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupAnimations);
  } else {
    setupAnimations();
  }

  document.addEventListener("content-loaded", function () {
    setTimeout(setupAnimations, 50);
  });
})();
