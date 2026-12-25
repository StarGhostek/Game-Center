(function () {
  const GAMES = (window.GAMES = window.GAMES || []);

  const EMOJIS = ["🍎", "🍌", "🍇", "🍉", "🍓", "🍒", "🥝", "🍑"];

  function mount(stage) {
    let deck = [];
    let lock = false;
    let matched = 0;

    const panel = document.createElement("div");
    panel.className = "panel";
    panel.innerHTML = `
      <h2 class="game-title">Memory</h2>
      <p class="status">Znajdź pary</p>
      <div class="memory"></div>
      <div class="row"><button class="btn ghost restart">Nowa gra</button></div>
    `;
    stage.appendChild(panel);

    const memEl = panel.querySelector(".memory");
    const statusEl = panel.querySelector(".status");
    const restartBtn = panel.querySelector(".restart");

    function build() {
      const pairs = EMOJIS.slice();
      deck = [...pairs, ...pairs]
        .sort(() => Math.random() - 0.5)
        .map((icon, i) => ({ icon, id: i, matched: false }));
      pending = null;
      lock = false;
      matched = 0;
      statusEl.textContent = "Znajdź pary";
      renderCards();
    }

    // Two-step flip: first pick stored in `pending`
    let pending = null;
    function flip2(card) {
      if (lock || card.matched || card === pending) return;
      if (!pending) {
        pending = card;
        renderCards();
        return;
      }
      // second card
      lock = true;
      const a = pending;
      const b = card;
      pending = null;
      renderCards();
      if (a.icon === b.icon) {
        a.matched = b.matched = true;
        matched += 2;
        setTimeout(() => {
          lock = false;
          renderCards();
          if (matched === deck.length) statusEl.textContent = "Wszystkie pary! 🎉";
        }, 350);
      } else {
        setTimeout(() => {
          lock = false;
          renderCards();
        }, 700);
      }
    }

    function renderCards() {
      memEl.innerHTML = "";
      deck.forEach((card) => {
        const show = card.matched || card === pending;
        const el = document.createElement("div");
        el.className = "mem-card" + (show ? " flipped" : "") + (card.matched ? " matched" : "");
        el.textContent = show ? card.icon : "❔";
        el.addEventListener("click", () => flip2(card));
        memEl.appendChild(el);
      });
    }

    restartBtn.addEventListener("click", build);
    build();
  }

  GAMES.push({
    id: "memory",
    title: "Memory",
    desc: "Znajdź pary",
    icon: "🃏",
    mount,
  });
})();
