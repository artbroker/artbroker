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
  const previous = document.createElement("button");
  const next = document.createElement("button");
  for (const [button, className, label, glyph] of [
    [previous, "collection-photo-previous", "Vorig kunstwerk", "‹"],
    [next, "collection-photo-next", "Volgend kunstwerk", "›"],
  ]) {
    button.type = "button";
    button.className = `collection-photo-nav ${className}`;
    button.setAttribute("aria-label", t(label));
    button.textContent = glyph;
  }
  const previewCaption = document.createElement("div");
  previewCaption.className = "collection-photo-caption";
  previewCaption.setAttribute("aria-live", "polite");
  const previewTitle = document.createElement("a");
  const previewCount = document.createElement("span");
  previewCount.className = "collection-photo-count";
  previewCaption.append(previewTitle, previewCount);
  preview.append(previewImage, previous, next, previewCaption, closePreview);
  document.body.append(preview);

  const setPreviewRatio = (image) => {
    if (image.naturalWidth && image.naturalHeight) {
      previewImage.style.setProperty("--collection-photo-ratio", image.naturalWidth / image.naturalHeight);
    } else {
      previewImage.style.removeProperty("--collection-photo-ratio");
    }
  };
  previewImage.addEventListener("load", () => setPreviewRatio(previewImage));

  let previewTrigger;
  let previewWorks = [];
  let previewIndex = 0;
  const showPreviewWork = (index) => {
    if (!previewWorks.length) return;
    previewIndex = (index + previewWorks.length) % previewWorks.length;
    const work = previewWorks[previewIndex];
    setPreviewRatio(work.img);
    previewImage.alt = work.title;
    previewImage.src = work.url;
    previewTitle.href = work.href;
    previewTitle.textContent = work.title;
    previewCount.textContent = `${previewIndex + 1} / ${previewWorks.length}`;
    previous.hidden = next.hidden = previewWorks.length < 2;
  };
  const movePreview = (delta) => {
    if (preview.open && previewWorks.length > 1) showPreviewWork(previewIndex + delta);
  };
  const openPreview = (works, index) => {
    if (preview.open || !works[index]) return;
    previewWorks = works;
    previewTrigger = works[index].trigger;
    showPreviewWork(index);
    preview.showModal();
    document.documentElement.classList.add("collection-preview-open");
  };
  previous.addEventListener("click", () => movePreview(-1));
  next.addEventListener("click", () => movePreview(1));
  preview.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      movePreview(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  let touchStart = null;
  let swipedAt = 0;
  previewImage.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) { touchStart = null; return; }
    const touch = event.touches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  previewImage.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });
  previewImage.addEventListener("touchend", (event) => {
    if (!touchStart || event.changedTouches.length !== 1) { touchStart = null; return; }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swipedAt = Date.now();
      movePreview(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  closePreview.addEventListener("click", () => preview.close());
  preview.addEventListener("click", (event) => {
    if (event.target === preview && Date.now() - swipedAt > 350) preview.close();
  });
  preview.addEventListener("close", () => {
    if (preview.open) return;
    document.documentElement.classList.remove("collection-preview-open");
    previewImage.removeAttribute("src");
    previewImage.alt = "";
    previewTrigger?.focus({ preventScroll: true });
    previewTrigger = undefined;
    previewWorks = [];
    touchStart = null;
    swipedAt = 0;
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
      if (panel.classList.contains("is-animating")) return;
      const shouldOpen = !panel.open;
      animatePanel(panel, shouldOpen);
      if (shouldOpen) {
        const grid = panel.querySelector(".collection-work-grid");
        if (grid) loadGallery(grid);
      }
    });
  });

  const openPanelFromHash = async () => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    let id;
    try { id = decodeURIComponent(hash); } catch { return; }
    const panel = document.getElementById(id);
    if (!panel || !panel.matches("details.artist-panel")) return;
    animatePanel(panel, true, true);
    const grid = panel.querySelector(".collection-work-grid");
    const wanted = new URL(location.href).searchParams.get("werk");
    const loading = grid ? loadGallery(grid) : Promise.resolve([]);
    if (!wanted) window.setTimeout(() => panel.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    const works = await loading;
    if (wanted && location.hash.slice(1) === hash && panel.open) {
      const index = works.findIndex((work) => work.name === wanted);
      if (index !== -1) {
        works[index].trigger.scrollIntoView({ block: "center", behavior: "instant" });
        openPreview(works, index);
      } else panel.scrollIntoView({ block: "start" });
    }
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

  // Stable key from exact Bunny filename, shared with build-time catalogue.
  const workKey = (name) => {
    let hash = 2166136261;
    for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619);
    const slug = name.replace(/\.[^.]+$/, "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "") || "kunstwerk";
    return `${slug}-${(hash >>> 0).toString(16).padStart(8, "0")}`;
  };
  const locale = () => i18n?.current || "nl";
  const artworkLink = (grid, image, custom) => {
    const artist = grid.closest(".artist-panel").id;
    if (typeof custom === "string" && custom.trim() && /\.(?:jpe?g|png|webp|gif|avif)$/i.test(image.name)) {
      return `/kunstwerk/${locale()}/${artist}/${workKey(image.name)}.html`;
    }
    const params = new URLSearchParams({ lang: locale(), werk: image.name });
    return `/collectie.html?${params}#${artist}`;
  };

  const showGalleryMessage = (grid, message, isError = false) => {
    const status = document.createElement("p");
    status.className = isError ? "collection-loading collection-error" : "collection-loading";
    status.textContent = t(message);
    grid.replaceChildren(status);
    if (isError) {
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "collection-retry";
      retry.textContent = t("Opnieuw proberen");
      retry.addEventListener("click", () => loadGallery(grid));
      grid.append(retry);
    }
  };

  const renderGallery = (grid, images, overrides) => {
    const artistName = grid.dataset.artistName || "Kunstwerk";
    grid.innerHTML = "";

    if (!images.length) {
      showGalleryMessage(grid, "Er zijn nog geen afbeeldingen gevonden voor deze collectie.");
      return [];
    }

    const fragment = document.createDocumentFragment();
    const works = [];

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
      const href = artworkLink(grid, image, custom);

      const img = document.createElement("img");
      img.src = image.url;
      img.alt = title;
      img.loading = "lazy";
      img.decoding = "async";
      img.fetchPriority = works.length === 0 ? "auto" : "low";

      const caption = document.createElement("figcaption");
      const captionLink = document.createElement("a");
      captionLink.href = href;
      captionLink.textContent = title;
      caption.append(captionLink);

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
        // Fit the existing sold ribbon to the visible artwork inside its
        // transparent, contain-fitted grid cell.
        const fitSoldRibbon = () => {
          if (img.naturalWidth && img.naturalHeight) {
            badge.style.setProperty("--art-photo-ratio", img.naturalWidth / img.naturalHeight);
          }
        };
        img.addEventListener("load", fitSoldRibbon);
        fitSoldRibbon();
        photoButton.append(badge);
      }
      const index = works.length;
      works.push({ trigger: photoButton, img, title, href, url: image.url, name: image.name });
      photoButton.addEventListener("click", () => openPreview(works, index));

      figure.append(photoButton, caption);
      fragment.appendChild(figure);
    });

    grid.appendChild(fragment);

    const openPanel = grid.closest("details[open]");
    const content = openPanel?.querySelector(".artist-panel-content");
    if (content && content.style.height && content.style.height !== "auto") {
      content.style.height = `${content.scrollHeight}px`;
    }
    return works;
  };

  // Warm only the first artist's list when idle; other lists load on demand.
  // Fetching a list does not render cards or download artwork images.
  const folderRequests = new Map();
  const fetchFolder = (folder) => {
    if (folderRequests.has(folder)) return folderRequests.get(folder);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    const request = fetch(`/.netlify/functions/bunny-gallery?folder=${encodeURIComponent(folder)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .catch((error) => {
        folderRequests.delete(folder);
        throw error;
      })
      .finally(() => window.clearTimeout(timer));
    folderRequests.set(folder, request);
    return request;
  };
  let openedGallery = false;
  const galleryLoads = new WeakMap();
  const loadGallery = (grid) => {
    const folder = grid.dataset.bunnyFolder;
    if (!folder) return Promise.resolve([]);
    openedGallery = true;
    if (galleryLoads.has(grid)) return galleryLoads.get(grid);

    const loading = (async () => {
      grid.setAttribute("aria-busy", "true");
      showGalleryMessage(grid, "Collectie wordt geladen…");
      try {
        const [images, captions] = await Promise.all([
          fetchFolder(folder),
          captionOverrides,
        ]);
        return renderGallery(grid, Array.isArray(images) ? images : [], captions?.[folder]);
      } catch (error) {
        console.error("Bunny gallery load failed:", error);
        galleryLoads.delete(grid);
        showGalleryMessage(grid, "De collectie kon niet automatisch worden geladen. Controleer de Bunny/Netlify instellingen.", true);
        return [];
      } finally {
        grid.removeAttribute("aria-busy");
      }
    })();
    galleryLoads.set(grid, loading);
    return loading;
  };

  for (const panel of panels.filter((panel) => panel.open)) {
    const grid = panel.querySelector(".collection-work-grid");
    if (grid) loadGallery(grid);
  }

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

  const warmFirstGallery = () => {
    if (openedGallery || location.hash) return;
    const folder = panels[0]?.querySelector(".collection-work-grid")?.dataset.bunnyFolder;
    if (folder) fetchFolder(folder).catch(() => {});
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(warmFirstGallery, { timeout: 600 });
  else window.setTimeout(warmFirstGallery, 350);
});
