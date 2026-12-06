(function () {
  var btn = document.createElement("a");
  btn.href = "gallery.html";
  btn.className = "mascot-float";
  btn.setAttribute("aria-label", "昔のコスモス写真館へ");
  btn.innerHTML =
    '<img src="images/chance-kun.webp" alt="チャンス君" class="mascot-float-img">' +
    '<span class="mascot-float-label">写真館はこちら</span>';
  document.body.appendChild(btn);
})();
