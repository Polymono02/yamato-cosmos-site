(function () {
  if (window.innerWidth > 600) return;

  var topBar = document.querySelector(".top-bar");
  var navBar = document.querySelector(".nav-bar");
  if (!topBar) return;

  // ハンバーガーボタン
  var btn = document.createElement("button");
  btn.className = "nav-hamburger";
  btn.setAttribute("aria-label", "メニューを開く");
  btn.textContent = "☰";
  topBar.insertBefore(btn, topBar.firstChild);

  // オーバーレイ
  var overlay = document.createElement("div");
  overlay.className = "nav-overlay";
  document.body.appendChild(overlay);

  // ドロワー
  var drawer = document.createElement("div");
  drawer.className = "nav-drawer";

  // 閉じるボタン
  var closeBtn = document.createElement("button");
  closeBtn.className = "nav-drawer-close";
  closeBtn.innerHTML = "<span>メニュー</span><span>✕</span>";
  drawer.appendChild(closeBtn);

  // ナビリンクをコピー
  if (navBar) {
    var clone = navBar.cloneNode(true);
    drawer.appendChild(clone);
  }

  document.body.appendChild(drawer);

  function openDrawer() {
    drawer.classList.add("is-open");
    overlay.classList.add("is-open");
  }

  function closeDrawer() {
    drawer.classList.remove("is-open");
    overlay.classList.remove("is-open");
  }

  btn.addEventListener("click", openDrawer);
  closeBtn.addEventListener("click", closeDrawer);
  overlay.addEventListener("click", closeDrawer);

  // リンクをタップしたら閉じる
  drawer.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", closeDrawer);
  });
})();
