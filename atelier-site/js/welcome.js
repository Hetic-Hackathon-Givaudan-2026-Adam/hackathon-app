/* =========================================================
   Givaudan Atelier — welcome screen: Nota introduces herself
   NotaWelcome.show(onStart) is called by js/creer-projet.js on a new project;
   « Commencer » (or Échap) hides it and hands over to the chat.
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

  const PROJECT_STAGES = [
    {key:"idea", label:"J’ai une idée à explorer", description:"Une envie, une inspiration… tout peut encore se dessiner.",
      icon:'<path d="M9 18h6M10 21h4M8 13a6 6 0 1 1 8 0c-1 .9-1 1.8-1 2.5H9c0-.7 0-1.6-1-2.5Z"/>',
      prompt:"Une idée encore floue suffit pour commencer. Racontez-moi le parfum que vous imaginez, avec vos propres mots."},
    {key:"concept", label:"Mon concept est bien défini", description:"Vous avez une direction et souhaitez lui donner forme.",
      icon:'<path d="M14 3H6v18h12V7l-4-4ZM14 3v5h5M9 12h6M9 16h6"/>',
      prompt:"Nous pouvons partir de votre concept. Décrivez-le ou collez votre brief dans la conversation ; nous préciserons les points utiles ensemble."},
    {key:"testing", label:"Je teste déjà des pistes", description:"Vous souhaitez affiner ou comparer vos premiers essais.",
      icon:'<path d="M9 3h6M10 3v7L5 19a1.4 1.4 0 0 0 1.3 2h11.4a1.4 1.4 0 0 0 1.3-2l-5-9V3M8 15h8"/>',
      prompt:"Parlons de vos premiers essais. Décrivez les pistes déjà testées et ce que vous souhaitez conserver ou faire évoluer."},
    {key:"launch", label:"Je prépare le lancement", description:"Votre projet avance : préparons les prochaines étapes.",
      icon:'<path d="m14 4 6-1-1 6-8 8-4-4 7-9ZM7 13l-3 1-1 5 5-1M11 17l-1 4M7 9 3 10"/><circle cx="16" cy="7" r="1"/>',
      prompt:"Vous préparez le lancement. Racontez-moi votre concept et les éléments déjà définis ; nous aborderons ensuite le marché, les quantités et le calendrier."},
    {key:"evolution", label:"Je fais évoluer un produit existant", description:"Vous souhaitez renouveler une création déjà en place.",
      icon:'<path d="M20 7v5h-5M4 17v-5h5M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1"/>',
      prompt:"Partons de l’existant. Décrivez votre produit actuel et les changements que vous aimeriez apporter à sa fragrance."},
  ];

  function showProjectStage(root, screen, products, previousButton, domain, category, product, onChoose) {
    const title = screen.querySelector(".domains-title");
    const eyebrow = screen.querySelector(".welcome-eyebrow");
    const previousTitle = Array.from(title.childNodes, node => node.cloneNode(true));
    const previousEyebrow = eyebrow.textContent;
    const panel = document.createElement("section");
    panel.className = "welcome-project-stage";
    panel.setAttribute("aria-labelledby", title.id);
    panel.innerHTML = `
      <button type="button" class="products-back">← Changer de type de parfum</button>
      <p class="project-stage-intro">Quelques repères pour adapter la suite à vos besoins.</p>
      <ul class="project-stage-grid" role="list"></ul>
      <p class="project-stage-note">Votre choix nous guide. Votre idée peut encore évoluer.</p>`;
    const back = panel.querySelector(".products-back");
    back.addEventListener("click", () => {
      panel.remove();
      products.hidden = false;
      root.classList.remove("is-project-stage");
      root.classList.toggle("is-illustrated-products", domain.products.some(([, , , artwork]) => artwork));
      root.querySelector(".welcome-progress").setAttribute("aria-valuenow", "30");
      title.replaceChildren(...previousTitle.map(node => node.cloneNode(true)));
      eyebrow.textContent = previousEyebrow;
      root.scrollTop = 0;
      previousButton.focus({preventScroll:true});
    });
    const grid = panel.querySelector(".project-stage-grid");
    PROJECT_STAGES.forEach(stage => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "product-choice project-stage-choice";
      button.innerHTML = `<span class="project-stage-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${stage.icon}</svg></span>
        <span class="project-stage-copy"><strong>${stage.label}</strong><span>${stage.description}</span></span>`;
      button.addEventListener("click", () => {
          if (window.AtelierSensoryJourney) {
            panel.hidden = true;
            AtelierSensoryJourney.start(root, screen, {
              domain:domain.label, domainKey:domain.key, category, product,
              projectStage:stage.label, projectStageKey:stage.key,
            }, () => { panel.hidden = false; }, turn => hide(() => onChoose(domain.key, category, turn)));
            return;
          }
        panel.querySelectorAll("button").forEach(control => { control.disabled = true; });
        hide(() => onChoose(domain.key, category, {
          message:stage.prompt,
          step:product ? "ambiance" : "product",
          sideQuestion:true,
          localOnly:Boolean(window.AtelierConfig?.christelleRagEnabled || window.AtelierConfig?.personalRagEnabled),
          userLabel:`${category} · ${stage.label}`,
          placeholder:"Racontez-moi votre idée…",
          projectUpdates:{domain:domain.label,productCategory:category,projectStage:stage.label,projectStageKey:stage.key,...(product ? {product} : {})},
        }));
      });
      item.append(button);
      grid.append(item);
    });
    products.hidden = true;
    screen.append(panel);
    root.classList.remove("is-illustrated-products");
    root.classList.add("is-project-stage");
    root.querySelector(".welcome-progress").setAttribute("aria-valuenow", "45");
    eyebrow.textContent = category;
    title.innerHTML = "Où en êtes-vous dans <em>votre projet</em>&nbsp;?";
    root.scrollTop = 0;
    title.focus({preventScroll:true});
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
        if (domain.key === "fine") {
          showProjectStage(root, screen, products, button, domain, category, product, onChoose);
          return;
        }
        hide(() => onChoose(domain.key, category, {
        message: question || domain.prompt,
        step: product ? "ambiance" : "product",
        placeholder: "Décrivez votre idée avec vos mots…",
        projectUpdates: {
          domain: domain.label,
          productCategory: category,
          ...(product ? { product } : {}),
        },
        }));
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
  // onChoose(key, category, turn): the user chose a product or material · onSkip: Échap opens the chat
  function show(onChoose, onSkip) {
    el?.remove();
    el = build();
    document.body.append(el); // not inside main: nothing there may clip a fixed layer
    document.body.classList.add("has-welcome"); // the chat field waits behind (css/welcome.css)
    const start = el.querySelector(".welcome-start");
    start.addEventListener("click", () => showDomains(onChoose));
    onKey = (e) => { if (e.key === "Escape") hide(onSkip); };
    document.addEventListener("keydown", onKey);
    // focus once the button has appeared
    setTimeout(() => start.focus({ preventScroll: true }), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 2900);
  }

  window.NotaWelcome = { show, domainLabel, hide: () => hide() };
})();
