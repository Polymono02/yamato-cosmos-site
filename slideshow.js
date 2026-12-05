(function () {
  var INTERVAL_MS = 6000;
  var TRANSITION_MS = 1100;

  function initSlideshows() {
    document.querySelectorAll(".hero-slideshow").forEach(function (container) {
      if (container.dataset.slideshowInit) return;
      var slides = Array.from(container.querySelectorAll(".slide"));
      if (slides.length === 0) return;
      container.dataset.slideshowInit = "true";

      var dotsWrap = container.querySelector(".slideshow-dots");
      if (dotsWrap) dotsWrap.innerHTML = "";
      var dots = [];

      function buildDots() {
        slides = Array.from(container.querySelectorAll(".slide"));
        if (!dotsWrap) return;
        dotsWrap.innerHTML = "";
        dots = [];
        slides.forEach(function (_, i) {
          var dot = document.createElement("span");
          dot.className = "slideshow-dot" + (i === current ? " is-active" : "");
          dot.addEventListener("click", function () { goTo(i); });
          dotsWrap.appendChild(dot);
          dots.push(dot);
        });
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

        if (dots[current]) dots[current].classList.remove("is-active");
        current = next;
        if (dots[current]) dots[current].classList.add("is-active");

        setTimeout(function () {
          leaving.classList.remove("is-leaving");
          leaving.style.opacity = "";
          leaving.style.transform = "";
          transitioning = false;
        }, TRANSITION_MS);
      }

      buildDots();

      // 最初のスライドを active に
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

      // 管理パネルからの再初期化要求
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
        buildDots();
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
