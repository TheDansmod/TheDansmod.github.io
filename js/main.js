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
    show(t.dataset.go);
  });

  window.addEventListener("popstate", () => show(location.hash.slice(1) || "home", { push: false }));

  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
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
        return `<span class="ln"><i aria-hidden="true">${ln % 2 === 0 ? `<b>${ln}</b>` : ""}</i>${esc(l)}</span>`;
      }).join("") + "</div>").join("");
      const newer = i === 0 ? "poems" : "poem-" + list[i - 1].id;
      const older = i < n - 1 ? "poem-" + list[i + 1].id : null;
      frag += `<section class="panel poem t-${p.theme}" id="${id}" data-x="${-2 - i}" data-y="1" data-right="${newer}"${older ? ` data-left="${older}"` : ""} aria-label="${esc(p.title)}">
  <a class="pill all" data-go="poems" href="#poems">All poems</a>
  ${older ? `<button class="arrow left" data-go="${older}">${arrowL}<span class="lbl">Older</span></button>` : ""}
  <button class="arrow right" data-go="${newer}"><span class="lbl">${i === 0 ? "All poems" : "Newer"}</span>${arrowR}</button>
  <div class="p-scroll"><article class="verse"${lang}>
    <p class="kicker">Poem ${num} <span>/ ${total}</span></p>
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
