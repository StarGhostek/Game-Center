/* PAJEK GAMER – FAN UNIVERSE · logika strony */
(function () {
  "use strict";
  const D = window.PAJEK;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const LS = {
    get(k, def) { try { const v = localStorage.getItem("pajek_" + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem("pajek_" + k, JSON.stringify(v)); } catch (e) {} },
  };

  function plViews(n) {
    if (n === 1) return "1 wyświetlenie";
    const r10 = n % 10, r100 = n % 100;
    if (r10 >= 2 && r10 <= 4 && !(r100 >= 12 && r100 <= 14)) return n + " wyświetlenia";
    return n + " wyświetleń";
  }
  function copyText(txt, msg) {
    const done = () => toast(msg || "Skopiowano! 🐾");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, () => fallbackCopy(txt, done));
    } else fallbackCopy(txt, done);
  }
  function fallbackCopy(txt, done) {
    const ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    ta.remove(); done();
  }
  let toastTimer = null;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }
  function pawRain() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let i = 0; i < 26; i++) {
      const s = document.createElement("span");
      s.className = "paw-fall"; s.textContent = "🐾";
      s.style.left = (Math.random() * 96) + "vw";
      s.style.fontSize = (18 + Math.random() * 22) + "px";
      s.style.animationDuration = (2.2 + Math.random() * 1.8) + "s";
      s.style.animationDelay = (Math.random() * 0.7) + "s";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 4800);
    }
  }

  /* ── Router sekcji ── */
  const PAGES = { home: "page-home", poradniki: "page-poradniki", merch: "page-merch", encyklopedia: "page-encyklopedia", filmy: "page-filmy", wspolpraca: "page-wspolpraca", galeria: "page-galeria", spolecznosc: "page-spolecznosc", quiz: "page-quiz" };
  const HASH2PAGE = { strona: "home", poradniki: "poradniki", merch: "merch", encyklopedia: "encyklopedia", filmy: "filmy", wspolpraca: "wspolpraca", galeria: "galeria", spolecznosc: "spolecznosc", quiz: "quiz" };
  let currentPage = "home";
  function navigate(page) {
    if (!PAGES[page]) page = "home";
    currentPage = page;
    Object.entries(PAGES).forEach(([name, id]) => { document.getElementById(id).hidden = name !== page; });
    $$(".mainnav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === page));
    $("#mainNav").classList.remove("open");
    $("#burgerBtn").setAttribute("aria-expanded", "false");
    window.scrollTo({ top: 0 });
  }
  function routeFromHash() {
    const h = decodeURIComponent(location.hash.replace("#", "")).split("?")[0];
    navigate(HASH2PAGE[h] || "home");
  }
  window.addEventListener("hashchange", routeFromHash);
  $("#burgerBtn").addEventListener("click", () => {
    const nav = $("#mainNav");
    const open = nav.classList.toggle("open");
    $("#burgerBtn").setAttribute("aria-expanded", String(open));
  });

  /* ── Karty filmów ── */
  function filmCard(v) {
    return `<button type="button" class="film-card" data-video="${v.id}" aria-label="Odtwórz: ${v.t}">
      <span class="thumb-wrap">
        <img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="Miniaturka: ${v.t}" loading="lazy">
        <span class="thumb-play">▶</span>
        <span class="dur-badge">${v.dur}</span>
      </span>
      <span class="film-body">
        <span class="film-cat">${D.CATS[v.cat]}</span>
        <span class="film-title">${v.t}</span>
        <span class="film-meta">👁️ ${plViews(v.views)}</span>
      </span>
    </button>`;
  }
  function renderFilmsInto(el, list) { el.innerHTML = list.map(filmCard).join(""); }

  /* Modal filmu */
  const videoModal = $("#videoModal"), videoFrame = $("#videoFrame");
  function openVideo(id) {
    const v = D.VIDEOS.find((x) => x.id === id);
    if (!v) return;
    $("#videoTitle").textContent = v.t;
    $("#videoExternal").href = "https://www.youtube.com/watch?v=" + id;
    videoFrame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    videoModal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeVideo() {
    videoModal.hidden = true;
    videoFrame.src = "";
    document.body.style.overflow = "";
  }
  $$("[data-close-video]").forEach((el) => el.addEventListener("click", closeVideo));

  document.addEventListener("click", (e) => {
    const card = e.target.closest("[data-video]");
    if (card) openVideo(card.dataset.video);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeVideo(); closeProduct(); closeLightbox(); }
  });

  /* ── Strona główna ── */
  $("#statFilms").textContent = D.VIDEOS.length;
  renderFilmsInto($("#homeLatest"), D.VIDEOS.slice(0, 6));
  $("#homePhrases").innerHTML = D.ENCYCLOPEDIA.slice(0, 4).map((e) =>
    `<a class="phrase-chip" href="#encyklopedia" data-nav="encyklopedia">${e.emoji} ${e.name}</a>`).join("");
  const TILES = [
    ["poradniki", "🎓", "Poradniki"], ["merch", "🛍️", "Merch"], ["encyklopedia", "📚", "Encyklopedia"],
    ["filmy", "🎬", "Filmy"], ["wspolpraca", "🤝", "Współpraca"], ["galeria", "🖼️", "Galeria"], ["spolecznosc", "👥", "Społeczność"], ["quiz", "🧠", "Quiz"],
  ];
  $("#homeTiles").innerHTML = TILES.map(([p, emoji, label]) =>
    `<a class="tile" href="#${p === "spolecznosc" ? "spolecznosc" : p}" data-nav="${p}"><span class="tile-emoji">${emoji}</span><b>${label}</b></a>`).join("");

  /* Cytat dnia (losowanie z daty) + generator */
  function daySeed() {
    const s = new Date().toISOString().slice(0, 10);
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  let currentQuote = D.PHRASES[daySeed() % D.PHRASES.length];
  $("#quoteOfDay").textContent = "„" + currentQuote + "”";
  $("#quoteCopyBtn").addEventListener("click", () => copyText(currentQuote));
  $("#genBtn").addEventListener("click", () => {
    let p;
    do { p = D.PHRASES[Math.floor(Math.random() * D.PHRASES.length)]; } while (p === currentQuote && D.PHRASES.length > 1);
    currentQuote = p;
    $("#quoteOfDay").textContent = "„" + p + "”";
    $("#genOutput").textContent = "🎲 " + p;
  });

  /* Licznik SUCIE */
  let sucies = LS.get("sucie", 0);
  function renderSucies() { $("#sucieCount").textContent = sucies; }
  renderSucies();
  $("#sucieBtn").addEventListener("click", () => {
    sucies++; LS.set("sucie", sucies); renderSucies();
    const msg = $("#sucieMsg");
    if (sucies === 34) { msg.textContent = "🎉 34! Magiczna liczba osiągnięta!"; pawRain(); }
    else if (sucies === 100) msg.textContent = "🏆 100 SUCIE! Jesteś maszyną do sucies!";
    else if (sucies > 0 && sucies % 34 === 0) msg.textContent = "🐾 " + sucies + " — to już " + (sucies / 34) + "×34!";
    else if (sucies === 1) msg.textContent = "Pierwsze SUCIE! Łapka jest dumna.";
    else msg.textContent = "";
  });

  /* Easter egg: klikaj łapkę */
  let pawClicks = 0;
  $("#heroAvatar").addEventListener("click", () => {
    pawClicks++;
    if (pawClicks === 5) { pawRain(); toast("🐾 Łapka aktywowana! Jesteś prawdziwym fanem!"); pawClicks = 0; }
    else if (pawClicks > 1) toast("🐾 Jeszcze " + (5 - pawClicks) + "× i łapka wybuchnie radością…");
  });

  /* Easter egg: kod Konami */
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"];
  let konamiIdx = 0;
  document.addEventListener("keydown", (e) => {
    konamiIdx = e.key === KONAMI[konamiIdx] ? konamiIdx + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (konamiIdx === KONAMI.length) {
      konamiIdx = 0;
      document.body.classList.add("party");
      pawRain();
      toast("🎉 TRYB SUCIE AKTYWOWANY! 🎉");
      setTimeout(() => document.body.classList.remove("party"), 8000);
    }
  });

  /* ── Filmy: filtry i wyszukiwanie ── */
  let filmCat = "", filmQuery = "";
  const filmCatsEl = $("#filmCats");
  function renderFilmCats() {
    const all = [{ k: "", l: "Wszystkie" }].concat(Object.entries(D.CATS).map(([k, l]) => ({ k, l })));
    filmCatsEl.innerHTML = all.map((c) =>
      `<button type="button" class="chip${filmCat === c.k ? " active" : ""}" data-filmcat="${c.k}">${c.l}</button>`).join("");
  }
  function renderAllFilms() {
    const q = filmQuery.trim().toLowerCase();
    const list = D.VIDEOS.filter((v) => (!filmCat || v.cat === filmCat) && (!q || v.t.toLowerCase().includes(q)));
    renderFilmsInto($("#filmsGrid"), list);
    $("#filmEmpty").hidden = list.length > 0;
  }
  renderFilmCats();
  renderAllFilms();
  renderFilmsInto($("#featuredRow"), D.FEATURED.map((id) => D.VIDEOS.find((v) => v.id === id)).filter(Boolean));
  filmCatsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-filmcat]"); if (!b) return;
    filmCat = b.dataset.filmcat; renderFilmCats(); renderAllFilms();
  });
  $("#filmSearch").addEventListener("input", (e) => { filmQuery = e.target.value; renderAllFilms(); });

  /* ── Encyklopedia ── */
  const encCatSel = $("#encCat");
  [...new Set(D.ENCYCLOPEDIA.map((e) => e.cat))].forEach((c) => {
    const o = document.createElement("option"); o.value = c; o.textContent = c; encCatSel.appendChild(o);
  });
  function renderEnc() {
    const q = $("#encSearch").value.trim().toLowerCase();
    const cat = encCatSel.value;
    const sort = $("#encSort").value;
    let list = D.ENCYCLOPEDIA.map((e, idx) => ({ e, idx })).filter(({ e }) =>
      (!cat || e.cat === cat) &&
      (!q || (e.name + " " + e.meaning + " " + e.example).toLowerCase().includes(q)));
    if (sort === "az") list = [...list].sort((a, b) => a.e.name.localeCompare(b.e.name, "pl"));
    if (sort === "za") list = [...list].sort((a, b) => b.e.name.localeCompare(a.e.name, "pl"));
    $("#encGrid").innerHTML = list.map(({ e, idx }) => `
      <article class="enc-card">
        <div class="enc-head"><span class="enc-emoji">${e.emoji}</span>
          <div><h3>${e.name}</h3><span class="enc-cat">${e.cat}</span></div></div>
        <p>${e.meaning}</p>
        <p class="enc-example">💬 ${e.example}</p>
        <p class="enc-origin">🔎 ${e.origin}</p>
        <button type="button" class="btn btn-small enc-copy" data-copy-enc="${idx}">📋 Kopiuj hasło</button>
      </article>`).join("");
    $("#encEmpty").hidden = list.length > 0;
    $$("#encGrid [data-copy-enc]").forEach((b) => b.addEventListener("click", () => {
      const e = D.ENCYCLOPEDIA[Number(b.dataset.copyEnc)];
      copyText(e.name + " — " + e.meaning);
    }));
  }
  ["input", "change"].forEach((ev) => {
    $("#encSearch").addEventListener(ev, renderEnc);
    encCatSel.addEventListener(ev, renderEnc);
    $("#encSort").addEventListener(ev, renderEnc);
  });
  renderEnc();

  /* ── Poradniki ── */
  function renderGuides() {
    $("#guidesGrid").innerHTML = D.GUIDES.map((g) => `
      <button type="button" class="guide-card" data-guide="${g.id}">
        <span class="g-emoji">${g.emoji}</span><h3>${g.title}</h3><p>${g.teaser}</p>
        <span class="g-link">Czytaj poradnik →</span>
      </button>`).join("");
  }
  renderGuides();
  $("#guidesGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-guide]"); if (!b) return;
    const g = D.GUIDES.find((x) => x.id === b.dataset.guide); if (!g) return;
    $("#guidesList").hidden = true;
    const art = $("#guideArticle"); art.hidden = false;
    $("#guideContent").innerHTML = `
      <h3>${g.emoji} ${g.title}</h3>
      ${g.body.map((p) => `<p>${p}</p>`).join("")}
      <div class="tip-box">🐾 <b>Pajkowy tip:</b> ${g.tip}</div>`;
    art.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#guideBack").addEventListener("click", () => {
    $("#guideArticle").hidden = true;
    $("#guidesList").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ── Merch ── */
  $("#merchGrid").innerHTML = D.MERCH.map((m) => `
    <article class="merch-card">
      <div class="merch-art" style="background:${m.art}">${m.img ? `<img src="${m.img}" alt="${m.name}">` : `<span>${m.emoji}</span>`}
        ${m.tag ? `<span class="merch-tag">${m.tag}</span>` : ""}</div>
      <div class="merch-body">
        <h3>${m.name}</h3><p>${m.desc}</p>
        <span class="merch-price">${m.price}</span>
        <button type="button" class="btn btn-small" data-product="${m.id}">Zobacz produkt</button>
      </div>
    </article>`).join("");
  const productModal = $("#productModal");
  function closeProduct() { productModal.hidden = true; document.body.style.overflow = ""; }
  $$("[data-close-product]").forEach((el) => el.addEventListener("click", closeProduct));
  $("#merchGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-product]"); if (!b) return;
    const m = D.MERCH.find((x) => x.id === b.dataset.product); if (!m) return;
    $("#productContent").innerHTML = `
      <div class="product-big-art" style="background:${m.art}">${m.img ? `<img src="${m.img}" alt="${m.name}">` : `<span>${m.emoji}</span>`}</div>
      <h3 style="margin-right:0">${m.name}</h3>
      <p><span class="merch-price">${m.price}</span></p>
      <p class="product-desc">${m.desc}</p>
      <div class="demo-note">⚠️ <b>Sklep demonstracyjny.</b> To wizualizacja fanowska — produkt nie jest oficjalnym merchem Pajka Gamera i nie da się go tu kupić.</div>
      <button type="button" class="btn" id="fakeBuyBtn">🐾 Chcę kupić!</button>`;
    productModal.hidden = false;
    document.body.style.overflow = "hidden";
    $("#fakeBuyBtn").addEventListener("click", (ev) => {
      ev.currentTarget.classList.remove("shake"); void ev.currentTarget.offsetWidth;
      ev.currentTarget.classList.add("shake");
      toast("To tylko demo! Prawdziwy merch? Na razie łapka 🐾");
    });
  });

  /* ── Galeria + lightbox ── */
  const GALLERY = [
    { img: "assets/pajek_avatar.jpg", title: "🐾 Awatar kanału Pajek Gamer", cat: "inne", link: "https://www.youtube.com/@pajekgamer" },
    ...D.VIDEOS.map((v) => ({ img: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, title: v.t, cat: v.cat, video: v.id })),
  ];
  let galCat = "";
  function renderGalCats() {
    const all = [{ k: "", l: "Wszystkie" }].concat(Object.entries(D.CATS).map(([k, l]) => ({ k, l })));
    $("#galCats").innerHTML = all.map((c) =>
      `<button type="button" class="chip${galCat === c.k ? " active" : ""}" data-galcat="${c.k}">${c.l}</button>`).join("");
  }
  function renderGallery() {
    const list = GALLERY.filter((g) => !galCat || g.cat === galCat);
    $("#galleryGrid").innerHTML = list.map((g) =>
      `<button type="button" class="gal-item" data-galimg="${encodeURIComponent(g.img)}" data-galtitle="${encodeURIComponent(g.title)}" data-galvid="${g.video || ""}" data-galorig="${g.link || ""}">
        <img src="${g.img}" alt="${g.title}" loading="lazy"><span class="gal-cap">${g.title}</span>
      </button>`).join("");
  }
  renderGalCats(); renderGallery();
  $("#galCats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-galcat]"); if (!b) return;
    galCat = b.dataset.galcat; renderGalCats(); renderGallery();
  });
  const lightbox = $("#lightbox");
  function closeLightbox() { lightbox.hidden = true; document.body.style.overflow = ""; }
  $$("[data-close-light]").forEach((el) => el.addEventListener("click", closeLightbox));
  $("#galleryGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-galimg]"); if (!b) return;
    $("#lightImg").src = decodeURIComponent(b.dataset.galimg);
    $("#lightImg").alt = decodeURIComponent(b.dataset.galtitle);
    $("#lightTitle").textContent = decodeURIComponent(b.dataset.galtitle);
    const link = $("#lightLink");
    if (b.dataset.galvid) {
      link.textContent = "▶ Odtwórz film";
      link.onclick = (ev) => { ev.preventDefault(); closeLightbox(); openVideo(b.dataset.galvid); };
      link.href = "https://www.youtube.com/watch?v=" + b.dataset.galvid;
    } else {
      link.textContent = "Kanał Pajka na YouTube ↗";
      link.onclick = null;
      link.href = b.dataset.galorig || "https://www.youtube.com/@pajekgamer";
    }
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  });

  /* ── Społeczność: głosowania ── */
  function renderPoll(elId, key, options) {
    const el = $("#" + elId);
    const myVote = LS.get(key, null);
    const total = options.reduce((s, o) => s + o.votes, 0) + (myVote !== null ? 1 : 0);
    el.innerHTML = options.map((o, i) => {
      const votes = o.votes + (myVote === i ? 1 : 0);
      const pct = Math.round((votes / total) * 100);
      if (myVote === null) {
        return `<button type="button" class="poll-opt" data-poll="${key}" data-idx="${i}"><span>${o.label}</span></button>`;
      }
      return `<div class="poll-opt" style="cursor:default"><span class="bar" style="width:${pct}%"></span><span>${o.label}${myVote === i ? " ✔️" : ""}</span><b>${pct}%</b></div>`;
    }).join("") + (myVote !== null ? `<p class="poll-note">Głos zapisany w tej przeglądarce. Dzięki! 🐾</p>` : "");
  }
  const POLL_PHRASES = [
    { label: "🐾 Sucie", votes: 412 }, { label: "3️⃣4️⃣ Liczba 34", votes: 287 },
    { label: "📜 Zasada", votes: 154 }, { label: "🦊 Słodki Lis", votes: 198 },
  ];
  const POLL_SERIES = [
    { label: "🚩 Expedition Antarctica", votes: 356 }, { label: "🏍️ Kładomotorowcy", votes: 289 },
    { label: "👵 Road to Gramby's", votes: 203 }, { label: "⛏️ Minecraft challenge", votes: 167 },
  ];
  renderPoll("pollPhrases", "poll_phrases", POLL_PHRASES);
  renderPoll("pollSeries", "poll_series", POLL_SERIES);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-poll]"); if (!b) return;
    LS.set(b.dataset.poll, Number(b.dataset.idx));
    renderPoll("pollPhrases", "poll_phrases", POLL_PHRASES);
    renderPoll("pollSeries", "poll_series", POLL_SERIES);
    toast("🗳️ Głos oddany! SUCIE!");
  });

  /* Społeczność: propozycje haseł */
  function renderProposals() {
    const list = LS.get("proposals", []);
    $("#proposalsList").innerHTML = list.length
      ? list.map((p, i) => `<li><span>💬 <b>${p.text}</b><small>— ${p.nick}</small></span><button type="button" class="prop-del" data-prop-del="${i}" aria-label="Usuń propozycję">✕</button></li>`).join("")
      : `<li><span>🐾 Brak propozycji — bądź pierwszy!</span></li>`;
  }
  renderProposals();
  $("#proposeForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nick = $("#propNick").value.trim(), text = $("#propText").value.trim();
    if (!nick || !text) return;
    const list = LS.get("proposals", []);
    list.unshift({ nick, text });
    LS.set("proposals", list);
    e.target.reset();
    renderProposals();
    toast("💡 Propozycja dodana! Łapka dziękuje.");
  });
  $("#proposalsList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-prop-del]"); if (!b) return;
    const list = LS.get("proposals", []);
    list.splice(Number(b.dataset.propDel), 1);
    LS.set("proposals", list);
    renderProposals();
  });

  /* Społeczność: fanarty */
  function renderFanarts() {
    const list = LS.get("fanarts", []);
    $("#fanartGrid").innerHTML = list.map((f) => `<img src="${f}" alt="Fanart społeczności" data-fanart>`).join("");
  }
  renderFanarts();
  $("#fanartInput").addEventListener("change", (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const list = LS.get("fanarts", []);
      list.unshift(String(reader.result));
      try { LS.set("fanarts", list); }
      catch (err) { toast("⚠️ Za duży obrazek dla przeglądarki — spróbuj mniejszy."); return; }
      renderFanarts();
      toast("🎨 Fanart dodany! Świetna robota!");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });
  $("#fanartGrid").addEventListener("click", (e) => {
    const img = e.target.closest("[data-fanart]"); if (!img) return;
    $("#lightImg").src = img.src;
    $("#lightImg").alt = "Fanart społeczności";
    $("#lightTitle").textContent = "🎨 Fanart społeczności";
    const link = $("#lightLink");
    link.textContent = "Kanał Pajka ↗"; link.onclick = null;
    link.href = "https://www.youtube.com/@pajekgamer";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  });

  /* ── Współpraca ── */
  (function renderCollabs() {
    const el = $("#collabGrid");
    if (!el || !D.COLLABS) return;
    el.innerHTML = D.COLLABS.map((c) => {
      const films = c.videos.map((id) => D.VIDEOS.find((v) => v.id === id)).filter(Boolean);
      return `<article class="card collab-card">
        ${c.img ? `<img class="collab-banner" src="${c.img}" alt="Zdjęcie: ${c.name}">` : ""}
        <div class="collab-head"><span class="collab-ava" style="background:${c.art}">${c.emoji}</span>
          <div><h3>${c.name}</h3><span class="collab-role">${c.role}</span></div></div>
        <p class="collab-desc">${c.desc}</p>
        <h4 class="collab-films-title">🎬 Filmy z nim</h4>
        <div class="collab-films">${films.map((v) => `<button type="button" class="collab-film" data-video="${v.id}"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy"><span>${v.t}</span></button>`).join("")}</div>
      </article>`;
    }).join("");
  })();

  /* ── Quiz ── */
  let quizIdx = 0, quizScore = 0, quizLock = false;
  function quizBestText() {
    const best = LS.get("quiz_best", null);
    $("#quizBest").textContent = best === null ? "" : "🏆 Twój rekord: " + best + "/" + D.QUIZ.length;
  }
  function startQuiz() {
    quizIdx = 0; quizScore = 0; quizLock = false;
    renderQuizQ();
  }
  function renderQuizQ() {
    const q = D.QUIZ[quizIdx];
    quizLock = false;
    $("#quizBox").innerHTML = `
      <p class="quiz-progress">Pytanie ${quizIdx + 1} / ${D.QUIZ.length} · Punkty: ${quizScore}</p>
      <p class="quiz-q">${q.q}</p>
      ${q.opts.map((o, i) => `<button type="button" class="quiz-opt" data-ans="${i}">${"ABCD"[i]}. ${o}</button>`).join("")}`;
  }
  function finishQuiz() {
    const total = D.QUIZ.length;
    let rank;
    if (quizScore === total) rank = "Prawdziwy Pajek 🐾👑";
    else if (quizScore >= 6) rank = "Superfan Pajka ⭐";
    else if (quizScore >= 4) rank = "Fan z łapką 🐾";
    else rank = "Świeżak — czas poznać kanał! 🎬";
    const best = LS.get("quiz_best", null);
    if (best === null || quizScore > best) LS.set("quiz_best", quizScore);
    $("#quizBox").innerHTML = `
      <p class="quiz-result-rank">${rank}</p>
      <p class="quiz-result-score">Wynik: ${quizScore}/${total}</p>
      <p><button type="button" class="btn" id="quizAgain">🔁 Zagraj ponownie</button>
      <a class="btn btn-ghost" href="https://www.youtube.com/@pajekgamer" target="_blank" rel="noopener">Kanał Pajka ↗</a></p>`;
    $("#quizAgain").addEventListener("click", startQuiz);
    quizBestText();
    if (quizScore >= 6) pawRain();
  }
  $("#quizBox").addEventListener("click", (e) => {
    if (e.target.id === "quizStart") { startQuiz(); return; }
    const b = e.target.closest("[data-ans]");
    if (!b || quizLock) return;
    quizLock = true;
    const q = D.QUIZ[quizIdx];
    const chosen = Number(b.dataset.ans);
    $$("#quizBox .quiz-opt").forEach((el, i) => {
      el.disabled = true;
      if (i === q.a) el.classList.add("correct");
      else if (i === chosen) el.classList.add("wrong");
    });
    if (chosen === q.a) quizScore++;
    setTimeout(() => {
      quizIdx++;
      if (quizIdx >= D.QUIZ.length) finishQuiz(); else renderQuizQ();
    }, 1100);
  });
  quizBestText();

  /* ── Init routingu ── */
  routeFromHash();
})();
