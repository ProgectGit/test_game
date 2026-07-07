const STARTER_ENTRIES = [
  { clue: "Програмний текст", word: "код" },
  { clue: "Вебсторінка або вебпроєкт", word: "сайт" },
  { clue: "Інтерактивна розвага", word: "гра" },
  { clue: "Програма для перегляду сайтів", word: "браузер" },
  { clue: "Файл або код, який виконує дії", word: "скрипт" },
  { clue: "Блок коду з назвою", word: "функція" },
  { clue: "Іменоване місце для даних", word: "змінна" },
  { clue: "Елемент інтерфейсу для натискання", word: "кнопка" },
  { clue: "Людина, яка створює програми", word: "розробник" },
  { clue: "Послідовність кроків для задачі", word: "алгоритм" }
];

const UKRAINIAN_LETTERS = [
  "а", "б", "в", "г", "ґ", "д", "е", "є", "ж", "з", "и", "і",
  "ї", "й", "к", "л", "м", "н", "о", "п", "р", "с", "т", "у",
  "ф", "х", "ц", "ч", "ш", "щ", "ь", "ю", "я"
];

const MAX_MISTAKES = 7;
const STORAGE_KEY = "hangmanWords";
const WORD_PATTERN = /^[а-щьюяєіїґ]+$/u;

const elements = {
  clueText: document.querySelector("#clue-text"),
  wordDisplay: document.querySelector("#word-display"),
  keyboard: document.querySelector("#keyboard"),
  mistakeCount: document.querySelector("#mistake-count"),
  usedLetters: document.querySelector("#used-letters"),
  statusCard: document.querySelector("#status-card"),
  statusText: document.querySelector("#status-text"),
  newGameButton: document.querySelector("#new-game-button"),
  wordForm: document.querySelector("#word-form"),
  clueInput: document.querySelector("#clue-input"),
  wordInput: document.querySelector("#word-input"),
  formMessage: document.querySelector("#form-message"),
  importForm: document.querySelector("#import-form"),
  importInput: document.querySelector("#import-input"),
  importMessage: document.querySelector("#import-message"),
  wordList: document.querySelector("#word-list"),
  wordCount: document.querySelector("#word-count"),
  clearWordsButton: document.querySelector("#clear-words-button"),
  bodyParts: Array.from(document.querySelectorAll(".body"))
};

let localWords = [];
let activeEntry = null;
let activeWord = "";
let guessedLetters = new Set();
let mistakes = 0;
let gameActive = true;

function loadWords() {
  try {
    const storedValue = localStorage.getItem(STORAGE_KEY);

    if (storedValue === null) {
      localWords = normalizeEntryList(STARTER_ENTRIES);
      saveWords();
      return;
    }

    const savedWords = JSON.parse(storedValue);
    localWords = Array.isArray(savedWords) ? normalizeEntryList(savedWords) : [];
  } catch {
    localWords = normalizeEntryList(STARTER_ENTRIES);
    saveWords();
  }
}

function saveWords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(localWords));
}

function normalizeEntryList(entries) {
  const normalized = [];
  const usedWords = new Set();

  entries.forEach((entry) => {
    const nextEntry = normalizeEntry(entry);

    if (nextEntry && !usedWords.has(nextEntry.word)) {
      normalized.push(nextEntry);
      usedWords.add(nextEntry.word);
    }
  });

  return normalized;
}

function normalizeEntry(entry) {
  if (typeof entry === "string") {
    const word = entry.trim().toLowerCase();
    return WORD_PATTERN.test(word) ? { clue: "Слово", word } : null;
  }

  if (!entry || typeof entry !== "object") {
    return null;
  }

  const clue = String(entry.clue || "").trim();
  const word = String(entry.word || "").trim().toLowerCase();

  if (!clue || !WORD_PATTERN.test(word)) {
    return null;
  }

  return { clue, word };
}

function startNewGame() {
  guessedLetters = new Set();
  mistakes = 0;
  elements.statusCard.classList.remove("win", "lose");

  if (localWords.length === 0) {
    activeEntry = null;
    activeWord = "";
    gameActive = false;
    elements.statusText.textContent = "База слів порожня. Додайте запис у форматі опис + слово.";
    renderGame();
    return;
  }

  activeEntry = localWords[Math.floor(Math.random() * localWords.length)];
  activeWord = activeEntry.word;
  gameActive = true;
  elements.statusText.textContent = "Оберіть літеру, щоб почати.";
  renderGame();
}

function renderGame() {
  renderWord();
  renderKeyboard();
  renderMistakes();
  renderWordsPanel();
}

function renderWord() {
  elements.wordDisplay.innerHTML = "";
  elements.clueText.textContent = activeEntry ? activeEntry.clue : "Немає доступних записів";

  if (!activeWord) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-list";
    emptyState.textContent = "Додайте хоча б один запис, щоб почати гру.";
    elements.wordDisplay.append(emptyState);
    return;
  }

  for (const letter of activeWord) {
    const slot = document.createElement("span");
    slot.className = "letter-slot";
    slot.textContent = guessedLetters.has(letter) ? letter : "";
    slot.setAttribute("aria-label", guessedLetters.has(letter) ? letter : "прихована літера");
    elements.wordDisplay.append(slot);
  }
}

