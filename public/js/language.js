(() => {
  const languages = new Set(["nl", "en", "es", "de", "it"]);
  const preferenceKey = "artbroker.language";
  const pageURL = new URL(window.location.href);
  let stored;
  try { stored = window.localStorage.getItem(preferenceKey); } catch {}
  const artworkRoute = pageURL.pathname.match(/^\/kunstwerk\/(nl|en|es|de|it)\//u);
  const requested = artworkRoute?.[1] ?? pageURL.searchParams.get("lang") ?? stored ?? "nl";
  const selected = languages.has(requested) ? requested : "nl";
  if ((artworkRoute || pageURL.searchParams.has("lang")) && languages.has(requested)) {
    try { window.localStorage.setItem(preferenceKey, selected); } catch {}
  }

  let dictionary = {};
  let language = artworkRoute ? selected : "nl";
  const normalize = (text) => text.replace(/\s+/gu, " ").trim();
  const text = (source) => {
    const key = normalize(source);
    return Object.hasOwn(dictionary, key) ? dictionary[key] : source;
  };
  const translateBody = () => {
    const excluded = "script, style, noscript, textarea, svg, [hidden], [translate='no'], .hidden-field, .collection-work-card";
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => node.parentElement?.closest(excluded)
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const key = normalize(node.data);
      if (Object.hasOwn(dictionary, key)) {
        node.data = node.data.replace(/\S[\s\S]*\S|\S/u, () => dictionary[key]);
      }
    }

    const attributes = ["aria-label", "alt", "title", "placeholder"];
    document.body.querySelectorAll(attributes.map((attribute) => `[${attribute}]`).join(",")).forEach((element) => {
      if (element.closest(excluded) && element.tagName !== "TEXTAREA") return;
      for (const attribute of attributes) {
        const current = element.getAttribute(attribute);
        if (current !== null) element.setAttribute(attribute, text(current));
      }
    });
    document.title = text(document.title);
    const metadata = 'meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[name="twitter:title"], meta[name="twitter:description"]';
    document.head.querySelectorAll(metadata).forEach((meta) => { meta.content = text(meta.content); });
    document.documentElement.lang = language;
  };

  // Use the same URLs and preserve artist anchors. Carry the locale even if storage is unavailable.
  const keepLanguageOnSiteLinks = () => {
    const routes = /^\/(?:$|(?:index|collectie|diensten|about|contact|privacy)(?:\.html|\/)?)$/u;
    for (const link of document.querySelectorAll("a[href]")) {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) continue;
      let dest;
      try { dest = new URL(href, pageURL); } catch { continue; }
      if (dest.origin !== pageURL.origin || !routes.test(dest.pathname) || dest.searchParams.has("lang")) continue;
      dest.searchParams.set("lang", language);
      link.setAttribute("href", dest.pathname + dest.search + dest.hash);
    }
  };

  const ready = (async () => {
    if (selected === "nl") return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2800);
    try {
      const response = await fetch(`/data/i18n/${selected}.json?v=5`, { signal: controller.signal });
      if (!response.ok) return;
      const values = await response.json();
      if (!values || typeof values !== "object" || Array.isArray(values)) return;
      dictionary = Object.fromEntries(Object.entries(values).filter(([, value]) => typeof value === "string" && value.trim()));
      if (!Object.hasOwn(dictionary, "Collectie")) return;
      language = selected;
      translateBody();
      keepLanguageOnSiteLinks();
    } catch {
      // If the locale cannot load, the original Dutch HTML stays usable.
    } finally {
      window.clearTimeout(timer);
    }
  })();

  window.ArtbrokerLanguage = Object.freeze({
    get current() { return language; },
    ready,
    text,
    select(locale) {
      if (!languages.has(locale)) return;
      const next = new URL(window.location.href);
      if (artworkRoute) {
        next.pathname = next.pathname.replace(/^\/kunstwerk\/(nl|en|es|de|it)\//u, `/kunstwerk/${locale}/`);
        next.searchParams.delete("lang");
      } else {
        next.searchParams.set("lang", locale);
      }
      window.location.assign(next.href);
    },
    caption(source) {
      if (language === "nl") return source;
      const [title, ...details] = source.split(" · ");
      // The first field is the artwork title. Only explicit metadata fields are translatable.
      const metadata = details.map((detail) => text(detail).replace(/\((?:beeld|papier|blad|met lijst|zonder lijst)\)/gu, text));
      return [title, ...metadata].join(" · ");
    },
  });
})();

(() => {
  const switcher = document.querySelector(".language-switcher");
  if (!switcher || !window.ArtbrokerLanguage) return;
  const toggle = switcher.querySelector(".language-toggle");
  const options = switcher.querySelector(".language-options");
  const choices = [...options.querySelectorAll("[data-locale]")];
  const labels = { nl: "Taal kiezen", en: "Choose language", es: "Elegir idioma", de: "Sprache wählen", it: "Scegli lingua" };
  const close = (focus = false) => {
    options.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    if (focus) toggle.focus();
  };
  toggle.addEventListener("click", () => {
    if (!options.hidden) return close();
    options.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
  });
  choices.forEach((choice) => choice.addEventListener("click", () => {
    if (choice.dataset.locale === ArtbrokerLanguage.current && new URL(location.href).searchParams.get("lang") === choice.dataset.locale) return close(true);
    ArtbrokerLanguage.select(choice.dataset.locale);
  }));
  document.addEventListener("click", (event) => {
    if (!switcher.contains(event.target)) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !options.hidden) close(true);
  });
  switcher.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !switcher.contains(event.relatedTarget)) close();
  });
  ArtbrokerLanguage.ready.then(() => {
    const current = ArtbrokerLanguage.current;
    toggle.setAttribute("aria-label", labels[current]);
    toggle.title = labels[current];
    choices.forEach((choice) => choice.setAttribute("aria-current", String(choice.dataset.locale === current)));
    switcher.hidden = false;
  });
})();
