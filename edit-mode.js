(function () {
  var pw = sessionStorage.getItem("ck_admin_pw");
  if (!pw) return;

  document.addEventListener("content-loaded", function () {
    enableEditMode();
  });

  function enableEditMode() {
    document.body.classList.add("ck-edit-mode");
    addSaveBar();
    document.querySelectorAll("[data-ck]").forEach(attachTextPencil);
    var slideshow = document.getElementById("hero-slideshow");
    if (slideshow) attachSlideshowPencil(slideshow);

    // 設置事例ギャラリー
    var gachaGrid = document.getElementById("products-gacha-grid");
    var vendGrid = document.getElementById("products-vend-grid");
    if (gachaGrid) enableProductsGridEditing(gachaGrid);
    if (vendGrid) enableProductsGridEditing(vendGrid);

    // 会社の歴史タイムライン
    var htTimeline = document.getElementById("history-timeline");
    if (htTimeline) enableHistoryEditing(htTimeline);

    // 貸し出し機器一覧
    var eqList = document.getElementById("equipment-list");
    if (eqList) enableEquipmentEditing(eqList);

    // ニュース
    var newsList = document.getElementById("news-list");
    if (newsList) enableNewsEditing(newsList);

    // 写真館ギャラリー
    var galleryGrid = document.getElementById("gallery-grid");
    if (galleryGrid) enableGalleryEditing(galleryGrid);
  }

  // ===== テキスト編集 =====

  function ensureRelative(el) {
    if (window.getComputedStyle(el).position === "static") {
      el.classList.add("ck-relative");
    }
  }

  function attachTextPencil(el) {
    if (el.getAttribute("data-ck-attr") === "src") {
      attachImagePencil(el, el.getAttribute("data-ck"));
      return;
    }
    ensureRelative(el);
    var pencil = document.createElement("button");
    pencil.className = "ck-pencil";
    pencil.type = "button";
    pencil.title = "編集";
    pencil.textContent = "✏️";
    pencil.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      startTextEdit(el);
    });
    el.appendChild(pencil);
  }

  function startTextEdit(el) {
    if (el.querySelector(".ck-edit-box")) return;
    var isMultiline = el.tagName === "P" || (el.textContent || "").length > 60;
    var box = document.createElement(isMultiline ? "textarea" : "input");
    box.className = "ck-edit-box";
    if (!isMultiline) box.type = "text";
    box.value = el.getAttribute("data-ck-text") || el.textContent.trim();
    var pencil = el.querySelector(".ck-pencil");
    el.setAttribute("data-ck-editing", "true");
    Array.from(el.childNodes).forEach(function (n) { if (n !== pencil) n.remove(); });
    el.insertBefore(box, pencil);
    box.focus();
    function commit() {
      var value = box.value;
      el.setAttribute("data-ck-text", value);
      box.remove();
      el.removeAttribute("data-ck-editing");
      el.insertBefore(document.createTextNode(value), pencil);
      markDirty();
    }
    box.addEventListener("blur", commit);
    box.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !isMultiline) { e.preventDefault(); box.blur(); }
    });
  }

  // ===== 画像編集 =====

  function attachImagePencil(imgEl) {
    var wrapper = imgEl.parentElement;
    if (!wrapper.classList.contains("ck-image-wrap")) {
      var box = document.createElement("span");
      box.className = "ck-image-wrap";
      wrapper.insertBefore(box, imgEl);
      box.appendChild(imgEl);
      wrapper = box;
    }
    if (wrapper.querySelector(".ck-pencil")) return;
    var fileInput = makeFileInput(function (file) {
      readAndUpload(file, function (newPath) {
        imgEl.src = newPath;
        imgEl.setAttribute("data-ck-text", newPath);
        markDirty();
      });
    });
    var pencil = makePencilButton("画像を変更", function () { fileInput.click(); });
    pencil.classList.add("ck-pencil-image");
    wrapper.appendChild(pencil);
    wrapper.appendChild(fileInput);
  }

  // ===== スライドショー =====

  var MAX_SLIDES = 4;

  function attachSlideshowPencil(slideshowEl) {
    if (slideshowEl.querySelector(".slideshow-admin-panel")) return;

    var panel = document.createElement("div");
    panel.className = "slideshow-admin-panel";

    var label = document.createElement("div");
    label.className = "slideshow-admin-label";
    label.textContent = "スライドショー管理（最大" + MAX_SLIDES + "枚）";

    var thumbsRow = document.createElement("div");
    thumbsRow.className = "slideshow-admin-thumbs";

    var addBtn = document.createElement("button");
    addBtn.className = "slideshow-admin-add";
    addBtn.type = "button";
    addBtn.title = "スライドを追加";
    addBtn.textContent = "＋";

    panel.appendChild(label);
    panel.appendChild(thumbsRow);
    panel.appendChild(addBtn);
    slideshowEl.appendChild(panel);

    function refreshPanel() {
      thumbsRow.innerHTML = "";
      var slides = Array.from(slideshowEl.querySelectorAll(".slide"));
      slides.forEach(function (slide, idx) {
        var thumb = buildThumb(slide, idx, slides, refreshPanel, slideshowEl);
        thumbsRow.appendChild(thumb);
      });
      addBtn.disabled = slides.length >= MAX_SLIDES;
    }

    addBtn.addEventListener("click", function () {
      var slides = slideshowEl.querySelectorAll(".slide");
      if (slides.length >= MAX_SLIDES) return;
      var input = makeFileInput(function (file) {
        readAndUpload(file, function (newPath) {
          var img = document.createElement("img");
          img.className = "slide";
          img.src = newPath;
          img.setAttribute("data-slide-path", newPath);
          img.alt = "スライド";
          var dotsWrap = slideshowEl.querySelector(".slideshow-dots");
          slideshowEl.insertBefore(img, dotsWrap || panel);
          slideshowEl.dispatchEvent(new CustomEvent("slideshow-reinit"));
          refreshPanel();
          markDirty();
        });
      }, getSlideshowAspect());
      input.click();
    });

    refreshPanel();
  }

  function buildThumb(slide, idx, allSlides, refresh, slideshowEl) {
    var thumb = document.createElement("div");
    thumb.className = "slideshow-admin-thumb";

    var img = document.createElement("img");
    img.src = slide.src;

    var overlay = document.createElement("div");
    overlay.className = "thumb-overlay";

    // 変更ボタン
    var changeBtn = document.createElement("button");
    changeBtn.className = "thumb-btn";
    changeBtn.type = "button";
    changeBtn.title = "写真を変更";
    changeBtn.textContent = "✏️";
    var fileInput = makeFileInput(function (file) {
      readAndUpload(file, function (newPath) {
        slide.src = newPath;
        slide.setAttribute("data-slide-path", newPath);
        img.src = newPath;
        markDirty();
      });
    }, getSlideshowAspect());
    changeBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      fileInput.click();
    });
    thumb.appendChild(fileInput);

    // 左移動ボタン
    var leftBtn = document.createElement("button");
    leftBtn.className = "thumb-btn";
    leftBtn.type = "button";
    leftBtn.title = "左へ移動";
    leftBtn.textContent = "◀";
    leftBtn.disabled = idx === 0;
    leftBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (idx === 0) return;
      var prev = allSlides[idx - 1];
      slideshowEl.insertBefore(slide, prev);
      slideshowEl.dispatchEvent(new CustomEvent("slideshow-reinit"));
      refresh();
      markDirty();
    });

    // 右移動ボタン
    var rightBtn = document.createElement("button");
    rightBtn.className = "thumb-btn";
    rightBtn.type = "button";
    rightBtn.title = "右へ移動";
    rightBtn.textContent = "▶";
    rightBtn.disabled = idx === allSlides.length - 1;
    rightBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (idx === allSlides.length - 1) return;
      var next = allSlides[idx + 1];
      slideshowEl.insertBefore(next, slide);
      slideshowEl.dispatchEvent(new CustomEvent("slideshow-reinit"));
      refresh();
      markDirty();
    });

    // 削除ボタン（1枚の場合は削除不可）
    var delBtn = document.createElement("button");
    delBtn.className = "thumb-btn";
    delBtn.type = "button";
    delBtn.title = "削除";
    delBtn.textContent = "✕";
    delBtn.style.color = "#d33";
    if (allSlides.length <= 1) delBtn.disabled = true;
    delBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (allSlides.length <= 1) return;
      if (!confirm("このスライドを削除しますか？")) return;
      slide.remove();
      slideshowEl.dispatchEvent(new CustomEvent("slideshow-reinit"));
      refresh();
      markDirty();
    });

    overlay.appendChild(leftBtn);
    overlay.appendChild(rightBtn);
    overlay.appendChild(changeBtn);
    overlay.appendChild(delBtn);
    thumb.appendChild(img);
    thumb.appendChild(overlay);
    return thumb;
  }

  // ===== 設置事例ギャラリー =====

  function enableProductsGridEditing(grid) {
    Array.from(grid.querySelectorAll(".products-item")).forEach(attachProductsItemControls);
    addProductsAddButton(grid);
  }

  function attachProductsItemControls(fig) {
    var img = fig.querySelector(".products-photo");
    var cap = fig.querySelector("figcaption");
    var fileInput = makeFileInput(function (file) {
      readAndUpload(file, function (newPath) {
        img.src = newPath;
        img.setAttribute("data-photo-path", newPath);
        markDirty();
      });
    });
    var photoPencil = makePencilButton("写真を変更", function () { fileInput.click(); });
    photoPencil.classList.add("ck-pencil-image");
    fig.appendChild(photoPencil);
    fig.appendChild(fileInput);

    var namePencil = document.createElement("button");
    namePencil.className = "ck-pencil ck-pencil-caption";
    namePencil.type = "button";
    namePencil.title = "名前を編集";
    namePencil.textContent = "✏️";
    namePencil.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      startInlineEdit(cap, namePencil, "data-name-text");
    });
    cap.appendChild(namePencil);

    var delBtn = makeDeleteButton(function () {
      if (confirm("この項目を削除しますか？")) { fig.remove(); markDirty(); }
    });
    fig.appendChild(delBtn);
  }

  function addProductsAddButton(grid) {
    var wrapper = document.createElement("div");
    wrapper.className = "products-add-wrapper";
    var addBtn = document.createElement("button");
    addBtn.className = "ck-add-item";
    addBtn.type = "button";
    addBtn.textContent = "＋ 追加";
    addBtn.addEventListener("click", function () {
      var fig = document.createElement("figure");
      fig.className = "products-item";
      var img = document.createElement("img");
      img.src = "";
      img.setAttribute("data-photo-path", "");
      img.className = "products-photo";
      var cap = document.createElement("figcaption");
      cap.textContent = "";
      fig.appendChild(img);
      fig.appendChild(cap);
      grid.insertBefore(fig, wrapper);
      attachProductsItemControls(fig);
      markDirty();
    });
    wrapper.appendChild(addBtn);
    grid.appendChild(wrapper);
  }

  function collectProductsItems(grid) {
    return Array.from(grid.querySelectorAll(".products-item")).map(function (fig) {
      var img = fig.querySelector(".products-photo");
      var cap = fig.querySelector("figcaption");
      var name = "";
      if (cap) {
        name = cap.getAttribute("data-name-text");
        if (name === null) {
          name = Array.from(cap.childNodes)
            .filter(function (n) { return n.nodeType === Node.TEXT_NODE; })
            .map(function (n) { return n.textContent; })
            .join("").trim();
        }
      }
      return {
        photo: (img && img.getAttribute("data-photo-path")) || "",
        name: name || ""
      };
    });
  }

  // ===== 会社の歴史タイムライン =====

  function enableHistoryEditing(tl) {
    Array.from(tl.querySelectorAll(".ht-item")).forEach(function (row) {
      attachHistoryItemControls(row);
      attachHistoryDragHandle(row, tl);
    });
    addHistoryAddButton(tl);
  }

  function attachHistoryItemControls(row) {
    var year = row.querySelector(".ht-year");
    var title = row.querySelector(".ht-title");
    var desc = row.querySelector(".ht-desc");
    var logoWrap = row.querySelector(".ht-logo-wrap");
    var logoImg = row.querySelector(".ht-logo");

    // ロゴ画像アップロード
    if (logoWrap && logoImg) {
      var logoFileInput = makeFileInput(function (file) {
        readAndUpload(file, function (newPath) {
          logoImg.src = newPath;
          logoImg.setAttribute("data-ht-logo", newPath);
          logoImg.style.display = "";
          markDirty();
        });
      });
      var logoPencil = makePencilButton("ロゴ画像を設定", function () { logoFileInput.click(); });
      logoPencil.classList.add("ck-pencil-image", "ck-pencil-ht-logo");
      logoWrap.appendChild(logoPencil);
      logoWrap.appendChild(logoFileInput);
    }

    attachFieldPencil(year, "data-ht-year", false);
    attachFieldPencil(title, "data-ht-title", false);
    attachFieldPencil(desc, "data-ht-desc", true);

    var delBtn = makeDeleteButton(function () {
      if (confirm("この項目を削除しますか？")) { row.remove(); markDirty(); }
    });
    delBtn.style.position = "absolute";
    delBtn.style.top = "4px";
    delBtn.style.right = "4px";
    var body = row.querySelector(".ht-body");
    if (body) { body.style.position = "relative"; body.appendChild(delBtn); }
  }

  function attachHistoryDragHandle(row, tl) {
    var handle = document.createElement("button");
    handle.className = "ht-drag-handle";
    handle.type = "button";
    handle.title = "ドラッグして並び替え";
    handle.textContent = "⠿";

    handle.addEventListener("mousedown", function () {
      row.setAttribute("draggable", "true");
    });

    row.addEventListener("dragstart", function (e) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", "ht-drag");
      row.classList.add("ht-dragging");
    });

    row.addEventListener("dragend", function () {
      row.setAttribute("draggable", "false");
      row.classList.remove("ht-dragging");
      Array.from(tl.querySelectorAll(".ht-drag-over-top, .ht-drag-over-bottom")).forEach(function (el) {
        el.classList.remove("ht-drag-over-top", "ht-drag-over-bottom");
      });
      markDirty();
    });

    row.addEventListener("dragover", function (e) {
      e.preventDefault();
      var dragging = tl.querySelector(".ht-dragging");
      if (!dragging || dragging === row) return;
      Array.from(tl.querySelectorAll(".ht-drag-over-top, .ht-drag-over-bottom")).forEach(function (el) {
        el.classList.remove("ht-drag-over-top", "ht-drag-over-bottom");
      });
      var rect = row.getBoundingClientRect();
      if (e.clientY < rect.top + rect.height / 2) {
        row.classList.add("ht-drag-over-top");
        tl.insertBefore(dragging, row);
      } else {
        row.classList.add("ht-drag-over-bottom");
        var next = row.nextSibling;
        tl.insertBefore(dragging, next);
      }
    });

    var body = row.querySelector(".ht-body");
    if (body) body.appendChild(handle);
  }

  function addHistoryAddButton(tl) {
    var wrapper = document.createElement("div");
    wrapper.className = "ht-add-wrapper";
    var addBtn = document.createElement("button");
    addBtn.className = "ck-add-item";
    addBtn.type = "button";
    addBtn.textContent = "＋ 追加";
    addBtn.addEventListener("click", function () {
      var row = document.createElement("div");
      row.className = "ht-item";

      var yearCol = document.createElement("div");
      yearCol.className = "ht-year-col";

      var year = document.createElement("div");
      year.className = "ht-year";
      year.textContent = "";
      year.setAttribute("data-ht-year", "");

      var logoWrap = document.createElement("div");
      logoWrap.className = "ht-logo-wrap";
      var logoImg = document.createElement("img");
      logoImg.className = "ht-logo";
      logoImg.src = "";
      logoImg.setAttribute("data-ht-logo", "");
      logoImg.style.display = "none";
      logoWrap.appendChild(logoImg);

      yearCol.appendChild(year);
      yearCol.appendChild(logoWrap);

      var dot = document.createElement("div");
      dot.className = "ht-dot";

      var body = document.createElement("div");
      body.className = "ht-body";
      body.style.position = "relative";

      var title = document.createElement("div");
      title.className = "ht-title";
      title.textContent = "";
      title.setAttribute("data-ht-title", "");

      var desc = document.createElement("div");
      desc.className = "ht-desc";
      desc.textContent = "";
      desc.setAttribute("data-ht-desc", "");

      body.appendChild(title);
      body.appendChild(desc);
      row.appendChild(yearCol);
      row.appendChild(dot);
      row.appendChild(body);
      tl.insertBefore(row, wrapper);
      attachHistoryItemControls(row);
      attachHistoryDragHandle(row, tl);
      markDirty();
    });
    wrapper.appendChild(addBtn);
    tl.appendChild(wrapper);
  }

  function collectHistoryItems(tl) {
    return Array.from(tl.querySelectorAll(".ht-item")).map(function (row) {
      var year = row.querySelector(".ht-year");
      var title = row.querySelector(".ht-title");
      var desc = row.querySelector(".ht-desc");
      var logoImg = row.querySelector(".ht-logo");
      return {
        year: getAttrOrText(year, "data-ht-year"),
        title: getAttrOrText(title, "data-ht-title"),
        desc: getAttrOrText(desc, "data-ht-desc"),
        logo: (logoImg && logoImg.getAttribute("data-ht-logo")) || ""
      };
    });
  }

  function getAttrOrText(el, attr) {
    if (!el) return "";
    var v = el.getAttribute(attr);
    if (v !== null) return v;
    return Array.from(el.childNodes)
      .filter(function (n) { return n.nodeType === Node.TEXT_NODE; })
      .map(function (n) { return n.textContent; })
      .join("").trim();
  }

  // ===== 貸し出し機器一覧 =====

  function enableEquipmentEditing(list) {
    Array.from(list.querySelectorAll(".eq-card")).forEach(attachEquipmentCardControls);
    addEquipmentAddButton(list);
  }

  function attachEquipmentCardControls(card) {
    var photoWrap = card.querySelector(".eq-photo-wrap");
    var img = card.querySelector(".eq-photo");
    var name = card.querySelector(".eq-name");
    var desc = card.querySelector(".eq-desc");
    var price = card.querySelector(".eq-price");
    var cName = card.querySelector(".eq-contact-name");
    var cTel = card.querySelector(".eq-contact-tel");
    var cEmail = card.querySelector(".eq-contact-email");

    // 写真
    var fileInput = makeFileInput(function (file) {
      readAndUpload(file, function (newPath) {
        img.src = newPath;
        img.setAttribute("data-photo-path", newPath);
        markDirty();
      });
    });
    var photoPencil = makePencilButton("写真を変更", function () { fileInput.click(); });
    photoPencil.classList.add("ck-pencil-image");
    photoWrap.appendChild(photoPencil);
    photoWrap.appendChild(fileInput);

    // テキストフィールド各種
    attachFieldPencil(name, "data-eq-name", false);
    attachFieldPencil(desc, "data-eq-desc", true);
    attachFieldPencil(price, "data-eq-price", false);
    attachInlineFieldPencil(cName, "data-eq-cname", "担当者名");
    attachInlineFieldPencil(cTel, "data-eq-ctel", "電話番号");
    attachInlineFieldPencil(cEmail, "data-eq-cemail", "メールアドレス");

    // 削除ボタン
    var delBtn = makeDeleteButton(function () {
      if (confirm("この機材を削除しますか？")) { card.remove(); markDirty(); }
    });
    card.appendChild(delBtn);
  }

  function attachFieldPencil(el, attr, multiline) {
    if (!el) return;
    el.style.position = "relative";
    var pencil = makePencilButton("編集", function () { startInlineEdit(el, pencil, attr, multiline); });
    el.appendChild(pencil);
  }

  function attachInlineFieldPencil(el, attr, placeholder) {
    if (!el) return;
    el.style.position = "relative";
    var pencil = document.createElement("button");
    pencil.className = "ck-pencil ck-pencil-caption";
    pencil.type = "button";
    pencil.title = placeholder + "を編集";
    pencil.textContent = "✏️";
    pencil.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      startInlineEdit(el, pencil, attr, false, placeholder);
    });
    el.appendChild(pencil);
  }

  function startInlineEdit(el, pencil, attr, multiline, placeholder) {
    if (el.querySelector(".ck-edit-box")) return;
    var current = el.getAttribute(attr) || el.textContent.replace("✏️", "").trim();
    var box = document.createElement(multiline ? "textarea" : "input");
    box.className = "ck-edit-box";
    if (!multiline) box.type = "text";
    if (placeholder) box.placeholder = placeholder;
    box.value = current;
    Array.from(el.childNodes).forEach(function (n) { if (n !== pencil) n.remove(); });
    el.insertBefore(box, pencil);
    box.focus();
    function commit() {
      var value = box.value;
      el.setAttribute(attr, value);
      box.remove();
      el.insertBefore(document.createTextNode(value), pencil);
      markDirty();
    }
    box.addEventListener("blur", commit);
    box.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !multiline) { e.preventDefault(); box.blur(); }
    });
  }

  function addEquipmentAddButton(list) {
    var wrapper = document.createElement("div");
    wrapper.className = "eq-add-wrapper";
    var addBtn = document.createElement("button");
    addBtn.className = "ck-add-item";
    addBtn.type = "button";
    addBtn.textContent = "＋ 機材を追加";
    addBtn.addEventListener("click", function () {
      var card = buildEquipmentCard({ photo: "", name: "", desc: "", price: "", contactName: "", contactTel: "", contactEmail: "" });
      list.insertBefore(card, wrapper);
      attachEquipmentCardControls(card);
      markDirty();
    });
    wrapper.appendChild(addBtn);
    list.appendChild(wrapper);
  }

  function buildEquipmentCard(item) {
    var card = document.createElement("div");
    card.className = "eq-card";

    var photoWrap = document.createElement("div");
    photoWrap.className = "eq-photo-wrap";
    var img = document.createElement("img");
    img.src = item.photo || "";
    img.setAttribute("data-photo-path", item.photo || "");
    img.className = "eq-photo";
    img.alt = item.name || "";
    photoWrap.appendChild(img);

    var body = document.createElement("div");
    body.className = "eq-body";

    var name = document.createElement("div");
    name.className = "eq-name";
    name.textContent = item.name || "";
    name.setAttribute("data-eq-name", item.name || "");

    var desc = document.createElement("div");
    desc.className = "eq-desc";
    desc.textContent = item.desc || "";
    desc.setAttribute("data-eq-desc", item.desc || "");

    var price = document.createElement("div");
    price.className = "eq-price";
    price.textContent = item.price || "";
    price.setAttribute("data-eq-price", item.price || "");

    var contact = document.createElement("div");
    contact.className = "eq-contact";

    var cLabel = document.createElement("span");
    cLabel.className = "eq-contact-label";
    cLabel.textContent = "担当：";

    var cName = document.createElement("span");
    cName.className = "eq-contact-name";
    cName.textContent = item.contactName || "";
    cName.setAttribute("data-eq-cname", item.contactName || "");

    var cTel = document.createElement("span");
    cTel.className = "eq-contact-tel";
    cTel.textContent = item.contactTel || "";
    cTel.setAttribute("data-eq-ctel", item.contactTel || "");

    var cEmail = document.createElement("span");
    cEmail.className = "eq-contact-email";
    cEmail.textContent = item.contactEmail || "";
    cEmail.setAttribute("data-eq-cemail", item.contactEmail || "");

    contact.appendChild(cLabel);
    contact.appendChild(cName);
    contact.appendChild(cTel);
    contact.appendChild(cEmail);

    body.appendChild(name);
    body.appendChild(desc);
    body.appendChild(price);
    body.appendChild(contact);

    card.appendChild(photoWrap);
    card.appendChild(body);
    return card;
  }

  function collectEquipmentItems(list) {
    return Array.from(list.querySelectorAll(".eq-card")).map(function (card) {
      var img = card.querySelector(".eq-photo");
      var name = card.querySelector(".eq-name");
      var desc = card.querySelector(".eq-desc");
      var price = card.querySelector(".eq-price");
      var cName = card.querySelector(".eq-contact-name");
      var cTel = card.querySelector(".eq-contact-tel");
      var cEmail = card.querySelector(".eq-contact-email");
      function getAttr(el, attr) {
        // data-* 属性を最優先。未設定の場合はテキストノードだけを結合（ボタンなど要素ノードを除外）
        if (!el) return "";
        var v = el.getAttribute(attr);
        if (v !== null) return v;
        return Array.from(el.childNodes)
          .filter(function (n) { return n.nodeType === Node.TEXT_NODE; })
          .map(function (n) { return n.textContent; })
          .join("").trim();
      }
      return {
        photo: (img && img.getAttribute("data-photo-path")) || "",
        name: getAttr(name, "data-eq-name"),
        desc: getAttr(desc, "data-eq-desc"),
        price: getAttr(price, "data-eq-price"),
        contactName: getAttr(cName, "data-eq-cname"),
        contactTel: getAttr(cTel, "data-eq-ctel"),
        contactEmail: getAttr(cEmail, "data-eq-cemail")
      };
    });
  }

  // ===== 写真館ギャラリー管理 =====

  var L_LANDSCAPE = 127 / 89;

  function enableGalleryEditing(grid) {
    Array.from(grid.querySelectorAll(".gallery-item")).forEach(function (card) {
      attachGalleryItemControls(card, grid);
    });
    addGalleryAddButton(grid);
  }

  function buildGalleryCard(item) {
    var card = document.createElement("div");
    card.className = "gallery-item";
    var frame = document.createElement("div");
    frame.className = "gallery-item-frame";
    var img = document.createElement("img");
    img.src = item.photo || "";
    img.setAttribute("data-photo-path", item.photo || "");
    img.alt = item.caption || "";
    frame.appendChild(img);
    var cap = document.createElement("div");
    cap.className = "gallery-item-caption";
    cap.textContent = item.caption || "";
    cap.setAttribute("data-gallery-caption", item.caption || "");
    card.appendChild(frame);
    card.appendChild(cap);
    return card;
  }

  function attachGalleryItemControls(card, grid) {
    var frame = card.querySelector(".gallery-item-frame");
    var img = card.querySelector("img");
    var cap = card.querySelector(".gallery-item-caption");

    if (frame && !frame.dataset.galleryBound) {
      frame.dataset.galleryBound = "1";
      frame.addEventListener("click", function () {
        fetch(img.src)
          .then(function (r) { return r.blob(); })
          .then(function (blob) {
            var filename = img.src.split("/").pop() || "photo.jpg";
            var file = new File([blob], filename, { type: blob.type || "image/jpeg" });
            showCropModal(file, L_LANDSCAPE, function (cropped) {
              readAndUpload(cropped, function (newPath) {
                img.src = newPath;
                img.setAttribute("data-photo-path", newPath);
                markDirty();
              });
            });
          });
      });
    }

    if (cap && !cap.querySelector(".ck-pencil")) {
      attachFieldPencil(cap, "data-gallery-caption", false);
    }

    if (!card.querySelector(".gallery-item-admin")) {
      var adminRow = document.createElement("div");
      adminRow.className = "gallery-item-admin";

      var leftBtn = document.createElement("button");
      leftBtn.type = "button";
      leftBtn.textContent = "◀";
      leftBtn.title = "左へ移動";
      leftBtn.addEventListener("click", function () {
        var prev = card.previousElementSibling;
        if (prev && prev.classList.contains("gallery-item")) {
          grid.insertBefore(card, prev);
          refreshGalleryAdminButtons(grid);
          markDirty();
        }
      });

      var rightBtn = document.createElement("button");
      rightBtn.type = "button";
      rightBtn.textContent = "▶";
      rightBtn.title = "右へ移動";
      rightBtn.addEventListener("click", function () {
        var next = card.nextElementSibling;
        if (next && next.classList.contains("gallery-item")) {
          grid.insertBefore(next, card);
          refreshGalleryAdminButtons(grid);
          markDirty();
        }
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "✕ 削除";
      delBtn.className = "gallery-del-btn";
      delBtn.addEventListener("click", function () {
        if (confirm("この写真を削除しますか？")) {
          card.remove();
          refreshGalleryAdminButtons(grid);
          markDirty();
        }
      });

      adminRow.appendChild(leftBtn);
      adminRow.appendChild(rightBtn);
      adminRow.appendChild(delBtn);
      card.appendChild(adminRow);
    }
  }

  function refreshGalleryAdminButtons(grid) {
    var cards = Array.from(grid.querySelectorAll(".gallery-item"));
    cards.forEach(function (card, idx) {
      var btns = card.querySelectorAll(".gallery-item-admin button");
      if (btns.length >= 2) {
        btns[0].disabled = idx === 0;
        btns[1].disabled = idx === cards.length - 1;
      }
    });
  }

  function addGalleryAddButton(grid) {
    var wrapper = document.createElement("div");
    wrapper.className = "gallery-add-wrapper";
    wrapper.style.cssText = "grid-column:1/-1;display:flex;justify-content:center;padding:8px 0;";
    var addBtn = document.createElement("button");
    addBtn.className = "ck-add-item";
    addBtn.type = "button";
    addBtn.textContent = "＋ 写真を追加";
    addBtn.addEventListener("click", function () {
      var fileInput = makeFileInput(function (file) {
        readAndUpload(file, function (newPath) {
          var card = buildGalleryCard({ photo: newPath, caption: "" });
          grid.insertBefore(card, wrapper);
          attachGalleryItemControls(card, grid);
          refreshGalleryAdminButtons(grid);
          var empty = grid.querySelector(".gallery-empty");
          if (empty) empty.remove();
          markDirty();
        });
      }, L_LANDSCAPE);
      fileInput.click();
    });
    wrapper.appendChild(addBtn);
    grid.appendChild(wrapper);
  }

  function collectGalleryItems(grid) {
    return Array.from(grid.querySelectorAll(".gallery-item")).map(function (card) {
      var img = card.querySelector("img");
      var cap = card.querySelector(".gallery-item-caption");
      var captionVal = "";
      if (cap) {
        captionVal = cap.getAttribute("data-gallery-caption");
        if (captionVal === null) {
          captionVal = Array.from(cap.childNodes)
            .filter(function (n) { return n.nodeType === Node.TEXT_NODE; })
            .map(function (n) { return n.textContent; })
            .join("").trim();
        }
      }
      return {
        photo: (img && img.getAttribute("data-photo-path")) || "",
        caption: captionVal || ""
      };
    });
  }


  // ===== ニュース管理 =====

  var MAX_NEWS = 3;

  function enableNewsEditing(newsList) {
    renderNewsAdmin(newsList);
  }

  function renderNewsAdmin(newsList) {
    // 既存の管理パネルを削除
    var existing = newsList.parentNode.querySelector(".news-admin-panel");
    if (existing) existing.remove();

    var panel = document.createElement("div");
    panel.className = "news-admin-panel";
    panel.style.cssText = "background:#f0f4ff;border:1px solid #c0cadf;border-radius:6px;padding:12px 16px;margin-bottom:12px;";

    var label = document.createElement("div");
    label.style.cssText = "font-size:12px;font-weight:bold;color:#2e3f73;margin-bottom:10px;";
    label.textContent = "ニュース管理（最大" + MAX_NEWS + "件）";
    panel.appendChild(label);

    // 現在のニュース一覧
    var items = Array.from(newsList.querySelectorAll(".news-item"));
    items.forEach(function (item, idx) {
      var row = document.createElement("div");
      row.style.cssText = "display:flex;gap:8px;align-items:center;margin-bottom:8px;";

      var dateInput = document.createElement("input");
      dateInput.type = "date";
      dateInput.value = item.querySelector(".news-date").textContent;
      dateInput.style.cssText = "border:1px solid #b6c0e0;border-radius:3px;padding:4px 6px;font-size:12px;width:130px;flex-shrink:0;";

      var titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.value = item.querySelector(".news-title").textContent;
      titleInput.style.cssText = "border:1px solid #b6c0e0;border-radius:3px;padding:4px 8px;font-size:12px;flex:1;";

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "✕";
      delBtn.style.cssText = "background:#d33;color:#fff;border:none;border-radius:3px;padding:4px 8px;cursor:pointer;font-size:12px;flex-shrink:0;";
      delBtn.addEventListener("click", function () {
        item.remove();
        renderNewsAdmin(newsList);
        markDirty();
      });

      dateInput.addEventListener("input", function () {
        item.querySelector(".news-date").textContent = dateInput.value;
        markDirty();
      });
      titleInput.addEventListener("input", function () {
        item.querySelector(".news-title").textContent = titleInput.value;
        markDirty();
      });

      row.appendChild(dateInput);
      row.appendChild(titleInput);
      row.appendChild(delBtn);
      panel.appendChild(row);
    });

    // 追加ボタン
    if (items.length < MAX_NEWS) {
      var addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.textContent = "＋ ニュースを追加";
      addBtn.style.cssText = "background:#6c84c4;color:#fff;border:none;border-radius:3px;padding:5px 12px;font-size:12px;cursor:pointer;margin-top:4px;";
      addBtn.addEventListener("click", function () {
        var li = document.createElement("li");
        li.className = "news-item";
        var today = new Date().toISOString().slice(0, 10);
        li.innerHTML = '<span class="news-date">' + today + '</span><span class="news-title">ニュースタイトル</span>';
        newsList.appendChild(li);
        renderNewsAdmin(newsList);
        markDirty();
      });
      panel.appendChild(addBtn);
    }

    newsList.parentNode.insertBefore(panel, newsList);
  }

  function collectNewsItems(newsList) {
    return Array.from(newsList.querySelectorAll(".news-item")).map(function (item) {
      return {
        date: item.querySelector(".news-date").textContent.trim(),
        title: item.querySelector(".news-title").textContent.trim()
      };
    });
  }

  // ===== 共通ユーティリティ =====

  function makeFileInput(onFile, aspectRatio) {
    var fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.style.display = "none";
    fileInput.addEventListener("change", function () {
      var file = fileInput.files[0];
      fileInput.value = "";
      if (!file) return;
      showCropModal(file, aspectRatio || null, function (result) {
        onFile(result);
      });
    });
    return fileInput;
  }

  function getSlideshowAspect() {
    var el = document.getElementById("hero-slideshow");
    return el ? el.clientWidth / el.clientHeight : null;
  }

  // ===== 切り取りモーダル =====

  function showCropModal(file, aspectRatio, onDone) {
    var objectUrl = URL.createObjectURL(file);

    var modal = document.createElement("div");
    modal.className = "ck-crop-modal";

    var inner = document.createElement("div");
    inner.className = "ck-crop-inner";

    var title = document.createElement("div");
    title.className = "ck-crop-title";
    title.textContent = "写真の切り取り（範囲をドラッグで調整）";

    var container = document.createElement("div");
    container.className = "ck-crop-container";

    var img = document.createElement("img");
    img.className = "ck-crop-img";
    img.src = objectUrl;

    var cropBoxEl = document.createElement("div");
    cropBoxEl.className = "ck-crop-box";

    ["nw","n","ne","e","se","s","sw","w"].forEach(function (dir) {
      var h = document.createElement("div");
      h.className = "ck-crop-handle ck-crop-" + dir;
      h.dataset.handle = dir;
      cropBoxEl.appendChild(h);
    });

    container.appendChild(img);
    container.appendChild(cropBoxEl);

    var actions = document.createElement("div");
    actions.className = "ck-crop-actions";

    var cancelBtn = document.createElement("button");
    cancelBtn.className = "ck-crop-cancel";
    cancelBtn.type = "button";
    cancelBtn.textContent = "キャンセル";

    var skipBtn = document.createElement("button");
    skipBtn.className = "ck-crop-skip";
    skipBtn.type = "button";
    skipBtn.textContent = "そのまま使う";

    var confirmBtn = document.createElement("button");
    confirmBtn.className = "ck-crop-confirm";
    confirmBtn.type = "button";
    confirmBtn.textContent = "この範囲で切り取る";

    actions.appendChild(cancelBtn);
    actions.appendChild(skipBtn);
    actions.appendChild(confirmBtn);

    inner.appendChild(title);
    inner.appendChild(container);
    inner.appendChild(actions);
    modal.appendChild(inner);
    document.body.appendChild(modal);

    var crop = { x: 0, y: 0, w: 0, h: 0 };
    var displayW = 0, displayH = 0;
    var MIN_SIZE = 40;

    img.onload = function () {
      var maxW = Math.min(window.innerWidth * 0.88, 760);
      var maxH = Math.min(window.innerHeight * 0.68, 520);
      var imgAspect = img.naturalWidth / img.naturalHeight;

      if (img.naturalWidth <= maxW && img.naturalHeight <= maxH) {
        displayW = img.naturalWidth;
        displayH = img.naturalHeight;
      } else if (imgAspect > maxW / maxH) {
        displayW = maxW;
        displayH = maxW / imgAspect;
      } else {
        displayH = maxH;
        displayW = maxH * imgAspect;
      }

      img.style.width = displayW + "px";
      img.style.height = displayH + "px";
      container.style.width = displayW + "px";
      container.style.height = displayH + "px";

      // アスペクト比が指定されている場合は自動でフィットさせる
      if (aspectRatio) {
        var cw = displayW;
        var ch = displayW / aspectRatio;
        if (ch > displayH) {
          ch = displayH;
          cw = displayH * aspectRatio;
        }
        crop = { x: (displayW - cw) / 2, y: (displayH - ch) / 2, w: cw, h: ch };
      } else {
        crop = { x: 0, y: 0, w: displayW, h: displayH };
      }
      updateBox();
    };

    function updateBox() {
      cropBoxEl.style.left = crop.x + "px";
      cropBoxEl.style.top = crop.y + "px";
      cropBoxEl.style.width = crop.w + "px";
      cropBoxEl.style.height = crop.h + "px";
    }

    var state = null; // { type:"move"|"resize", dir, startX, startY, startCrop }

    function getPoint(e) {
      if (e.touches) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      return { x: e.clientX, y: e.clientY };
    }

    function onStart(e) {
      var dir = e.target.dataset && e.target.dataset.handle;
      var pt = getPoint(e);
      e.preventDefault();
      state = {
        type: dir ? "resize" : "move",
        dir: dir || "",
        startX: pt.x,
        startY: pt.y,
        startCrop: { x: crop.x, y: crop.y, w: crop.w, h: crop.h }
      };
    }

    function onMove(e) {
      if (!state) return;
      e.preventDefault();
      var pt = getPoint(e);
      var dx = pt.x - state.startX;
      var dy = pt.y - state.startY;
      var sc = state.startCrop;
      var nx = sc.x, ny = sc.y, nw = sc.w, nh = sc.h;

      if (state.type === "move") {
        nx = Math.max(0, Math.min(displayW - nw, sc.x + dx));
        ny = Math.max(0, Math.min(displayH - nh, sc.y + dy));
      } else {
        var d = state.dir;
        // 幅・高さを先に計算
        if (d.indexOf("e") >= 0) nw = Math.max(MIN_SIZE, Math.min(displayW - nx, sc.w + dx));
        if (d.indexOf("s") >= 0) nh = Math.max(MIN_SIZE, Math.min(displayH - ny, sc.h + dy));
        if (d.indexOf("w") >= 0) {
          var r = sc.x + sc.w;
          nx = Math.max(0, Math.min(r - MIN_SIZE, sc.x + dx));
          nw = r - nx;
        }
        if (d.indexOf("n") >= 0) {
          var b = sc.y + sc.h;
          ny = Math.max(0, Math.min(b - MIN_SIZE, sc.y + dy));
          nh = b - ny;
        }

        // アスペクト比ロック：幅を基準に高さを合わせる
        if (aspectRatio) {
          if (d === "n" || d === "s") {
            // 上下ドラッグ → 高さ基準で幅を計算
            nw = nh * aspectRatio;
            if (nw > displayW) { nw = displayW; nh = nw / aspectRatio; }
            nx = sc.x + (sc.w - nw) / 2;
            if (nx < 0) { nx = 0; nw = Math.min(displayW, nh * aspectRatio); }
          } else {
            // 横・斜めドラッグ → 幅基準で高さを計算
            nh = nw / aspectRatio;
            if (nh > displayH) { nh = displayH; nw = nh * aspectRatio; }
            if (d.indexOf("n") < 0) {
              // 下方向：ny固定
            } else {
              ny = sc.y + sc.h - nh;
              if (ny < 0) { ny = 0; nh = Math.min(displayH, nw / aspectRatio); }
            }
          }
          // 右端・下端からはみ出し防止
          if (nx + nw > displayW) { nw = displayW - nx; nh = nw / aspectRatio; }
          if (ny + nh > displayH) { nh = displayH - ny; nw = nh * aspectRatio; }
          nx = Math.max(0, nx);
          ny = Math.max(0, ny);
        }
      }

      crop = { x: nx, y: ny, w: nw, h: nh };
      updateBox();
    }

    function onEnd() { state = null; }

    cropBoxEl.addEventListener("pointerdown", onStart);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onEnd);

    function cleanup() {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onEnd);
      URL.revokeObjectURL(objectUrl);
      modal.remove();
    }

    cancelBtn.addEventListener("click", function () {
      cleanup();
      // onDone は呼ばない（キャンセル）
    });

    skipBtn.addEventListener("click", function () {
      cleanup();
      onDone(file);
    });

    confirmBtn.addEventListener("click", function () {
      var scaleX = img.naturalWidth / displayW;
      var scaleY = img.naturalHeight / displayH;
      var cx = Math.round(crop.x * scaleX);
      var cy = Math.round(crop.y * scaleY);
      var cw = Math.round(crop.w * scaleX);
      var ch = Math.round(crop.h * scaleY);
      cw = Math.min(cw, img.naturalWidth - cx);
      ch = Math.min(ch, img.naturalHeight - cy);

      var canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      canvas.getContext("2d").drawImage(img, cx, cy, cw, ch, 0, 0, cw, ch);

      canvas.toBlob(function (blob) {
        cleanup();
        var ext = file.name.match(/\.([^.]+)$/) ? ".jpg" : ".jpg";
        onDone(new File([blob], file.name.replace(/\.[^.]+$/, "") + ext, { type: "image/jpeg" }));
      }, "image/jpeg", 0.92);
    });
  }

  function makePencilButton(title, onClick) {
    var pencil = document.createElement("button");
    pencil.className = "ck-pencil";
    pencil.type = "button";
    pencil.title = title;
    pencil.textContent = "✏️";
    pencil.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    });
    return pencil;
  }

  function makeDeleteButton(onClick) {
    var btn = document.createElement("button");
    btn.className = "ck-delete-item";
    btn.type = "button";
    btn.title = "削除";
    btn.textContent = "✕";
    btn.addEventListener("click", function (e) { e.preventDefault(); onClick(); });
    return btn;
  }

  function readAndUpload(file, onDone) {
    var reader = new FileReader();
    reader.onload = function () { uploadImage(file.name, reader.result, onDone); };
    reader.readAsDataURL(file);
  }

  function uploadImage(filename, dataUrl, onDone) {
    var base64 = dataUrl.split(",")[1];
    var statusBar = document.getElementById("ck-save-status");
    if (statusBar) statusBar.textContent = "画像をアップロード中...";
    fetch("/.netlify/functions/upload-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw, filename: filename, dataBase64: base64 })
    })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
      .then(function (result) {
        if (!result.ok) {
          if (statusBar) statusBar.textContent = "アップロード失敗: " + (result.data.error || "");
          return;
        }
        if (statusBar) statusBar.textContent = "画像を反映しました（保存ボタンも押してください）";
        onDone(result.data.path);
      })
      .catch(function (err) {
        if (statusBar) statusBar.textContent = "エラー: " + err;
      });
  }

  function markDirty() {
    var saveBtn = document.getElementById("ck-save-btn");
    if (saveBtn) saveBtn.classList.add("ck-dirty");
  }

  // ===== 保存バー =====

  function addSaveBar() {
    if (document.getElementById("ck-save-bar")) return;
    var bar = document.createElement("div");
    bar.id = "ck-save-bar";

    var status = document.createElement("span");
    status.id = "ck-save-status";
    status.textContent = "編集モード：鉛筆マークをクリックして編集できます";

    var saveBtn = document.createElement("button");
    saveBtn.id = "ck-save-btn";
    saveBtn.textContent = "保存する";
    saveBtn.addEventListener("click", saveAll);

    var logoutBtn = document.createElement("button");
    logoutBtn.id = "ck-logout-btn";
    logoutBtn.textContent = "編集モード終了";
    logoutBtn.addEventListener("click", function () {
      sessionStorage.removeItem("ck_admin_pw");
      location.reload();
    });

    bar.appendChild(status);
    bar.appendChild(saveBtn);
    bar.appendChild(logoutBtn);
    document.body.appendChild(bar);
  }

  // ===== 保存 =====

  function setValue(obj, path, value) {
    var parts = path.split(".");
    var last = parts.pop();
    var target = parts.reduce(function (o, k) { return o[k] = o[k] || {}; }, obj);
    target[last] = value;
  }

  function saveAll() {
    var statusBar = document.getElementById("ck-save-status");
    statusBar.textContent = "保存中...";

    fetch("content.json", { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (contentData) {
        // data-ck テキスト要素
        document.querySelectorAll("[data-ck]").forEach(function (el) {
          var key = el.getAttribute("data-ck");
          var savedValue = el.getAttribute("data-ck-text");
          if (savedValue === null) return;
          setValue(contentData, key, savedValue);
        });

        // スライドショー
        var slideshow = document.getElementById("hero-slideshow");
        if (slideshow) {
          contentData.slideshow = Array.from(slideshow.querySelectorAll(".slide")).map(function (img) {
            return img.getAttribute("data-slide-path") || img.getAttribute("src");
          });
        }

        // 設置事例ギャラリー
        var gachaGrid = document.getElementById("products-gacha-grid");
        var vendGrid = document.getElementById("products-vend-grid");
        if (gachaGrid || vendGrid) {
          contentData.products = contentData.products || {};
          if (gachaGrid) contentData.products.gacha = collectProductsItems(gachaGrid);
          if (vendGrid) contentData.products.vend = collectProductsItems(vendGrid);
        }

        // 会社の歴史
        var htTimeline = document.getElementById("history-timeline");
        if (htTimeline) {
          contentData.history = contentData.history || {};
          contentData.history.items = collectHistoryItems(htTimeline);
        }

        // 貸し出し機器一覧
        var eqList = document.getElementById("equipment-list");
        if (eqList) {
          contentData.equipment = contentData.equipment || {};
          contentData.equipment.items = collectEquipmentItems(eqList);
        }

        // ニュース
        var newsList = document.getElementById("news-list");
        if (newsList) {
          contentData.news = collectNewsItems(newsList);
        }

        // 写真館ギャラリー
        var galleryGrid = document.getElementById("gallery-grid");
        if (galleryGrid) {
          contentData.gallery = collectGalleryItems(galleryGrid);
        }

        return fetch("/.netlify/functions/save-content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: pw, content: contentData })
        });
      })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
      .then(function (result) {
        if (result.ok) {
          statusBar.textContent = "保存しました。サイトへの反映まで少し時間がかかります。";
          document.getElementById("ck-save-btn").classList.remove("ck-dirty");
        } else {
          statusBar.textContent = "エラー: " + (result.data.error || "保存に失敗しました");
        }
      })
      .catch(function (err) {
        statusBar.textContent = "エラー: " + err;
      });
  }
})();
