(function () {
  const GAMES = (window.GAMES = window.GAMES || []);

  function mount(stage) {
    let board = Array(9).fill("");
    let turn = "X";
    let over = false;

    const panel = document.createElement("div");
    panel.className = "panel";
    panel.innerHTML = `
      <h2 class="game-title">Kółko i krzyżyk</h2>
      <p class="status">Ruch: X</p>
      <div class="board"></div>
      <div class="row"><button class="btn ghost restart">Nowa gra</button></div>
    `;
    stage.appendChild(panel);

    const boardEl = panel.querySelector(".board");
    const statusEl = panel.querySelector(".status");
    const restartBtn = panel.querySelector(".restart");

    function render() {
      boardEl.innerHTML = "";
      board.forEach((v, i) => {
        const c = document.createElement("div");
        c.className = "cell " + (v ? v.toLowerCase() : "");
        c.textContent = v;
        c.addEventListener("click", () => play(i));
        boardEl.appendChild(c);
      });
    }

    function play(i) {
      if (over || board[i]) return;
      board[i] = turn;
      const win = checkWin();
      if (win) {
        over = true;
        statusEl.textContent = "Wygrał: " + turn + " 🎉";
        render();
        return;
      }
      if (board.every((x) => x)) {
        over = true;
        statusEl.textContent = "Remis!";
        render();
        return;
      }
      turn = turn === "X" ? "O" : "X";
      statusEl.textContent = "Ruch: " + turn;
      render();
    }

    function checkWin() {
      const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6],
      ];
      return lines.some(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
    }

    restartBtn.addEventListener("click", () => {
      board = Array(9).fill("");
      turn = "X";
      over = false;
      statusEl.textContent = "Ruch: X";
      render();
    });

    render();
  }

  GAMES.push({
    id: "tictactoe",
    title: "Kółko i krzyżyk",
    desc: "Trzy w rzędzie",
    icon: "⭕",
    mount,
  });
})();
