(function () {
  const GAMES = (window.GAMES = window.GAMES || []);

  const OPTIONS = [
    { id: "rock", icon: "🪨", beats: "scissors" },
    { id: "paper", icon: "📄", beats: "rock" },
    { id: "scissors", icon: "✂️", beats: "paper" },
  ];

  function mount(stage) {
    let score = { you: 0, cpu: 0 };

    const panel = document.createElement("div");
    panel.className = "panel";
    panel.innerHTML = `
      <h2 class="game-title">Papier, kamień, nożyce</h2>
      <p class="status">Wybierz swój ruch</p>
      <div class="rps-result">❔ ⚔️ ❔</div>
      <div class="choices"></div>
      <p class="status score">Ty: 0 &nbsp;·&nbsp; Komputer: 0</p>
      <div class="row"><button class="btn ghost reset">Reset wyniku</button></div>
    `;
    stage.appendChild(panel);

    const resultEl = panel.querySelector(".rps-result");
    const statusEl = panel.querySelector(".status");
    const scoreEl = panel.querySelector(".score");
    const choicesEl = panel.querySelector(".choices");
    const resetBtn = panel.querySelector(".reset");

    OPTIONS.forEach((opt) => {
      const b = document.createElement("button");
      b.className = "choice";
      b.textContent = opt.icon;
      b.title = opt.id;
      b.addEventListener("click", () => play(opt));
      choicesEl.appendChild(b);
    });

    function play(you) {
      const cpu = OPTIONS[Math.floor(Math.random() * OPTIONS.length)];
      let msg;
      if (you.id === cpu.id) {
        msg = "Remis!";
      } else if (you.beats === cpu.id) {
        msg = "Wygrałeś!";
        score.you++;
      } else {
        msg = "Przegrałeś!";
        score.cpu++;
      }
      resultEl.textContent = you.icon + " ⚔️ " + cpu.icon;
      statusEl.textContent = msg;
      scoreEl.innerHTML = `Ty: ${score.you} &nbsp;·&nbsp; Komputer: ${score.cpu}`;
    }

    resetBtn.addEventListener("click", () => {
      score = { you: 0, cpu: 0 };
      resultEl.textContent = "❔ ⚔️ ❔";
      statusEl.textContent = "Wybierz swój ruch";
      scoreEl.innerHTML = `Ty: 0 &nbsp;·&nbsp; Komputer: 0`;
    });
  }

  GAMES.push({
    id: "rps",
    title: "Kamień, papier, nożyce",
    desc: "Graj z komputerem",
    icon: "✌️",
    mount,
  });
})();
