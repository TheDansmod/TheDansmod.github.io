(() => {
  const track = document.getElementById("track");
  const panels = [...document.querySelectorAll(".panel")];
  const byId = Object.fromEntries(panels.map((p) => [p.id, p]));
  let current = null;

  function show(id, { push = true, instant = false } = {}) {
    const p = byId[id] || byId.home;
    id = p.id;
    if (instant) track.style.transition = "none";
    track.style.transform = `translate(${-p.dataset.x * 50}%, ${-p.dataset.y * 33.3333}%)`;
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
