// Part B: Memory matching game with scoring, overtime, and localStorage leaderboard.
const TIME_LIMITS = { 8: 120, 10: 150, 12: 180 };   // seconds
const COLUMNS = { 8: 4, 10: 5, 12: 6 };
const STORAGE_KEY = "csc4370-memory-leaderboard";
const IMAGE_ALT = ["Red circle","Teal square","Orange triangle","Purple diamond","Yellow star","Crimson heart",
  "Blue hexagon","Green cross","Orange ring","Slate crescent","Gold lightning bolt","Green leaf"];

const $ = (id) => document.getElementById(id);
let game = null; // state for the round in progress

// ---------- helpers ----------
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function setStatus(msg, cls) { $("status").textContent = msg; $("status").className = cls || ""; }
function formatScore() { return game.matches * 10 - game.misses * 5 - game.overtime; }
function updateHud() {
  $("score").textContent = formatScore();
  $("matched").textContent = game.matches + "/" + game.pairs;
  $("misses").textContent = game.misses;
}

// ---------- start ----------
function startGame(pairs, memorizeSeconds) {
  stopTimers();
  const ids = shuffle(Array.from({ length: 12 }, (_, i) => i + 1)).slice(0, pairs);
  const deck = shuffle(ids.concat(ids));
  game = { pairs, memorize: memorizeSeconds, limit: TIME_LIMITS[pairs], deck, cards: [],
           matches: 0, misses: 0, overtime: 0, flipped: [], locked: true, phase: "memorize",
           startTime: 0, timerId: null, memId: null, finished: false };
  buildBoard();
  $("setupPanel").hidden = true;
  $("gamePanel").hidden = false;
  $("timerLabel").textContent = "Memorize";
  $("timer").textContent = memorizeSeconds;
  updateHud();
  game.cards.forEach((c) => c.btn.classList.add("up"));          // face-up during memorization
  setStatus("Memorize the cards! They hide in " + memorizeSeconds + " seconds.");
  let left = memorizeSeconds;
  game.memId = setInterval(() => {
    left--;
    $("timer").textContent = left;
    if (left <= 0) { clearInterval(game.memId); beginPlay(); }
  }, 1000);
}

function buildBoard() {
  const table = $("board");
  table.textContent = "";
  const cols = COLUMNS[game.pairs];
  let row;
  game.deck.forEach((imgId, i) => {
    if (i % cols === 0) row = table.insertRow();
    const td = row.insertCell();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card";
    btn.setAttribute("aria-label", "Card " + (i + 1));
    const img = document.createElement("img");
    img.src = "img/img" + imgId + ".svg";
    img.alt = IMAGE_ALT[imgId - 1];
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = i + 1;
    btn.append(img, num);
    btn.addEventListener("click", () => onCardClick(i));
    td.appendChild(btn);
    game.cards.push({ imgId, btn, matched: false });
  });
}

function beginPlay() {
  game.cards.forEach((c) => c.btn.classList.remove("up"));        // flip back to numbered backs
  game.phase = "play";
  game.locked = false;
  game.startTime = Date.now();
  $("timerLabel").textContent = "Time left";
  setStatus("Find the matching pairs.");
  game.timerId = setInterval(tickTimer, 200);
  tickTimer();
}

function tickTimer() {
  const elapsed = (Date.now() - game.startTime) / 1000;
  if (elapsed < game.limit) {
    $("timer").textContent = Math.ceil(game.limit - elapsed);
  } else {
    if (!game.inOvertime) {
      game.inOvertime = true;
      $("timerLabel").textContent = "Overtime (-1 point per second)";
      setStatus("Time's up! Keep going: each full second costs 1 point.", "bad");
    }
    game.overtime = Math.floor(elapsed - game.limit);             // full seconds only
    $("timer").textContent = "+" + game.overtime;
  }
  updateHud();
}

