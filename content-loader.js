(function () {
  function getValue(obj, path) {
    return path.split(".").reduce(function (o, key) {
      return o && o[key] !== undefined ? o[key] : undefined;
    }, obj);
  }

  fetch("content.json", { cache: "no-store" })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      document.querySelectorAll("[data-ck]").forEach(function (el) {
        var value = getValue(data, el.getAttribute("data-ck"));
        if (value === undefined) return;
        var attr = el.getAttribute("data-ck-attr");
        if (attr) {
          el.setAttribute(attr, value);
        } else if (el.tagName === "P" && value.indexOf("\n") !== -1) {
          el.innerHTML = value.split("\n").map(function(line) {
            return line.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
          }).join("<br>");
        } else {
          el.textContent = value;
        }
      });

      // スライドショー
      var slideshow = document.getElementById("hero-slideshow");
      if (slideshow && Array.isArray(data.slideshow) && data.slideshow.length > 0) {
        var existing = slideshow.querySelectorAll(".slide");
        existing.forEach(function (img) { img.remove(); });
        data.slideshow.forEach(function (src, i) {
          var img = document.createElement("img");
          img.src = src;
          img.alt = "ヤマトコスモス 写真" + (i + 1);
          img.className = "slide" + (i === 0 ? " is-active" : "");
          slideshow.insertBefore(img, slideshow.firstChild);
        });
      }

      // ニュース
      var newsList = document.getElementById("news-list");
      if (newsList && Array.isArray(data.news) && data.news.length > 0) {
        newsList.innerHTML = "";
        data.news.forEach(function (item) {
          var li = document.createElement("li");
          li.className = "news-item";
          var date = document.createElement("span");
          date.className = "news-date";
          date.textContent = item.date;
          var title = document.createElement("span");
          title.className = "news-title";
          title.textContent = item.title;
          li.appendChild(date);
          li.appendChild(title);
          newsList.appendChild(li);
        });
      }

      // 写真館ギャラリー（キャンバス方式）
      var galleryCanvas = document.getElementById("gallery-canvas");
      if (galleryCanvas) {
        galleryCanvas.innerHTML = "";
        var galleryItems = Array.isArray(data.gallery) ? data.gallery : [];
        if (galleryItems.length === 0) {
          var hint = document.createElement("div");
          hint.className = "gallery-canvas-hint";
          hint.id = "gallery-hint";
          hint.textContent = "写真を準備中です。";
          galleryCanvas.appendChild(hint);
        } else {
          var maxBottom = 0;
          galleryItems.forEach(function (item) {
            var stamp = document.createElement("div");
            stamp.className = "gallery-stamp" + (item.locked ? " gallery-stamp-locked" : "");
            stamp.style.left = (item.x || 0) + "px";
            stamp.style.top  = (item.y || 0) + "px";
            stamp.style.width = (item.w || 240) + "px";
            var img = document.createElement("img");
            img.src = item.photo || "";
            img.setAttribute("data-photo-path", item.photo || "");
            img.alt = "";
            stamp.appendChild(img);
            galleryCanvas.appendChild(stamp);
            maxBottom = Math.max(maxBottom, (item.y || 0) + 300);
          });
          if (maxBottom > 560) galleryCanvas.style.minHeight = (maxBottom + 60) + "px";
        }
      }

      // 設置事例ギャラリー
      function renderProductsGrid(gridId, items) {
        var grid = document.getElementById(gridId);
        if (!grid) return;
        grid.innerHTML = "";
        (items || []).forEach(function (item) {
          var fig = document.createElement("figure");
          fig.className = "products-item";
          var img = document.createElement("img");
          img.src = item.photo || "";
          img.setAttribute("data-photo-path", item.photo || "");
          img.alt = item.name || "";
          img.className = "products-photo";
          var cap = document.createElement("figcaption");
          cap.textContent = item.name || "";
          fig.appendChild(img);
          fig.appendChild(cap);
          grid.appendChild(fig);
        });
      }
      if (data.products) {
        renderProductsGrid("products-gacha-grid", data.products.gacha);
        renderProductsGrid("products-vend-grid", data.products.vend);
      }

      // 会社の歴史タイムライン
      function renderHistoryTimeline(items) {
        var tl = document.getElementById("history-timeline");
        if (!tl) return;
        tl.innerHTML = "";
        (items || []).forEach(function (item) {
          var row = document.createElement("div");
          row.className = "ht-item";

          var yearCol = document.createElement("div");
          yearCol.className = "ht-year-col";

          var year = document.createElement("div");
          year.className = "ht-year";
          year.textContent = item.year || "";
          year.setAttribute("data-ht-year", item.year || "");

          var logoWrap = document.createElement("div");
          logoWrap.className = "ht-logo-wrap";
          var logoImg = document.createElement("img");
          logoImg.className = "ht-logo";
          logoImg.src = item.logo || "";
          logoImg.setAttribute("data-ht-logo", item.logo || "");
          logoImg.alt = "ロゴ";
          if (!item.logo) logoImg.style.display = "none";
          logoWrap.appendChild(logoImg);

          yearCol.appendChild(year);
          yearCol.appendChild(logoWrap);

          var dot = document.createElement("div");
          dot.className = "ht-dot";

          var body = document.createElement("div");
          body.className = "ht-body";

          var title = document.createElement("div");
          title.className = "ht-title";
          title.textContent = item.title || "";
          title.setAttribute("data-ht-title", item.title || "");

          var desc = document.createElement("div");
          desc.className = "ht-desc";
          desc.textContent = item.desc || "";
          desc.setAttribute("data-ht-desc", item.desc || "");

          body.appendChild(title);
          body.appendChild(desc);
          row.appendChild(yearCol);
          row.appendChild(dot);
          row.appendChild(body);
          tl.appendChild(row);
        });
      }
      if (data.history) {
        renderHistoryTimeline(data.history.items);
      }

      // 貸し出し機器一覧
      function renderEquipmentList(items) {
        var list = document.getElementById("equipment-list");
        if (!list) return;
        list.innerHTML = "";
        (items || []).forEach(function (item) {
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
          list.appendChild(card);
        });
      }
      if (data.equipment) {
        renderEquipmentList(data.equipment.items);
      }

      // 会社の歴史タイムライン スクロールアニメーション
      (function () {
        var tl = document.getElementById("history-timeline");
        if (!tl || !("IntersectionObserver" in window)) return;
        // 編集モード中はスキップ
        if (document.body.classList.contains("ck-edit-mode")) return;

        // 縦ラインを伸ばす
        var lineObs = new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) {
            tl.classList.add("ht-line-on");
            lineObs.disconnect();
          }
        }, { threshold: 0.05 });
        lineObs.observe(tl);

        // 各アイテムをフェードイン
        var items = tl.querySelectorAll(".ht-item");
        var itemObs = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("ht-visible");
              itemObs.unobserve(entry.target);
            }
          });
        }, { threshold: 0.2 });

        items.forEach(function (item) {
          item.classList.add("ht-anim");
          itemObs.observe(item);
        });
      })();

      document.dispatchEvent(new CustomEvent("content-loaded"));
    })
    .catch(function (err) {
      console.error("content.json の読み込みに失敗しました", err);
    });
})();
