// Part A: Number guessing game 
const MAX_GUESSES = 10, MIN = 1, MAX = 100;
let secret, guessesLeft, wins = 0, rounds = 0, history = [];

const form = document.getElementById("guessForm");
const input = document.getElementById("guessInput");
const statusEl = document.getElementById("status");
const historyEl = document.getElementById("history");
const leftEl = document.getElementById("left");
const winsEl = document.getElementById("wins");
const roundsEl = document.getElementById("rounds");
const clockEl = document.getElementById("clock");
const soundBtn = document.getElementById("soundBtn");

function newGame() {
  secret = Math.floor(Math.random() * (MAX - MIN + 1)) + MIN; // 1 - 100 
  guessesLeft = MAX_GUESSES;
  history = [];
  render();
}

function render() {
  leftEl.textContent = guessesLeft;
  winsEl.textContent = wins;
  roundsEl.textContent = rounds;
  historyEl.textContent = history.length ? "Guesses this round: " + history.join(", ") : "";
}

function say(msg, cls) {
  statusEl.textContent = msg;
  statusEl.className = cls || "";
}

// Returns an integer 1 - 100 or null. Invalid input costs no guess.
function readGuess() {
  const raw = input.value.trim();
  if (raw === "") { say("Enter a number first.", "bad"); return null; }
  if (!/^-?\d+$/.test(raw)) { say("Whole numbers only (no decimals or symbols).", "bad"); return null; }
  const n = parseInt(raw, 10);
  if (n < MIN || n > MAX) { say("Pick a number from " + MIN + " to " + MAX + ".", "bad"); return null; }
  return n;
}

form.addEventListener("submit", function (e) {
  e.preventDefault();
  const n = readGuess();
  if (n === null) { Sound.error(); input.focus(); return; }

  guessesLeft--;          // every valid guess counts
  history.push(n);
  input.value = "";

  if (n === secret) {
    wins++; rounds++;
    Sound.win();
    newGame();
    say("Correct! The number was " + n + ". A new game has started.", "good");
  } else if (guessesLeft === 0) {
    rounds++;
    Sound.lose();
    const lost = secret;
    newGame();
    say("Out of guesses! The number was " + lost + ". A new game has started.", "bad");
  } else {
    if (n > secret) { Sound.high(); say(n + " is too high. " + guessesLeft + " guesses left."); }
    else { Sound.low(); say(n + " is too low. " + guessesLeft + " guesses left."); }
    render();
  }
  input.focus();
});

soundBtn.addEventListener("click", function () {
  const on = Sound.toggle();
  soundBtn.textContent = on ? "On" : "Off";
  soundBtn.setAttribute("aria-pressed", String(on));
  if (on) Sound.click();
});

function tick() { clockEl.textContent = new Date().toLocaleTimeString("en-GB"); }
setInterval(tick, 1000);
tick();
newGame();
