document.addEventListener("DOMContentLoaded", async () => {
  const i18n = window.ArtbrokerLanguage;
  await i18n?.ready;
  const t = (text) => i18n?.text(text) ?? text;
  const panels = Array.from(document.querySelectorAll(".artist-panel"));

  const preview = document.createElement("dialog");
  preview.className = "collection-photo-preview";
  preview.setAttribute("aria-label", t("Vergrote foto"));

  const previewImage = document.createElement("img");
  const closePreview = document.createElement("button");
  closePreview.type = "button";
  closePreview.className = "collection-photo-close";
  closePreview.setAttribute("aria-label", t("Vergrote foto sluiten"));
  closePreview.textContent = "×";
  closePreview.autofocus = true;
  const setPreviewRatio = (image) => {
    const ratio = image.naturalWidth && image.naturalHeight
      ? image.naturalWidth / image.naturalHeight
      : 1;
    previewImage.style.setProperty("--collection-photo-ratio", ratio);
  };
  previewImage.addEventListener("load", () => setPreviewRatio(previewImage));
  preview.append(previewImage, closePreview);
  document.body.append(preview);

  let previewTrigger;
  const openPreview = (trigger, image) => {
    if (preview.open) return;

    previewTrigger = trigger;
    setPreviewRatio(image);
    previewImage.alt = image.alt;
    previewImage.src = image.currentSrc || image.src;
    preview.showModal();
    document.documentElement.classList.add("collection-preview-open");
  };

  closePreview.addEventListener("click", () => preview.close());
  preview.addEventListener("click", (event) => {
    if (event.target === preview) preview.close();
  });
  preview.addEventListener("close", () => {
    if (preview.open) return;
    document.documentElement.classList.remove("collection-preview-open");
    previewImage.removeAttribute("src");
    previewImage.alt = "";
    previewTrigger?.focus({ preventScroll: true });
    previewTrigger = undefined;
  });

  const setToggleClosingState = (panel) => {
    const summary = panel.querySelector('summary');
    if (!summary) {
      return;
    }

    summary.addEventListener('click', () => {
      if (panel.open) {
        panel.classList.add('is-closing');
        window.setTimeout(() => {
          panel.classList.remove('is-closing');
        }, 430);
      }
    });
  };

  panels.forEach(setToggleClosingState);


  const animatePanel = (panel, shouldOpen, instant = false) => {
    const content = panel.querySelector(".artist-panel-content");
    if (!content) {
      panel.open = shouldOpen;
      return;
    }

    if (instant) {
      panel.open = shouldOpen;
      content.style.height = "";
      content.style.opacity = "";
      content.style.transition = "";
      return;
    }

    panel.classList.add("is-animating");
    content.style.overflow = "hidden";
    content.style.transition = "height 360ms ease, opacity 260ms ease";

    if (shouldOpen) {
      panel.open = true;
      content.style.height = "0px";
      content.style.opacity = "0";

      requestAnimationFrame(() => {
        content.style.height = `${content.scrollHeight}px`;
        content.style.opacity = "1";
      });

      window.setTimeout(() => {
        content.style.height = "auto";
        content.style.overflow = "";
        panel.classList.remove("is-animating");
      }, 380);
    } else {
      content.style.height = `${content.scrollHeight}px`;
      content.style.opacity = "1";

      requestAnimationFrame(() => {
        content.style.height = "0px";
        content.style.opacity = "0";
      });

      window.setTimeout(() => {
        panel.open = false;
        content.style.height = "";
        content.style.opacity = "";
        content.style.overflow = "";
        panel.classList.remove("is-animating");
      }, 380);
    }
  };

  panels.forEach((panel) => {
    const summary = panel.querySelector("summary");
    if (!summary) return;

    summary.addEventListener("click", (event) => {
      event.preventDefault();
      animatePanel(panel, !panel.open);
    });
  });

  const openPanelFromHash = () => {
    const hash = window.location.hash;
    if (!hash) return;

    const panel = document.querySelector(hash);
    if (!panel || panel.tagName.toLowerCase() !== "details") return;

    animatePanel(panel, true, true);

    window.setTimeout(() => {
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  };

  const loadCaptionOverrides = async () => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch("/data/collectie-bijschriften.json", {
        cache: "no-cache",
        signal: controller.signal,
      });
      return response.ok ? await response.json() : {};
    } catch {
      return {};
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const captionOverrides = loadCaptionOverrides();

  const makeTitle = (image, fallbackArtist, custom) => {
    if (typeof custom === "string" && custom.trim()) return custom.trim();
    if (image.title && image.title.length > 1) return image.title;
    return image.name || fallbackArtist || t("Kunstwerk");
  };

  const showGalleryMessage = (grid, message, isError = false) => {
    const status = document.createElement("p");
    status.className = isError ? "collection-loading collection-error" : "collection-loading";
    status.textContent = t(message);
    grid.replaceChildren(status);
  };

  const renderGallery = (grid, images, overrides) => {
    const artistName = grid.dataset.artistName || "Kunstwerk";
    grid.innerHTML = "";

    if (!images.length) {
      showGalleryMessage(grid, "Er zijn nog geen afbeeldingen gevonden voor deze collectie.");
      return;
    }

    const fragment = document.createDocumentFragment();

    images.forEach((image) => {
      const custom = overrides && Object.prototype.hasOwnProperty.call(overrides, image.name)
        ? overrides[image.name]
        : null;
      const rawTitle = makeTitle(image, artistName, custom);
      const title = typeof custom === "string" && custom.trim()
        ? i18n?.caption(rawTitle) ?? rawTitle
        : rawTitle;
      const sold = typeof custom === "string"
        && /\bverkocht\b/i.test(custom)
        && !/\bniet\s+verkocht\b/i.test(custom);
      const figure = document.createElement("figure");
      figure.className = "collection-work-card";

      const img = document.createElement("img");
      img.src = image.url;
      img.alt = title;
      img.loading = "lazy";
      img.decoding = "async";
      img.fetchPriority = "low";

      const caption = document.createElement("figcaption");
      caption.textContent = title;

      const photoButton = document.createElement("button");
      photoButton.type = "button";
      photoButton.className = "collection-photo-open";
      photoButton.setAttribute("aria-label", `${t("Vergroot foto")}: ${title}`);
      photoButton.setAttribute("aria-haspopup", "dialog");
      photoButton.append(img);
      if (sold) {
        const badge = document.createElement("span");
        badge.className = "collection-sold-badge";
        const label = document.createElement("span");
        label.className = "collection-sold-ribbon";
        label.textContent = t("VERKOCHT");
        badge.append(label);
        badge.setAttribute("aria-hidden", "true");
        photoButton.append(badge);
      }
      photoButton.addEventListener("click", () => openPreview(photoButton, img));

      figure.append(photoButton, caption);
      fragment.appendChild(figure);
    });

    grid.appendChild(fragment);

    const openPanel = grid.closest("details[open]");
    const content = openPanel?.querySelector(".artist-panel-content");
    if (content && content.style.height && content.style.height !== "auto") {
      content.style.height = `${content.scrollHeight}px`;
    }
  };

  const loadGallery = async (grid) => {
    const folder = grid.dataset.bunnyFolder;
    if (!folder) return;

    try {
      const response = await fetch(`/.netlify/functions/bunny-gallery?folder=${encodeURIComponent(folder)}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const [images, captions] = await Promise.all([response.json(), captionOverrides]);
      renderGallery(grid, Array.isArray(images) ? images : [], captions?.[folder]);
    } catch (error) {
      console.error("Bunny gallery load failed:", error);
      showGalleryMessage(grid, "De collectie kon niet automatisch worden geladen. Controleer de Bunny/Netlify instellingen.", true);
    }
  };

  document.querySelectorAll(".collection-work-grid[data-bunny-folder]").forEach(loadGallery);

  const jumpToTopButton = document.querySelector(".jump-to-top");

  if (jumpToTopButton) {
    const toggleJumpButton = () => {
      jumpToTopButton.classList.toggle("is-visible", window.scrollY > 420);
    };

    jumpToTopButton.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    toggleJumpButton();
    window.addEventListener("scroll", toggleJumpButton, { passive: true });
  }

  openPanelFromHash();
  window.addEventListener("hashchange", openPanelFromHash);
});