function renderKeyboard() {
  elements.keyboard.innerHTML = "";

  UKRAINIAN_LETTERS.forEach((letter) => {
    const button = document.createElement("button");
    button.className = "key-button";
    button.type = "button";
    button.textContent = letter.toUpperCase();
    button.dataset.letter = letter;
    button.disabled = !gameActive || guessedLetters.has(letter);

    if (guessedLetters.has(letter)) {
      button.classList.add(activeWord.includes(letter) ? "correct" : "wrong");
    }

    button.addEventListener("click", () => handleLetter(letter));
    elements.keyboard.append(button);
  });
}

function renderMistakes() {
  elements.mistakeCount.textContent = mistakes;
  elements.usedLetters.textContent = guessedLetters.size
    ? [...guessedLetters].join(", ")
    : "немає";

  elements.bodyParts.forEach((part, index) => {
    part.classList.toggle("visible", index < mistakes);
  });
}

function renderWordsPanel() {
  elements.wordCount.textContent = localWords.length;
  elements.clearWordsButton.disabled = localWords.length === 0;
  elements.wordList.innerHTML = "";

  if (localWords.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-list";
    emptyState.textContent = "База порожня. Додайте записи вручну або імпортуйте їх списком.";
    elements.wordList.append(emptyState);
    return;
  }

  localWords.forEach((entry) => {
    const item = document.createElement("div");
    item.className = "word-item";

    const label = document.createElement("span");
    label.innerHTML = `<strong>${escapeHtml(entry.clue)}</strong><small>${escapeHtml(entry.word)}</small>`;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Видалити слово ${entry.word}`);
    removeButton.addEventListener("click", () => removeWord(entry.word));

    item.append(label, removeButton);
    elements.wordList.append(item);
  });
}

function handleLetter(letter) {
  if (!gameActive || guessedLetters.has(letter)) {
    return;
  }

  guessedLetters.add(letter);

  if (activeWord.includes(letter)) {
    elements.statusText.textContent = "Є така літера.";
  } else {
    mistakes += 1;
    elements.statusText.textContent = "Такої літери немає.";
  }

  checkGameState();
  renderGame();
}

function checkGameState() {
  const isWon = [...activeWord].every((letter) => guessedLetters.has(letter));
  const isLost = mistakes >= MAX_MISTAKES;

  if (isWon) {
    gameActive = false;
    elements.statusCard.classList.add("win");
    elements.statusText.textContent = `Перемога! Слово: ${activeWord}.`;
  }

  if (isLost) {
    gameActive = false;
    elements.statusCard.classList.add("lose");
    elements.statusText.textContent = `Програш. Загадане слово: ${activeWord}.`;
  }
}

function addWord(rawClue, rawWord) {
  const clue = rawClue.trim();
  const word = rawWord.trim().toLowerCase();

  if (!clue) {
    return { ok: false, message: "Введіть опис." };
  }

  if (!word) {
    return { ok: false, message: "Введіть слово." };
  }

  if (!WORD_PATTERN.test(word)) {
    return { ok: false, message: "Дозволені тільки українські літери без пробілів, цифр і символів." };
  }

  if (localWords.some((entry) => entry.word === word)) {
    return { ok: false, message: "Таке слово вже є в локальній базі." };
  }

  const wasEmpty = localWords.length === 0;
  localWords.push({ clue, word });
  localWords.sort((a, b) => a.word.localeCompare(b.word, "uk"));
  saveWords();

  if (wasEmpty) {
    startNewGame();
  } else {
    renderWordsPanel();
  }

  return { ok: true, message: `Запис "${clue} = ${word}" додано.` };
}

function removeWord(word) {
  localWords = localWords.filter((entry) => entry.word !== word);
  saveWords();
  renderWordsPanel();

  if (activeWord === word || localWords.length === 0) {
    startNewGame();
  }
}

function clearLocalWords() {
  localWords = [];
  saveWords();
  elements.formMessage.textContent = "Базу слів очищено.";
  elements.formMessage.className = "form-message success";
  startNewGame();
}

function setMessage(element, result) {
  element.textContent = result.message;
  element.className = `form-message ${result.ok ? "success" : "error"}`;
}

function parseImportLine(line) {
  const parts = line.split(/\s*[=:]\s*/);

  if (parts.length < 2) {
    return null;
  }

  return {
    clue: parts[0],
    word: parts.slice(1).join("=").trim()
  };
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

elements.newGameButton.addEventListener("click", startNewGame);

elements.wordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = addWord(elements.clueInput.value, elements.wordInput.value);
  setMessage(elements.formMessage, result);

  if (result.ok) {
    elements.clueInput.value = "";
    elements.wordInput.value = "";
  }
});

elements.importForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const lines = elements.importInput.value.split(/\n+/);
  let added = 0;
  let skipped = 0;

  lines.forEach((line) => {
    const entry = parseImportLine(line.trim());

    if (!entry) {
      skipped += 1;
      return;
    }

    const result = addWord(entry.clue, entry.word);
    result.ok ? added += 1 : skipped += 1;
  });

  const ok = added > 0;
  setMessage(elements.importMessage, {
    ok,
    message: ok
      ? `Імпортовано: ${added}. Пропущено: ${skipped}.`
      : "Не імпортовано жодного слова. Перевірте формат або дублікати."
  });

  if (ok) {
    elements.importInput.value = "";
  }
});

elements.clearWordsButton.addEventListener("click", clearLocalWords);

loadWords();
startNewGame();
