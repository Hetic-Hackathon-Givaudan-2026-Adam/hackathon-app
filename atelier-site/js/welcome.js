/* =========================================================
   Givaudan Atelier — welcome screen: Nota introduces herself
   NotaWelcome.show(onChoose, onSkip) is called by js/creer-projet.js on a new project:
   « Commencer » → domain → product → « Racontez-moi », then the chat takes over
   (Échap hands over at any point).
   ========================================================= */
(() => {
  "use strict";

  const DROPS = 12;
  const COLORS = ["rgba(230,0,126,.55)", "rgba(242,184,75,.7)", "rgba(255,190,220,.8)"];
  let el = null;

  // Keep the original portrait and reuse its eyes as clipped layers.
  // Only these small facial regions move; the bottle artwork stays unchanged.
  function eyeLayer(name, x, y, width, height, skin) {
    const cx = width / 2, cy = height / 2;
    return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <radialGradient id="nota-skin-${name}"><stop stop-color="${skin}"/><stop offset="1" stop-color="#e8cec4"/></radialGradient>
        <clipPath id="nota-eye-${name}"><ellipse cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}"/></clipPath>
      </defs>
      <g clip-path="url(#nota-eye-${name})">
        <ellipse cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}" fill="url(#nota-skin-${name})"/>
        <g class="nota-eye-gaze"><g class="nota-eye-blink" style="transform-origin:${cx}px ${cy}px">
          <image href="assets/nota/nota.webp" x="${-x}" y="${-y}" width="1199" height="1312"/>
        </g></g>
        <path class="nota-eye-closed" d="M 12 ${cy} Q ${cx} ${cy + 12} ${width - 12} ${cy - 2}" fill="none" stroke="#593023" stroke-width="5" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  function build() {
    const root = document.createElement("section");
    root.className = "welcome";
    root.setAttribute("aria-labelledby", "welcome-title");
    root.innerHTML = `
      <div class="welcome-progress" role="progressbar" aria-label="Progression du brief" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
      <div class="welcome-inner">
        <div class="welcome-stage" aria-hidden="true">
          <div class="welcome-halo"></div>
          <div class="welcome-ring"></div>
          <div class="welcome-ring"></div>
          <div class="welcome-drops"></div>
          <div class="nota">
            <div class="nota-tilt"><div class="nota-float">
              <svg class="nota-avatar" viewBox="0 0 1199 1312" width="1199" height="1312" aria-hidden="true" focusable="false">
                <image href="assets/nota/nota.webp" width="1199" height="1312"/>
                ${eyeLayer("left", 464, 518, 78, 80, "#e9cdc5")}
                ${eyeLayer("right", 659, 502, 64, 77, "#e8c8bc")}
              </svg>
            </div></div>
            <span class="nota-shadow"></span>
          </div>
          <p class="nota-bubble">Coucou !</p>
        </div>
        <div class="welcome-copy">
          <p class="welcome-eyebrow welcome-reveal" style="--i:0">Votre guide parfum</p>
          <h2 class="welcome-title welcome-reveal" id="welcome-title" style="--i:1">Bonjour, je suis <em>Nota</em>.</h2>
          <p class="welcome-text welcome-reveal" style="--i:2">En quelques minutes, on va donner forme à <strong>votre idée de parfum</strong>.</p>
          <p class="welcome-text welcome-reveal" style="--i:3">Pas besoin de connaître le vocabulaire : je m’occupe de la traduction.</p>
          <button type="button" class="welcome-start welcome-reveal" style="--i:4.6">
            Commencer
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </div>`;

    // perfume droplets rising around Nota, each with its own size, path and rhythm
    const drops = root.querySelector(".welcome-drops");
    for (let i = 0; i < DROPS; i++) {
      const d = document.createElement("span");
      d.className = "welcome-drop";
      const r = (min, max) => (min + Math.random() * (max - min)).toFixed(2);
      d.style.cssText = `--x:${r(18, 82)}%;--s:${r(5, 13)}px;--d:${r(5, 9)}s;--delay:${r(0.8, 7)}s;` +
        `--drift:${r(-40, 40)}px;--c:${COLORS[i % COLORS.length]}`;
      drops.append(d);
    }

    // Nota leans slightly toward the pointer
    const tilt = root.querySelector(".nota-tilt");
    const stage = root.querySelector(".welcome-stage");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(hover: hover)").matches) {
      root.addEventListener("pointermove", (e) => {
        const box = stage.getBoundingClientRect();
        const dx = (e.clientX - (box.left + box.width / 2)) / box.width;
        const dy = (e.clientY - (box.top + box.height / 2)) / box.height;
        tilt.style.transform = `rotate(${(dx * 6).toFixed(2)}deg) translate(${(dx * 10).toFixed(1)}px, ${(dy * 6).toFixed(1)}px)`;
        root.style.setProperty("--nota-look-x", `${Math.max(-5, Math.min(5, dx * 10)).toFixed(1)}px`);
        root.style.setProperty("--nota-look-y", `${Math.max(-3, Math.min(3, dy * 6)).toFixed(1)}px`);
      });
      root.addEventListener("pointerleave", () => {
        tilt.style.transform = "";
        root.style.removeProperty("--nota-look-x");
        root.style.removeProperty("--nota-look-y");
      });
    }
    return root;
  }

  /* ---------------- screen 1 · the creation domain ---------------- */
  const DOMAINS = [
    { key: "fine", label: "Parfumerie fine", en: "Fine Fragrance", img: "fine-fragrance",
      prompt: "Quel caractère aimeriez-vous donner à cette fragrance ? Racontez-moi ce qui vous inspire.",
      products: [
        ["Parfums de luxe", "Parfum fin", null, "parfums-de-luxe"],
        ["Eaux de parfum", "Parfum fin", null, "eaux-de-parfum"],
        ["Eaux de toilette", "Parfum fin", null, "eaux-de-toilette"],
        ["Parfums de niche", "Parfum fin", null, "parfums-de-niche"],
        ["Brumes parfumées", "Brume parfumante", null, "brumes-parfumees"],
      ],
      text: "Un parfum à porter, une signature sur la peau." },
    { key: "consumer", label: "Produits de consommation", en: "Consumer Products", img: "consumer-products",
      prompt: "Quelle sensation aimeriez-vous retrouver en utilisant ce produit ?",
      products: [
        ["Shampoings et gels douche", null, "Vous imaginez un shampoing ou un gel douche ? Racontez-moi le produit que vous souhaitez parfumer.", "shampoings-gels-douche"],
        ["Savons et déodorants", null, "Vous imaginez un savon ou un déodorant ? Racontez-moi votre projet.", "savons-deodorants"],
        ["Lessives et adoucissants", null, "Quel produit souhaitez-vous parfumer, une lessive ou un adoucissant ?", "lessives-adoucissants"],
        ["Bougies et parfums d’intérieur", null, "Vous imaginez une bougie ou un parfum d’intérieur ? Racontez-moi le produit que vous avez en tête.", "bougies-parfums-interieur"],
        ["Produits ménagers", null, "Quel type de produit ménager voulez-vous parfumer ?", "produits-menagers"],
        ["Dentifrices et bains de bouche", null, "Vous travaillez sur un dentifrice ou un bain de bouche ?", "dentifrices-bains-de-bouche"],
      ],
      text: "Bougie, gel douche, lessive : le parfum du quotidien." },
    { key: "active", label: "Actifs cosmétiques", en: "Active Beauty", img: "active-beauty",
      prompt: "Décrivez-moi le soin que vous imaginez et l’effet que vous recherchez. Ces éléments serviront à préparer votre brief.",
      products: [
        ["Crèmes hydratantes", "Crème hydratante", null, "creme-hydratante"],
        ["Sérums anti-âge", "Sérum anti-âge", null, "serum-anti-age"],
        ["Soins anti-taches", "Soin anti-taches", null, "soin-anti-taches"],
        ["Soins pour peaux sensibles", "Soin pour peaux sensibles", null, "peaux-sensibles"],
        ["Masques pour le visage", "Masque pour le visage", null, "masque-visage"],
        ["Soins capillaires", null, "Quel soin capillaire imaginez-vous, et qu’aimeriez-vous qu’il apporte à votre clientèle ?", "soin-capillaire"],
      ],
      text: "Des soins qui agissent sur la peau et les cheveux." },
    { key: "ingredients", label: "Ingrédients de parfumerie", en: "Fragrance Ingredients", img: "fragrance-ingredients",
      prompt: "Racontez-moi votre création. Quelle note ou quelle matière recherchez-vous, et pour quel usage ?",
      products: [
        ["Huiles essentielles", null, null, "huiles-essentielles"],
        ["Extraits naturels", null, null, "extraits-naturels"],
        ["Molécules odorantes", null, null, "molecules-odorantes"],
        ["Matières premières aromatiques", null, null, "matieres-premieres-aromatiques"],
        ["Ingrédients de spécialité", null, null, "ingredients-specialite"],
      ],
      text: "Des matières premières pour vos propres créations." },
  ];

  function domainLabel(key) {
    return DOMAINS.find((domain) => domain.key === key)?.label;
  }

  function showDomains(onChoose) {
    const root = el;
    root.classList.add("is-domains");
    root.querySelector(".welcome-progress").setAttribute("aria-valuenow", "15");
    const screen = document.createElement("div");
    screen.className = "welcome-domains";
    screen.innerHTML = `
      <header class="domains-heading">
        <p class="welcome-eyebrow">Le point de départ</p>
        <h2 class="domains-title" id="domains-title" tabindex="-1">Pour commencer, choisissez le domaine qui correspond à <em>votre idée</em>.</h2>
      </header>
      <ul class="domains-grid" role="list"></ul>`;
    const stage = root.querySelector(".welcome-stage");
    const title = screen.querySelector(".domains-title");
    stage.querySelector(".nota-bubble").replaceWith(title);
    stage.removeAttribute("aria-hidden");
    screen.querySelector(".domains-heading").append(stage);
    const grid = screen.querySelector(".domains-grid");
    DOMAINS.forEach((d, i) => {
      const li = document.createElement("li");
      li.style.setProperty("--i", i);
      li.innerHTML = `
        <button type="button" class="domain-card" data-domain="${d.key}">
          <img src="assets/domaines/${d.img}.webp" alt="" loading="eager" decoding="async" />
          <span class="domain-text">
            <span class="domain-en">${d.en}</span>
            <span class="domain-label">${d.label}</span>
            <span class="domain-desc">${d.text}</span>
          </span>
          <svg class="domain-arrow" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>`;
      li.querySelector("button").addEventListener("click", (event) => {
        showProducts(root, screen, d, event.currentTarget, onChoose);
      });
      grid.append(li);
    });
    root.querySelector(".welcome-inner").append(screen);
    root.setAttribute("aria-labelledby", "domains-title");
    setTimeout(() => title.focus({ preventScroll: true }), 450);
  }

  function showProducts(root, screen, domain, previousButton, onChoose) {
    const title = screen.querySelector(".domains-title");
    const eyebrow = screen.querySelector(".welcome-eyebrow");
    const progress = root.querySelector(".welcome-progress");
    const domainGrid = screen.querySelector(".domains-grid");
    const previousTitle = Array.from(title.childNodes, node => node.cloneNode(true));
    const previousEyebrow = eyebrow.textContent;
    const products = document.createElement("section");
    products.className = "welcome-products";
    products.setAttribute("aria-labelledby", title.id);
    products.dataset.domain = domain.key;
    products.innerHTML = `
      <button type="button" class="products-back">← Changer d’univers</button>
      <ul class="products-grid" role="list"></ul>`;
    const grid = products.querySelector(".products-grid");

    products.querySelector(".products-back").addEventListener("click", () => {
      products.remove();
      domainGrid.hidden = false;
      root.classList.remove("is-products", "is-illustrated-products");
      progress.setAttribute("aria-valuenow", "15");
      title.replaceChildren(...previousTitle.map(node => node.cloneNode(true)));
      eyebrow.textContent = previousEyebrow;
      root.scrollTop = 0;
      previousButton.focus({ preventScroll: true });
    });

    domain.products.forEach(([category, product, question, artwork], index) => {
      const item = document.createElement("li");
      item.style.setProperty("--i", index);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "product-choice";
      if (artwork) {
        button.classList.add("product-choice--illustrated");
        const visual = document.createElement("span");
        visual.className = `product-visual product-visual--${artwork}`;
        const image = document.createElement("img");
        image.src = ["active", "ingredients"].includes(domain.key)
          ? `assets/products/cutouts/${artwork}.png`
          : `assets/produits/${artwork}.webp`;
        image.alt = "";
        image.decoding = "async";
        visual.append(image);
        button.append(visual);
      }
      const name = document.createElement("span");
      name.className = "product-choice-label";
      name.textContent = category;
      button.append(name);
      button.addEventListener("click", () => {
        // every universe: « Racontez-moi », then the sensory journey from screen 4,
        // whatever the client wrote (no chat step in between)
        const journey = window.AtelierSensoryJourney
          ? { panel: products, context: { domain: domain.label, domainKey: domain.key, category, product } }
          : null;
        showTell(root, screen, domain, category, button, onChoose, {
          message: question || domain.prompt,
          step: product ? "ambiance" : "product",
          placeholder: "Décrivez votre idée avec vos mots…",
          projectUpdates: {
            domain: domain.label,
            productCategory: category,
            ...(product ? { product } : {}),
          },
        }, journey);
      });
      item.append(button);
      grid.append(item);
    });

    domainGrid.hidden = true;
    screen.append(products);
    root.classList.add("is-products");
    root.classList.toggle("is-illustrated-products", domain.products.some(([, , , artwork]) => artwork));
    progress.setAttribute("aria-valuenow", "30");
    eyebrow.textContent = domain.label;
    title.textContent = domain.key === "ingredients"
      ? "Quelle matière aimeriez-vous explorer ?"
      : "Quel type de produit avez-vous en tête ?";
    root.scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  /* ---------------- screen 3 · « Racontez-moi » ----------------
     A free field, a brief to drop, or « je ne sais pas ».
     Typed words fly into the « Votre histoire » notebook, then the chat takes
     over: onChoose(key, category, turn, tell) with
     tell = { kind: "text", text } | { kind: "brief", file } | { kind: "guide" }, plus story.
     With journey ({ panel, context }, every universe), the
     sensory journey (js/sensory-journey.js) follows from screen 4 instead of the chat. */
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pause = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? 0 : ms));

  function showTell(root, screen, domain, category, previousButton, onChoose, turn, journey = null) {
    const H = window.NotaHistoire;
    const BI = window.AtelierBriefImport;
    if (!H) { hide(() => onChoose(domain.key, category, turn)); return; }
    const title = screen.querySelector(".domains-title");
    const eyebrow = screen.querySelector(".welcome-eyebrow");
    const heading = screen.querySelector(".domains-heading");
    const products = journey ? journey.panel : screen.querySelector(".welcome-products"); // the choice behind
    const progress = root.querySelector(".welcome-progress");
    const previous = { title: Array.from(title.childNodes, (node) => node.cloneNode(true)), eyebrow: eyebrow.textContent };
    const accept = [BI?.ACCEPT, "image/*"].filter(Boolean).join(",");

    const sub = document.createElement("p");
    sub.className = "tell-sub";
    sub.textContent = "Et si vous avez déjà un brief ou une planche d’inspiration, vous pouvez me la confier.";
    heading.append(sub);

    const tell = document.createElement("section");
    tell.className = "welcome-tell";
    tell.setAttribute("aria-labelledby", title.id);
    tell.innerHTML = `
      <button type="button" class="products-back">← Changer de produit</button>
      <div class="tell-layout">
        <form class="tell-form" novalidate>
          <label class="sr-only" for="tell-input">Votre idée</label>
          <div class="tell-field">
            <textarea id="tell-input" rows="5" placeholder="Écrivez ici…"></textarea>
            <p class="tell-drop-hint" aria-hidden="true">Déposez votre fichier ici</p>
          </div>
          <div class="tell-actions">
            <label class="tell-file">
              <input type="file" accept="${accept}" class="sr-only" />
              <span aria-hidden="true">📎</span> Déposer mon brief
            </label>
            <button type="button" class="tell-guide">Je ne sais pas trop par où commencer</button>
            <button type="submit" class="tell-send" disabled>
              Confier à Nota
              <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
          <p class="tell-formats">${BI?.FORMATS_LINE || "PDF, Word ou texte"} — ou une image de votre planche d’inspiration.</p>
          <p class="tell-error" role="alert" hidden></p>
        </form>
      </div>`;
    const layout = tell.querySelector(".tell-layout");
    const form = tell.querySelector(".tell-form");
    const field = tell.querySelector("textarea");
    const send = tell.querySelector(".tell-send");
    const fileInput = tell.querySelector('input[type="file"]');
    const guide = tell.querySelector(".tell-guide");
    const fileError = tell.querySelector(".tell-error");
    fileInput.setAttribute("aria-describedby", "tell-file-error");
    fileError.id = "tell-file-error";
    const showFileError = message => { fileError.textContent=message;fileError.hidden=false;fileInput.setAttribute("aria-invalid","true"); };
    const book = H.notebook();
    const story = { context: `${domain.label} · ${category}` };
    book.setContext(story.context);
    layout.append(book.el);
    let busy = false;
    // Échap here: the chat opens with the product chosen (and the notebook, if it has something)
    const keepChoice = () => onChoose(domain.key, category, turn, { story: { ...story } });
    escapeTo = keepChoice;

    tell.querySelector(".products-back").addEventListener("click", () => {
      if (busy) return;
      tell.remove();
      sub.remove();
      products.hidden = false;
      root.classList.remove("is-tell");
      escapeTo = undefined;
      progress.setAttribute("aria-valuenow", "30");
      title.replaceChildren(...previous.title.map((node) => node.cloneNode(true)));
      title.classList.remove("is-long", "is-said");
      eyebrow.textContent = previous.eyebrow;
      root.scrollTop = 0;
      previousButton.focus({ preventScroll: true });
    });

    field.addEventListener("input", () => { send.disabled = !field.value.trim() || busy; });
    field.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
    });

    function say(text, long = text.length > 110) {
      title.classList.toggle("is-long", long);
      title.classList.remove("is-said");
      void title.offsetWidth; // replay the pop
      title.classList.add("is-said");
      title.textContent = text;
    }

    function lock(on) {
      busy = on;
      escapeTo = on ? null : keepChoice;
      tell.classList.toggle("is-busy", on);
      [field, guide, fileInput].forEach((c) => { c.disabled = on; });
      send.disabled = on || !field.value.trim();
    }

    // the chat takes over; the notebook goes along beside the conversation
    function handOver(tellInput) {
      if (journey) { startJourney(tellInput); return; }
      hide(() => onChoose(domain.key, category, turn, { ...tellInput, story: { ...story } }));
    }

    // the sensory journey goes on from screen 4 with this story
    function startJourney(tellInput={}) {
      tell.hidden = true;
      sub.hidden = true;
      root.classList.remove("is-tell");
      title.classList.remove("is-long", "is-said");
      escapeTo = undefined; // Échap: the chat, as everywhere in the journey
      window.AtelierSensoryJourney.start(root, screen, journey.context, () => {
        // « ← Retour » on screen 4: back here, the story as the client left it
        tell.hidden = false;
        sub.hidden = false;
        root.classList.add("is-tell");
        progress.setAttribute("aria-valuenow", "45");
        eyebrow.textContent = category;
        field.value = story.text || "";
        lock(false);
        say("Vous pouvez compléter votre histoire, puis me la confier à nouveau.");
        setTimeout(() => field.focus({ preventScroll: true }), 0);
      }, (finalTurn) => hide(() => onChoose(domain.key, category, finalTurn)),
      { page: 4, guided: tellInput.kind==='guide', firstName: window.AtelierSession?.get()?.firstName, story: story.text || "", fileName: story.file || "", image: story.image || null });
    }

    // the brief is read by the site server (js/sensory-journey.js, /sensory/brief);
    // its text comes into the field, to be read again before it is given to Nota
    async function readHere(file) {
      lock(true);
      const doc = book.file(file.name);
      doc.classList.add("is-reading");
      say("Je lis votre brief…");
      try {
        let data;
        if (window.AtelierAPI) {
          data = await window.AtelierAPI.sensoryBrief(file);
        } else {
          const response = await fetch("/sensory/brief", {
            method: "POST",
            headers: { "Content-Type": "application/octet-stream", "X-Filename": encodeURIComponent(file.name) },
            body: file,
          });
          data = await response.json().catch(() => ({}));
          if (!response.ok) throw Error(data.detail || "Je n’arrive pas à lire ce fichier.");
        }
        if (!data.text) throw Error("Je n’arrive pas à lire ce fichier.");
        story.file = file.name;
        field.value = data.text;
        say("J’ai lu votre brief. Relisez le texte, complétez-le si besoin, puis confiez-le-moi.");
      } catch (error) {
        doc.remove();
        showFileError(error.message);
      }
      doc.classList.remove("is-reading");
      lock(false);
      field.focus();
    }

    /* typed text: the words fly into the notebook */
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = field.value.trim();
      if (!text || busy) return;
      lock(true);
      story.text = text;
      book.render({ ...story, text: null }); // told again (back from screen 4): the new words replace the old ones
      const flight = flyWords(field, book.text(text));
      field.value = "";
      await flight;
      say(window.AtelierSensoryModel.ideaAcknowledgement(window.AtelierSession?.get()?.firstName));
      await new Promise(resolve=>setTimeout(resolve,3000));
      handOver({ kind: "text", text });
    });

    /* « je ne sais pas » : Nota guides, step by step */
    guide.addEventListener("click", async () => {
      if (busy) return;
      lock(true);
      if(journey){handOver({kind:'guide'});return;}
      say(journey ? "Pas de souci : quelques lieux, sons et images vont nous aider." : "Pas de souci, on va avancer pas à pas, ensemble.");
      await pause(1100);
      handOver({ kind: "guide" });
    });

    /* a brief (read by the import of the chat) or a mood board (kept in the notebook) */
    async function receive(file) {
      if (!file || busy) return;
      fileError.hidden=true;fileError.textContent="";fileInput.removeAttribute("aria-invalid");
      const sizeError = BI?.validateSize(file) || (file.size > 10 * 1024 * 1024 ? "Fichier trop volumineux : 10 Mo maximum." : null);
      if(sizeError){showFileError(sizeError);return;}
      if (file.type.startsWith("image/")) {
        lock(true);
        try {
          story.image = await H.thumbnail(file);
          book.image(story.image);
          say("Jolie planche ! Je ne sais pas encore lire les images : dites-moi en quelques mots ce qu’elle vous évoque ?");
        } catch {
          say("Je n’arrive pas à ouvrir cette image. Pouvez-vous me décrire votre idée avec vos mots ?");
        }
        lock(false);
        field.focus();
        return;
      }
      const error = BI?.validateFile(file);
      if (journey && BI && !error) { readHere(file); return; }
      if (!BI || error) {
        showFileError(error || "Impossible de lire ce fichier ici.");
        return;
      }
      lock(true);
      story.file = file.name;
      const doc = book.file(file.name);
      doc.classList.add("is-reading");
      say("Je prends votre brief, je le lis dans la conversation.");
      await pause(1300);
      handOver({ kind: "brief", file });
    }
    fileInput.addEventListener("change", () => { receive(fileInput.files[0]); fileInput.value = ""; });
    const fieldBox = tell.querySelector(".tell-field");
    ["dragenter", "dragover"].forEach((type) => fieldBox.addEventListener(type, (e) => {
      if (busy || !e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      fieldBox.classList.add("is-dragging");
    }));
    ["dragleave", "drop"].forEach((type) => fieldBox.addEventListener(type, (e) => {
      fieldBox.classList.remove("is-dragging");
      if (type === "drop" && e.dataTransfer?.files.length) { e.preventDefault(); receive(e.dataTransfer.files[0]); }
    }));

    products.hidden = true;
    screen.append(tell);
    root.classList.add("is-tell");
    progress.setAttribute("aria-valuenow", "45");
    eyebrow.textContent = category;
    say(turn.message || "Décrivez-moi votre idée, comme elle vous vient.");
    root.scrollTop = 0;
    setTimeout(() => field.focus({ preventScroll: true }), reducedMotion() ? 0 : 450);
  }

  // each typed word leaves the field and lands on its place in the notebook line
  async function flyWords(field, entry) {
    const targets = [...entry.querySelectorAll(".story-word")];
    if (reducedMotion() || !targets.length || !field.animate) return;
    targets.forEach((t) => t.classList.add("is-waiting"));
    // a copy of the field, word by word, to know where each word starts
    const box = field.getBoundingClientRect();
    const css = getComputedStyle(field);
    const mirror = document.createElement("div");
    mirror.className = "tell-mirror";
    ["font", "letterSpacing", "lineHeight", "padding", "border", "boxSizing", "textAlign"].forEach((p) => { mirror.style[p] = css[p]; });
    Object.assign(mirror.style, { left: `${box.left}px`, top: `${box.top - field.scrollTop}px`, width: `${box.width}px` });
    const sources = targets.map((t) => {
      const span = document.createElement("span");
      span.textContent = t.textContent;
      mirror.append(span, " ");
      return span;
    });
    document.body.append(mirror);
    const fontSize = parseFloat(css.fontSize);
    const flights = targets.map((target, i) => {
      const from = sources[i].getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const flyer = document.createElement("span");
      flyer.className = "tell-flyer";
      flyer.textContent = target.textContent;
      flyer.style.cssText = `left:${from.left}px;top:${from.top}px;font:${css.font};`;
      document.body.append(flyer);
      const dx = to.left - from.left;
      const dy = to.top - from.top;
      const scale = parseFloat(getComputedStyle(target).fontSize) / fontSize;
      const lift = -40 - Math.random() * 50;
      const tilt = (Math.random() * 16 - 8).toFixed(1);
      const animation = flyer.animate([
        { transform: "translate(0,0) rotate(0) scale(1)", opacity: 1, filter: "blur(0)" },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 + lift}px) rotate(${tilt}deg) scale(${(1 + scale) / 2 + 0.12})`, opacity: 1, filter: "blur(0.4px)", offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) rotate(0) scale(${scale})`, opacity: 1, filter: "blur(0)" },
      ], { duration: 950, delay: Math.min(i, 40) * 55, easing: "cubic-bezier(.45,.05,.25,1)", fill: "forwards" });
      return animation.finished.then(() => {
        target.classList.remove("is-waiting");
        target.classList.add("is-landed");
        flyer.remove();
      });
    });
    mirror.remove();
    await Promise.all(flights);
  }

  function hide(then) {
    if (!el || el.classList.contains("is-leaving")) return;
    const leaving = el;
    leaving.classList.add("is-leaving");
    document.body.classList.remove("has-welcome");
    document.removeEventListener("keydown", onKey);
    setTimeout(() => leaving.remove(), 1000);
    el = null;
    then?.();
  }

  let onKey = null;
  let escapeTo; // Échap: undefined → onSkip, a function → that, null → ignored (handing over)
  // onChoose(key, category, turn, tell): the user chose a product or material · onSkip: Échap opens the chat
  function show(onChoose, onSkip) {
    el?.remove();
    el = build();
    document.body.append(el); // not inside main: nothing there may clip a fixed layer
    document.body.classList.add("has-welcome"); // the chat field waits behind (css/welcome.css)
    const start = el.querySelector(".welcome-start");
    start.addEventListener("click", () => showDomains(onChoose));
    escapeTo = undefined;
    onKey = (e) => {
      if (e.key !== "Escape" || escapeTo === null) return;
      hide(escapeTo || onSkip);
    };
    document.addEventListener("keydown", onKey);
    // focus once the button has appeared
    setTimeout(() => start.focus({ preventScroll: true }), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 2900);
  }

  window.NotaWelcome = { show, domainLabel, hide: () => hide() };
})();
