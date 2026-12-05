(function () {
  var INTERVAL_MS = 6000;
  var TRANSITION_MS = 1100;

  function initSlideshows() {
    document.querySelectorAll(".hero-slideshow").forEach(function (container) {
      if (container.dataset.slideshowInit) return;
      var slides = Array.from(container.querySelectorAll(".slide"));
      if (slides.length === 0) return;
      container.dataset.slideshowInit = "true";

      var progressWrap = container.querySelector(".slideshow-dots");
      if (progressWrap) {
        progressWrap.className = "slideshow-progress";
        progressWrap.innerHTML = "";
      }
      var segs = [];

      function buildProgress() {
        slides = Array.from(container.querySelectorAll(".slide"));
        if (!progressWrap) return;
        progressWrap.innerHTML = "";
        segs = [];
        slides.forEach(function (_, i) {
          var seg = document.createElement("div");
          seg.className = "slideshow-progress-seg";
          var fill = document.createElement("div");
          fill.className = "slideshow-progress-fill";
          seg.appendChild(fill);
          seg.addEventListener("click", function () { goTo(i); });
          progressWrap.appendChild(seg);
          segs.push(seg);
        });
        updateProgress();
      }

      function updateProgress() {
        var activeFill = null;
        segs.forEach(function (seg, i) {
          var fill = seg.querySelector(".slideshow-progress-fill");
          seg.classList.remove("is-active");
          fill.style.transition = "none";
          fill.style.width = "0%";
          if (i === current) {
            seg.classList.add("is-active");
            activeFill = fill;
          }
        });
        if (activeFill) {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              activeFill.style.transition = "width " + INTERVAL_MS + "ms linear";
              activeFill.style.width = "100%";
            });
          });
        }
      }

      var current = 0;
      var transitioning = false;

      function goTo(index) {
        slides = Array.from(container.querySelectorAll(".slide"));
        if (slides.length === 0) return;
        if (transitioning) return;
        var next = ((index % slides.length) + slides.length) % slides.length;
        if (next === current) return;
        transitioning = true;

        var leaving = slides[current];
        var entering = slides[next];

        leaving.classList.remove("is-active");
        leaving.classList.add("is-leaving");
        entering.classList.add("is-active");

        current = next;
        updateProgress();

        setTimeout(function () {
          leaving.classList.remove("is-leaving");
          leaving.style.opacity = "";
          leaving.style.transform = "";
          transitioning = false;
        }, TRANSITION_MS);
      }

      buildProgress();

      slides.forEach(function (s, i) {
        s.classList.toggle("is-active", i === 0);
      });

      var timer = null;
      function startTimer() {
        stopTimer();
        if (slides.length > 1) {
          timer = setInterval(function () {
            slides = Array.from(container.querySelectorAll(".slide"));
            goTo(current + 1);
          }, INTERVAL_MS);
        }
      }
      function stopTimer() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      startTimer();

      container.addEventListener("slideshow-reinit", function () {
        stopTimer();
        slides = Array.from(container.querySelectorAll(".slide"));
        current = 0;
        slides.forEach(function (s, i) {
          s.classList.remove("is-active", "is-leaving");
          s.style.opacity = "";
          s.style.transform = "";
          if (i === 0) s.classList.add("is-active");
        });
        buildProgress();
        startTimer();
      });
    });
  }

  document.addEventListener("content-loaded", function () {
    document.querySelectorAll(".hero-slideshow").forEach(function (c) {
      delete c.dataset.slideshowInit;
    });
    initSlideshows();
  });

  document.addEventListener("DOMContentLoaded", initSlideshows);
})();
