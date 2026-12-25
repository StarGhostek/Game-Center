(function () {
  const GAMES = (window.GAMES = window.GAMES || []);

  function mount(stage) {
    const SIZE = 20; // grid cells
    const CELL = 18; // px
    let snake, dir, nextDir, food, score, timer, over;

    const panel = document.createElement("div");
    panel.className = "panel";
    panel.innerHTML = `
      <h2 class="game-title">Wąż</h2>
      <p class="status">Strzałki lub swipe &middot; Wynik: 0</p>
      <canvas class="snake-canvas" width="${SIZE * CELL}" height="${SIZE * CELL}"></canvas>
      <div class="row">
        <button class="btn restart">Nowa gra</button>
      </div>
    `;
    stage.appendChild(panel);

    const canvas = panel.querySelector(".snake-canvas");
    const ctx = canvas.getContext("2d");
    const statusEl = panel.querySelector(".status");
    const restartBtn = panel.querySelector(".restart");

    function reset() {
      snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
      dir = { x: 1, y: 0 };
      nextDir = dir;
      score = 0;
      over = false;
      placeFood();
      statusEl.innerHTML = "Strzałki lub swipe &middot; Wynik: 0";
      if (timer) clearInterval(timer);
      timer = setInterval(tick, 110);
      draw();
    }

    function placeFood() {
      do {
        food = { x: rand(SIZE), y: rand(SIZE) };
      } while (snake.some((s) => s.x === food.x && s.y === food.y));
    }

    function rand(n) { return Math.floor(Math.random() * n); }

    function tick() {
      if (over) return;
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (
        head.x < 0 || head.y < 0 || head.x >= SIZE || head.y >= SIZE ||
        snake.some((s) => s.x === head.x && s.y === head.y)
      ) {
        over = true;
        statusEl.innerHTML = `Koniec gry! Wynik: ${score} &middot; (odśwież aby zagrać)`;
        clearInterval(timer);
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score++;
        statusEl.innerHTML = `Strzałki lub swipe &middot; Wynik: ${score}`;
        placeFood();
      } else {
        snake.pop();
      }
      draw();
    }

    function draw() {
      ctx.fillStyle = "#0b0e1c";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // food
      ctx.fillStyle = "#ff6b6b";
      ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
      // snake
      ctx.fillStyle = "#6c8cff";
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#8aa2ff" : "#6c8cff";
        ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
      });
    }

    function onKey(e) {
      const k = e.key;
      if (k === "ArrowUp" && dir.y === 0) nextDir = { x: 0, y: -1 };
      else if (k === "ArrowDown" && dir.y === 0) nextDir = { x: 0, y: 1 };
      else if (k === "ArrowLeft" && dir.x === 0) nextDir = { x: -1, y: 0 };
      else if (k === "ArrowRight" && dir.x === 0) nextDir = { x: 1, y: 0 };
      else return;
      e.preventDefault();
    }

    // Touch / swipe
    let start = null;
    canvas.addEventListener("touchstart", (e) => {
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    canvas.addEventListener("touchend", (e) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0 && dir.x === 0) nextDir = { x: 1, y: 0 };
        else if (dx < 0 && dir.x === 0) nextDir = { x: -1, y: 0 };
      } else {
        if (dy > 0 && dir.y === 0) nextDir = { x: 0, y: 1 };
        else if (dy < 0 && dir.y === 0) nextDir = { x: 0, y: -1 };
      }
      start = null;
    });

    document.addEventListener("keydown", onKey);
    restartBtn.addEventListener("click", reset);

    reset();

    // cleanup handled by app when leaving (no timers leak because we clear on reset)
    panel._cleanup = () => {
      document.removeEventListener("keydown", onKey);
      if (timer) clearInterval(timer);
    };
  }

  GAMES.push({
    id: "snake",
    title: "Wąż",
    desc: "Zjedz tyle, ile dasz radę",
    icon: "🐍",
    mount,
  });
})();
