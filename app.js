(function () {
  "use strict";

  /* 1. Lightbox für vergrößerte, scrollbare Screenshots */
  var dialog = document.getElementById("preview-lightbox");
  var dialogImg = dialog ? dialog.querySelector("[data-lightbox-img]") : null;
  var dialogCaption = dialog ? dialog.querySelector("[data-lightbox-caption-el]") : null;
  var dialogMedia = dialog ? dialog.querySelector(".lightbox__media") : null;
  var closeBtn = dialog ? dialog.querySelector("[data-lightbox-close]") : null;

  if (dialog && dialogImg && dialogCaption) {
    document.querySelectorAll("[data-lightbox-src]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var src = trigger.getAttribute("data-lightbox-src");
        var caption = trigger.getAttribute("data-lightbox-caption") || "";
        dialogImg.src = src;
        dialogImg.alt = caption;
        dialogCaption.textContent = caption;
        dialog.showModal();
        if (dialogMedia) {
          dialogMedia.scrollTop = 0;
        }
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        dialog.close();
      });
    }

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  }

  /* 2. Kopieren-Buttons für Admin-Zugang */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      if (!text || !navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function () {
        var original = btn.textContent;
        btn.textContent = "Kopiert ✓";
        window.setTimeout(function () {
          btn.textContent = original;
        }, 1800);
      });
    });
  });
})();
