/* =========================================================
   Givaudan Atelier — « Votre histoire », Nota's little notebook
   - NotaHistoire.notebook(): the notebook element (welcome « Racontez-moi »
     screen, then beside the conversation)
   - NotaHistoire.dock(story): keeps it beside the conversation (null removes it)
   - NotaHistoire.thumbnail(file): a small copy of a dropped picture, kept in
     the browser (nothing is uploaded)
   story = { context, text, file, image }
   ========================================================= */
(() => {
  "use strict";

  const CLIP = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path d="M8 12.5l6.4-6.4a3 3 0 0 1 4.2 4.2l-8 8a5 5 0 0 1-7-7l7.6-7.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const BOOK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 4.5h10.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h10.5M9 8.5h5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------------- the notebook ---------------- */
  // the sentence split into <span> (the welcome screen makes the words fly in)
  function words(text) {
    const line = el("p", "story-text");
    String(text).split(/(\s+)/).forEach((part) => {
      if (!part) return;
      line.append(/\s/.test(part) ? document.createTextNode(part) : el("span", "story-word", part));
    });
    return line;
  }

  function entry(kind, label, ...content) {
    const item = el("li", `story-entry story-entry--${kind}`);
    if (label) {
      const head = el("p", "story-label");
      if (kind === "file") head.innerHTML = CLIP;
      head.append(document.createTextNode(label));
      item.append(head);
    }
    item.append(...content);
    return item;
  }

  function notebook() {
    const root = el("div", "story-book");
    root.innerHTML = `
      <p class="story-title">${BOOK}<span>Votre histoire</span></p>
      <p class="story-context"></p>
      <ol class="story-entries" role="list"></ol>
      <p class="story-empty">Vos mots viendront se poser ici.</p>`;
    const list = root.querySelector(".story-entries");
    const api = {
      el: root,
      setContext(text) { root.querySelector(".story-context").textContent = text || ""; },
      clear() { list.textContent = ""; root.classList.remove("has-entries"); },
      add(item) { list.append(item); root.classList.add("has-entries"); return item; },
      text(text) { return api.add(entry("text", null, words(text))); },
      file(name) { return api.add(entry("file", name)); },
      image(src) {
        const img = el("img", "story-image");
        img.src = src;
        img.alt = "Votre planche d’inspiration";
        return api.add(entry("image", "Planche d’inspiration", img));
      },
      // the whole story at once (beside the chat)
      render(story = {}) {
        api.clear();
        api.setContext(story.context);
        if (story.image) api.image(story.image);
        if (story.file) api.file(story.file);
        if (story.text) api.text(story.text);
      },
    };
    return api;
  }

  /* ---------------- beside the conversation ---------------- */
  let dockEl = null;
  let onDockKey = null;
  const wide = matchMedia("(min-width: 1640px)");
  function dock(story) {
    const has = story && (story.text || story.image || story.file);
    if (!has) {
      dockEl?.remove();
      dockEl = null;
      if (onDockKey) document.removeEventListener("keydown", onDockKey);
      onDockKey = null;
      return;
    }
    if (!dockEl) {
      dockEl = el("aside", "story-dock");
      dockEl.setAttribute("aria-label", "Votre histoire");
      const toggle = el("button", "story-dock-toggle");
      toggle.type = "button";
      toggle.innerHTML = `${BOOK}<span>Votre histoire</span>`;
      const panel = el("div", "story-dock-panel");
      panel.id = "story-dock-panel";
      toggle.setAttribute("aria-controls", panel.id);
      const book = notebook();
      panel.append(book.el);
      dockEl.append(toggle, panel);
      dockEl.book = book;
      const setOpen = (open) => {
        dockEl.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
      };
      toggle.addEventListener("click", () => setOpen(!dockEl.classList.contains("is-open")));
      onDockKey = (e) => {
        if (e.key === "Escape" && dockEl?.classList.contains("is-open") && !wide.matches) { setOpen(false); toggle.focus(); }
      };
      document.addEventListener("keydown", onDockKey);
      setOpen(wide.matches);
      document.body.append(dockEl);
    }
    dockEl.book.render(story);
  }

  /* ---------------- a dropped picture ---------------- */
  async function thumbnail(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, 320 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.8);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  window.NotaHistoire = { notebook, dock, thumbnail };
})();
