(function () {
  const GAMES = (window.GAMES = window.GAMES || []);

  const menuEl = document.getElementById("menu");
  const gameEl = document.getElementById("game");
  const gridEl = document.getElementById("gameGrid");
  const stageEl = document.getElementById("gameStage");
  const backBtn = document.getElementById("backBtn");

  let activeCleanup = null;

  function renderMenu() {
    gridEl.innerHTML = "";
    GAMES.forEach((g) => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="icon">${g.icon}</div>
        <div class="title">${g.title}</div>
        <p class="desc">${g.desc}</p>
      `;
      card.addEventListener("click", () => openGame(g));
      gridEl.appendChild(card);
    });
  }

  function openGame(game) {
    if (activeCleanup) { activeCleanup(); activeCleanup = null; }
    stageEl.innerHTML = "";
    menuEl.hidden = true;
    gameEl.hidden = false;
    backBtn.hidden = false;
    window.scrollTo(0, 0);
    game.mount(stageEl);
    const panel = stageEl.firstElementChild;
    if (panel && typeof panel._cleanup === "function") {
      activeCleanup = panel._cleanup;
    }
  }

  function backToMenu() {
    if (activeCleanup) { activeCleanup(); activeCleanup = null; }
    stageEl.innerHTML = "";
    gameEl.hidden = true;
    backBtn.hidden = true;
    menuEl.hidden = false;
  }

  backBtn.addEventListener("click", backToMenu);

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  renderMenu();
})();
