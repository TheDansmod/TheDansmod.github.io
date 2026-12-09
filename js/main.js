(() => {
  const track = document.getElementById("track");
  buildPoems();
  const panels = [...document.querySelectorAll(".panel")];
  const byId = Object.fromEntries(panels.map((p) => [p.id, p]));
  let current = null;

  // Lay the panels out as a net: every panel is one viewport, placed at (data-x, data-y).
  const xs = panels.map((p) => +p.dataset.x), ys = panels.map((p) => +p.dataset.y);
  const minX = Math.min(...xs), cols = Math.max(...xs) - minX + 1, rows = Math.max(...ys) + 1;
  track.style.width = cols * 100 + "%";
  track.style.height = rows * 100 + "%";
  panels.forEach((p) => {
    Object.assign(p.style, {
      width: 100 / cols + "%", height: 100 / rows + "%",
      left: ((+p.dataset.x - minX) * 100) / cols + "%", top: (+p.dataset.y * 100) / rows + "%",
    });
  });

  function show(id, { push = true, instant = false } = {}) {
    const p = byId[id] || byId.home;
    id = p.id;
    if (instant) track.style.transition = "none";
    track.style.transform = `translate(${(-(p.dataset.x - minX) * 100) / cols}%, ${(-p.dataset.y * 100) / rows}%)`;
    if (instant) { void track.offsetWidth; track.style.transition = ""; }
    panels.forEach((q) => {
      const on = q === p;
      q.toggleAttribute("inert", !on);
      q.setAttribute("aria-hidden", String(!on));
    });
    if (push && current !== id) history.pushState({ id }, "", "#" + id);
    current = id;
    const scroller = p.querySelector(".d-scroll, .p-scroll");
    if (scroller && !instant) scroller.scrollTop = 0;
    document.title = id === "home" ? "TheDansmod — Danish Shakeel Mohammad" : `${p.getAttribute("aria-label")} — TheDansmod`;
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]");
    if (!t) return;
    e.preventDefault();
    if (t.closest("#map")) { if (dragged) return; closeMap(); show(t.dataset.go, { instant: true }); return; }
    show(t.dataset.go);
  });

  window.addEventListener("popstate", () => show(location.hash.slice(1) || "home", { push: false }));

  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest("input, textarea")) return;
    if (isMapOpen()) { mapKeys(e); return; }
    if (e.key === "m" || e.key === "M") { e.preventDefault(); openMap(); return; }
    const p = byId[current];
    const map = { ArrowRight: "right", ArrowLeft: "left", ArrowDown: "down", ArrowUp: "up" };
    const dir = map[e.key];
    if (!dir || !p) return;
    // Up/down scroll the long detail pages; only the full-page cards use them to navigate.
    if ((dir === "up" || dir === "down") && p.querySelector(".d-scroll, .p-scroll")) return;
    if (e.target.closest("input, textarea")) return;
    const to = p.dataset[dir];
    if (to) { e.preventDefault(); show(to); }
  });

  // ---------------------------------------------------------------- site map
  // Every page as a fixed-size live thumbnail, placed at its spot in the net.
  // The map scrolls both ways (and drags with the mouse); zoom changes thumbnail size.
  const mapEl = document.getElementById("map");
  const mapScroll = mapEl.querySelector(".map-scroll");
  const mapCanvas = mapEl.querySelector(".map-canvas");
  const zoomOut = document.getElementById("map-zoom-out"), zoomIn = document.getElementById("map-zoom-in"), zoomReset = document.getElementById("map-zoom-reset");
  const GAP = 18, PAD = 56, LABEL = 30, ZMIN = 110, ZMAX = 960;
  const baseTw = () => (innerWidth < 700 ? 150 : 280);
  let tw = 0, builtFor = "", dragged = false;
  const isMapOpen = () => mapEl.classList.contains("open");

  function buildMap() {
    const vw = innerWidth, vh = innerHeight;
    builtFor = vw + "x" + vh;
    mapCanvas.innerHTML = "";
    mapCanvas.style.setProperty("--vw", vw + "px");
    mapCanvas.style.setProperty("--vh", vh + "px");
    panels.forEach((p) => {
      const cell = document.createElement("button");
      cell.className = "mcell";
      cell.dataset.go = p.id;
      cell.style.setProperty("--col", +p.dataset.x - minX);
      cell.style.setProperty("--row", +p.dataset.y);
      const label = p.dataset.label || p.getAttribute("aria-label");
      cell.setAttribute("aria-label", "Go to " + label);
      const c = p.cloneNode(true);
      c.removeAttribute("id"); c.removeAttribute("inert"); c.removeAttribute("aria-hidden");
      c.style.cssText = "left:0;top:0;width:100%;height:100%";
      c.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      c.querySelectorAll("[data-go]").forEach((n) => n.removeAttribute("data-go"));
      c.querySelectorAll("video").forEach((n) => { n.removeAttribute("autoplay"); n.preload = "none"; });
      const thumb = document.createElement("span"); thumb.className = "mthumb";
      const scale = document.createElement("span"); scale.className = "mclone"; scale.inert = true;
      scale.appendChild(c); thumb.appendChild(scale);
      const cap = document.createElement("span"); cap.className = "mlabel"; cap.textContent = label;
      cell.append(thumb, cap);
      mapCanvas.appendChild(cell);
    });
  }

  function setZoom(next, ax = mapScroll.clientWidth / 2, ay = mapScroll.clientHeight / 2) {
    next = Math.max(ZMIN, Math.min(ZMAX, Math.round(next)));
    const vw = innerWidth, vh = innerHeight, th = (next * vh) / vw;
    const W = cols * (next + GAP) - GAP + 2 * PAD, H = rows * (th + LABEL + GAP) - GAP + 2 * PAD;
    const fx = tw ? (mapScroll.scrollLeft + ax) / mapCanvas.offsetWidth : 0;
    const fy = tw ? (mapScroll.scrollTop + ay) / mapCanvas.offsetHeight : 0;
    Object.entries({ "--tw": next + "px", "--th": th + "px", "--s": next / vw, "--gap": GAP + "px", "--pad": PAD + "px", "--lab": LABEL + "px" })
      .forEach(([k, v]) => mapCanvas.style.setProperty(k, v));
    mapCanvas.style.width = W + "px";
    mapCanvas.style.height = H + "px";
    if (tw) { mapScroll.scrollLeft = fx * W - ax; mapScroll.scrollTop = fy * H - ay; }
    tw = next;
    zoomReset.textContent = Math.round((tw / baseTw()) * 100) + "%";
    zoomOut.disabled = tw <= ZMIN; zoomIn.disabled = tw >= ZMAX;
  }

  function openMap() {
    if (builtFor !== innerWidth + "x" + innerHeight) { buildMap(); tw = 0; }
    if (!tw) setZoom(baseTw());
    mapEl.hidden = false;
    document.getElementById("world").inert = true;
    mapCanvas.querySelectorAll(".mcell").forEach((c) => c.classList.toggle("here", c.dataset.go === current));
    const here = mapCanvas.querySelector(".mcell.here");
    requestAnimationFrame(() => {
      mapEl.classList.add("open");
      if (here) {
        mapScroll.scrollLeft = here.offsetLeft + here.offsetWidth / 2 - mapScroll.clientWidth / 2;
        mapScroll.scrollTop = here.offsetTop + here.offsetHeight / 2 - mapScroll.clientHeight / 2;
        here.focus({ preventScroll: true });
      }
    });
  }

  function closeMap() {
    mapEl.classList.remove("open");
    document.getElementById("world").inert = false;
    setTimeout(() => { if (!isMapOpen()) mapEl.hidden = true; }, 300);
  }

  function mapKeys(e) {
    if (e.key === "Escape" || e.key === "m" || e.key === "M") { e.preventDefault(); closeMap(); document.getElementById("map-open").focus(); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); setZoom(tw * 1.25); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); setZoom(tw / 1.25); }
    else if (e.key === "0") { e.preventDefault(); setZoom(baseTw()); }
  }

  document.getElementById("map-open").addEventListener("click", openMap);
  document.getElementById("map-close").addEventListener("click", closeMap);
  zoomIn.addEventListener("click", () => setZoom(tw * 1.25));
  zoomOut.addEventListener("click", () => setZoom(tw / 1.25));
  zoomReset.addEventListener("click", () => setZoom(baseTw()));

  // Ctrl/⌘ + wheel, and trackpad pinch (which browsers report as ctrl + wheel), zoom around the pointer.
  mapScroll.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r = mapScroll.getBoundingClientRect();
    setZoom(tw * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  // Mouse drag to pan; a drag never counts as a click on a thumbnail.
  let drag = null;
  mapScroll.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, l: mapScroll.scrollLeft, t: mapScroll.scrollTop };
    dragged = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    mapScroll.classList.add("dragging");
    mapScroll.scrollLeft = drag.l - dx;
    mapScroll.scrollTop = drag.t - dy;
  });
  window.addEventListener("pointerup", () => {
    drag = null;
    mapScroll.classList.remove("dragging");
    setTimeout(() => { dragged = false; }, 0);
  });

  // Two-finger pinch on touch screens.
  let pinch = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  mapScroll.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) pinch = { d: dist(e.touches), tw };
  }, { passive: true });
  mapScroll.addEventListener("touchmove", (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const r = mapScroll.getBoundingClientRect();
    const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
    const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
    setZoom(pinch.tw * (dist(e.touches) / pinch.d), cx, cy);
  }, { passive: false });
  mapScroll.addEventListener("touchend", (e) => { if (e.touches.length < 2) pinch = null; });

  window.addEventListener("resize", () => { if (isMapOpen() && builtFor !== innerWidth + "x" + innerHeight) { buildMap(); tw = 0; setZoom(baseTw()); } });

  // Page entry: honour a #hash so links to a section work.
  show(location.hash.slice(1) || "home", { push: false, instant: true });
  if (!location.hash) history.replaceState({ id: "home" }, "", "#home");

  // Viva video link
  const v = document.getElementById("video-link");
  const url = (window.SITE && window.SITE.videoUrl) || "";
  if (url) v.href = url;
  else { v.removeAttribute("href"); v.classList.add("off"); v.textContent = "▶ Viva video: link coming soon"; }

  // Maths (KaTeX, bundled locally)
  if (window.renderMathInElement) {
    renderMathInElement(document.getElementById("thesis-details"), { delimiters: [{left:"$$",right:"$$",display:true},{left:"$",right:"$",display:false}], throwOnError:false });
  }

  // Poems: a grid of cards at the poems panel, then one page per poem unfolding leftwards.
  function buildPoems() {
    const list = window.POEMS || [];
    const grid = document.getElementById("pgrid");
    const home = document.getElementById("poems");
    if (!grid || !list.length) return;
    const n = list.length;
    const r = Math.max(1, Math.floor(Math.sqrt(n)));
    grid.style.setProperty("--cols", Math.ceil(n / r));
    grid.style.setProperty("--rows", r);
    const total = String(n).padStart(2, "0");
    const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const arrowL = '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
    const arrowR = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    home.dataset.left = "poem-" + list[0].id;
    let frag = "";

    list.forEach((p, i) => {
      const id = "poem-" + p.id, num = String(i + 1).padStart(2, "0");
      // Hindi poems number their lines (and the kicker) in Devanagari digits
      const digits = (t) => (p.lang === "hi" ? String(t).replace(/\d/g, (d) => "०१२३४५६७८९"[d]) : String(t));
      const lang = p.lang ? ` lang="${p.lang}"` : "";
      const stanzas = p.text.trim().split(/\n\s*\n/).map((s) => s.split("\n").map((l) => l.trim()));
      const first = stanzas[0][0].replace(/[\s,;:.–—-]+$/, "");

      // grid card
      const card = document.createElement("button");
      card.className = `pcell t-${p.theme}`;
      card.dataset.go = id;
      card.innerHTML = `<span class="pc-n">${num}</span><span class="pc-title"${lang}>${esc(p.title)}</span>` +
        (p.sub ? `<span class="pc-sub">${esc(p.sub)}</span>` : "") +
        `<span class="pc-first"${lang}>${esc(first)}…</span>`;
      grid.appendChild(card);

      // poem page
      let ln = 0;
      const body = stanzas.map((s) => '<div class="stanza">' + s.map((l) => {
        ln++;
        return `<span class="ln"><i aria-hidden="true">${ln % 2 === 0 ? `<b>${digits(ln)}</b>` : ""}</i>${esc(l)}</span>`;
      }).join("") + "</div>").join("");
      const newer = i === 0 ? "poems" : "poem-" + list[i - 1].id;
      const older = i < n - 1 ? "poem-" + list[i + 1].id : null;
      frag += `<section class="panel poem t-${p.theme}" id="${id}" data-x="${-2 - i}" data-y="1" data-right="${newer}"${older ? ` data-left="${older}"` : ""} aria-label="${esc(p.title)}">
  <a class="pill all" data-go="poems" href="#poems">All poems</a>
  ${older ? `<button class="arrow left" data-go="${older}" aria-label="Older poem">${arrowL}</button>` : ""}
  ${i === 0 ? `<button class="arrow right" data-go="poems"><span class="lbl">All poems</span>${arrowR}</button>`
            : `<button class="arrow right" data-go="${newer}" aria-label="Newer poem">${arrowR}</button>`}
  <div class="p-scroll"><article class="verse"${lang}>
    <p class="kicker">Poem ${digits(num)} <span>/ ${digits(total)}</span></p>
    <h2 class="ptitle">${esc(p.title)}</h2>
    ${p.sub ? `<p class="psub" lang="en">${esc(p.sub)}</p>` : ""}
    <div class="lines">${body}</div>
    <p class="fin" aria-hidden="true">~</p>
  </article></div>
</section>`;
    });
    track.insertAdjacentHTML("beforeend", frag);
  }

  // Slide deck
  const caps = [
    "Title: the thesis in one sentence. Learn causal graphs from data, even when some causes are unobserved.",
    "Setup. A DAG assumes you measured every cause. An ADMG adds a double-headed arrow for hidden shared causes. The model is linear Gaussian.",
    "Which graphs we search. Bow-free and ancestral ADMGs: both are identifiable for linear Gaussian data, in the limit of infinite data.",
    "The framework. Sample a point, map it to a graph, fit it with RICF, score it with BIC, and let an optimiser improve the point.",
    "Vec2ADMG. The key contribution: one-step maps from any vector in ℝ^(d²) to a valid graph, with no acyclicity constraint.",
    "The optimisers. PPO (reinforcement learning) and CMA-ES (evolutionary, derivative-free), each with its own tricks for scale.",
    "The opposition and the test bed. GFCI and DCD as baselines, and a random-graph generator for synthetic data.",
    "Real data. On the Sachs protein-signalling network, CMA-ES has the lowest error (SHD 22 vs. 53) and the highest F1.",
    "Synthetic benchmarks, part 1: varying sample size and number of nodes.",
    "Synthetic benchmarks, part 2: varying graph density and the fraction of directed edges.",
    "Conclusions: CMA-ES is the better optimiser, faster than DCD while matching or beating its accuracy. PPO is slow and sample-hungry. Future work follows.",
    "Key references."
  ];
  let i = 0;
  const img = document.getElementById("deck-img"), cap = document.getElementById("deck-cap"), n = document.getElementById("deck-n");
  function slide(k) {
    i = (k + caps.length) % caps.length;
    img.src = `assets/slides/s-${String(i + 1).padStart(2, "0")}.jpg`;
    img.alt = `Slide ${i + 1}`;
    cap.textContent = caps[i];
    n.textContent = `${i + 1} / ${caps.length}`;
  }
  document.getElementById("deck-prev").onclick = () => slide(i - 1);
  document.getElementById("deck-next").onclick = () => slide(i + 1);
  slide(0);
})();