// ---------- play ----------
function onCardClick(i) {
  const card = game && game.cards[i];
  if (!card || game.locked || game.phase !== "play" || card.matched || game.flipped.includes(i)) return;
  card.btn.classList.add("up");
  game.flipped.push(i);
  Sound.click();
  if (game.flipped.length < 2) return;

  const [a, b] = game.flipped;
  if (game.cards[a].imgId === game.cards[b].imgId) {
    [a, b].forEach((k) => { game.cards[k].matched = true; game.cards[k].btn.classList.add("done"); });
    game.matches++;
    game.flipped = [];
    Sound.match();
    updateHud();
    if (game.matches === game.pairs) finishGame();
  } else {
    game.misses++;                                                // one attempt = two mismatched cards
    game.locked = true;
    Sound.miss();
    updateHud();
    setTimeout(() => {
      [a, b].forEach((k) => game.cards[k].btn.classList.remove("up"));
      game.flipped = [];
      game.locked = false;
    }, 800);
  }
}

function stopTimers() {
  if (game) { clearInterval(game.timerId); clearInterval(game.memId); }
}

function finishGame() {
  stopTimers();
  tickTimer();                       // final overtime reading, then freeze
  clearInterval(game.timerId);
  game.finished = true;
  game.phase = "done";
  const score = formatScore();
  updateHud();
  Sound.win();
  setStatus("All pairs matched! Final score: " + score + (game.overtime ? " (includes -" + game.overtime + " overtime)" : ""), "good");
  setTimeout(() => offerLeaderboard(score), 300);   // let the last card paint first
}

// ---------- leaderboard ----------
function loadBoard() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(data)) return data.filter((e) => e && typeof e.name === "string" && Number.isFinite(e.score));
  } catch (e) { /* corrupt or unavailable storage */ }
  return [];
}
function saveBoard(list) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
}
// Order: highest score first; on a tie the earlier entry ranks higher.
function sortBoard(list) {
  return list.sort((x, y) => y.score - x.score || x.time - y.time).slice(0, 5);
}
function qualifies(score) {
  const list = loadBoard();
  return list.length < 5 || score > list[list.length - 1].score; // a tie with 5th place does not displace it
}
function offerLeaderboard(score) {
  if (!qualifies(score)) { setStatus("Final score: " + score + ". Not a top-5 score this time.", "good"); return; }
  const answer = window.prompt("Top-5 score: " + score + "! Enter your name:");
  if (answer === null) { setStatus("Final score: " + score + ". Score not saved (name entry cancelled).", "good"); return; }
  const name = answer.trim().slice(0, 20) || "Anonymous";        // blank name becomes "Anonymous"
  const list = loadBoard();
  list.push({ name, score, time: Date.now() });
  saveBoard(sortBoard(sortBoard(list)));
  renderBoard();
  setStatus("Final score: " + score + ". Saved to the leaderboard as " + name + ".", "good");
}
function renderBoard() {
  const ol = $("leaderboard");
  ol.textContent = "";
  const list = loadBoard();
  if (!list.length) { const li = document.createElement("li"); li.textContent = "No scores yet. Play a game!"; ol.appendChild(li); return; }
  list.forEach((e) => {
    const li = document.createElement("li");
    li.textContent = e.name + " - " + e.score + " pts";           // textContent avoids HTML injection
    ol.appendChild(li);
  });
}

// ---------- wiring ----------
$("setupForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const diff = parseInt(document.querySelector('input[name="difficulty"]:checked').value, 10);
  const pairs = parseInt(document.querySelector('input[name="pairs"]:checked').value, 10);
  startGame(pairs, diff);
});
$("quitBtn").addEventListener("click", () => {
  stopTimers();
  game = null;
  $("gamePanel").hidden = true;
  $("setupPanel").hidden = false;
});
$("clearBtn").addEventListener("click", () => {
  if (window.confirm("Clear all saved scores?")) { saveBoard([]); renderBoard(); }
});
renderBoard();
