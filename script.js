const STARTER_WORDS = [
  "код",
  "сайт",
  "гра",
  "браузер",
  "скрипт",
  "функція",
  "змінна",
  "кнопка",
  "розробник",
  "алгоритм"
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
  wordDisplay: document.querySelector("#word-display"),
  keyboard: document.querySelector("#keyboard"),
  mistakeCount: document.querySelector("#mistake-count"),
  usedLetters: document.querySelector("#used-letters"),
  statusCard: document.querySelector("#status-card"),
  statusText: document.querySelector("#status-text"),
  newGameButton: document.querySelector("#new-game-button"),
  wordForm: document.querySelector("#word-form"),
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
let activeWord = "";
let guessedLetters = new Set();
let mistakes = 0;
let gameActive = true;

function loadWords() {
  try {
    const savedWords = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    localWords = Array.isArray(savedWords) ? normalizeWordList(savedWords) : [];
  } catch {
    localWords = [];
  }
}

function saveWords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(localWords));
}

function normalizeWordList(words) {
  return [...new Set(
    words
      .map((word) => String(word).trim().toLowerCase())
      .filter((word) => WORD_PATTERN.test(word))
  )];
}

function getAvailableWords() {
  return localWords.length > 0 ? localWords : STARTER_WORDS;
}

function startNewGame() {
  const words = getAvailableWords();
  activeWord = words[Math.floor(Math.random() * words.length)];
  guessedLetters = new Set();
  mistakes = 0;
  gameActive = true;

  elements.statusCard.classList.remove("win", "lose");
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
  const availableWords = getAvailableWords();
  elements.wordCount.textContent = availableWords.length;
  elements.clearWordsButton.disabled = localWords.length === 0;
  elements.wordList.innerHTML = "";

  if (localWords.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-list";
    emptyState.textContent = "Локальна база порожня. Зараз використовується стартовий список.";
    elements.wordList.append(emptyState);
    return;
  }

  localWords.forEach((word) => {
    const item = document.createElement("div");
    item.className = "word-item";

    const label = document.createElement("span");
    label.textContent = word;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Видалити слово ${word}`);
    removeButton.addEventListener("click", () => removeWord(word));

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

function addWord(rawWord) {
  const word = rawWord.trim().toLowerCase();

  if (!word) {
    return { ok: false, message: "Введіть слово." };
  }

  if (!WORD_PATTERN.test(word)) {
    return { ok: false, message: "Дозволені тільки українські літери без пробілів, цифр і символів." };
  }

  if (localWords.includes(word)) {
    return { ok: false, message: "Таке слово вже є в локальній базі." };
  }

  localWords.push(word);
  localWords.sort((a, b) => a.localeCompare(b, "uk"));
  saveWords();
  renderWordsPanel();

  return { ok: true, message: `Слово "${word}" додано.` };
}

function removeWord(word) {
  localWords = localWords.filter((item) => item !== word);
  saveWords();
  renderWordsPanel();

  if (!localWords.includes(activeWord) && !STARTER_WORDS.includes(activeWord)) {
    startNewGame();
  }
}

function clearLocalWords() {
  localWords = [];
  saveWords();
  elements.formMessage.textContent = "Локальну базу очищено. Використовується стартовий список.";
  elements.formMessage.className = "form-message success";
  startNewGame();
}

function setMessage(element, result) {
  element.textContent = result.message;
  element.className = `form-message ${result.ok ? "success" : "error"}`;
}

elements.newGameButton.addEventListener("click", startNewGame);

elements.wordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = addWord(elements.wordInput.value);
  setMessage(elements.formMessage, result);

  if (result.ok) {
    elements.wordInput.value = "";
  }
});

elements.importForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const words = elements.importInput.value.split(/\n+/);
  let added = 0;
  let skipped = 0;

  words.forEach((word) => {
    const result = addWord(word);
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
