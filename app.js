const samplePrompts = [
  "Someone says “are we there yet?”",
  "A snack gets shared",
  "Someone takes a photo",
  "A song everyone knows",
  "We take the scenic route",
  "Someone tells a story",
  "A surprise detour",
  "The group has a laugh",
  "We spot something cute",
  "Someone says “remember when…”",
  "A drink gets spilled",
  "We find a new favorite",
  "A big happy sigh",
  "Someone gets the giggles",
  "A little happy dance",
  "The sun makes an appearance",
  "Someone makes a playlist",
  "A sweet treat appears",
  "We make a new memory",
  "Someone says “one more photo”",
  "A spontaneous singalong",
  "We discover a hidden gem",
  "Someone tells a bad joke",
  "A perfect little moment",
  "Everyone is right where they belong"
];

const boardSizeInput = document.querySelector("#board-size");
const promptsInput = document.querySelector("#prompts");
const grid = document.querySelector("#bingo-grid");
const promptCount = document.querySelector("#prompt-count");
const formMessage = document.querySelector("#form-message");
const copyMessage = document.querySelector("#copy-message");
const clearEmptyButton = document.querySelector("#clear-empty");

function getDefaultState() {
  return {
    rows: 5,
    columns: 5,
    prompts: [...samplePrompts],
    marked: []
  };
}

function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("rows") && !params.has("columns") && !params.has("prompts")) {
    return getDefaultState();
  }

  try {
    const rows = Number(params.get("rows"));
    const columns = Number(params.get("columns"));
    const prompts = JSON.parse(params.get("prompts") || "[]");
    const marked = (params.get("marked") || "")
      .split(",")
      .filter(Boolean)
      .map(Number);

    if (
      !Number.isSafeInteger(rows) || rows < 1 ||
      !Number.isSafeInteger(columns) || columns < 1 ||
      !Array.isArray(prompts) ||
      prompts.some((prompt) => typeof prompt !== "string")
    ) {
      throw new Error("The card link contains invalid settings.");
    }

    const size = Math.max(rows, columns);
    return {
      rows: size,
      columns: size,
      prompts,
      marked: marked.filter((index) =>
        Number.isInteger(index) && index >= 0 && index < size * size
      )
    };
  } catch {
    formMessage.textContent = "This card link could not be read. A new card is ready.";
    return getDefaultState();
  }
}

function getFormState() {
  const size = Number(boardSizeInput.value);
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new Error("Enter a positive whole number of squares per side.");
  }

  return {
    rows: size,
    columns: size,
    prompts: promptsInput.value
      .split(/\r?\n/)
      .map((prompt) => prompt.trim().slice(0, 120)),
    marked: state.marked.filter((index) => index < size * size)
  };
}

function syncUrl(card) {
  const params = new URLSearchParams();
  params.set("rows", String(card.rows));
  params.set("columns", String(card.columns));
  params.set("prompts", JSON.stringify(card.prompts));
  if (card.marked.length) {
    params.set("marked", card.marked.join(","));
  }
  window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
}

function toggleSquare(index) {
  state.marked = state.marked.includes(index)
    ? state.marked.filter((markedIndex) => markedIndex !== index)
    : [...state.marked, index];
  syncUrl(state);
  render(state);
}

function render(card) {
  boardSizeInput.value = String(card.rows);
  updateClearButton();
  grid.replaceChildren();
  grid.style.gridTemplateColumns = `repeat(${card.columns}, minmax(0, 1fr))`;
  const squareCount = card.rows * card.columns;

  for (let index = 0; index < squareCount; index += 1) {
    const square = document.createElement("button");
    const prompt = card.prompts[index] || "";
    const label = prompt || "Add a prompt";
    const marked = card.marked.includes(index);
    square.type = "button";
    square.className = `bingo-square${marked ? " is-marked" : ""}`;
    square.draggable = true;
    square.dataset.index = String(index);
    square.textContent = label;
    square.setAttribute("aria-pressed", String(marked));
    square.setAttribute("aria-label", `${label}${marked ? ", marked" : ""}, drag to rearrange`);
    square.addEventListener("click", () => {
      if (draggedIndex !== null || suppressClickAfterDrag) {
        suppressClickAfterDrag = false;
        return;
      }
      toggleSquare(index);
    });
    square.addEventListener("pointerdown", () => {
      suppressClickAfterDrag = false;
    });
    square.addEventListener("dragstart", (event) => {
      draggedIndex = index;
      suppressClickAfterDrag = true;
      draggedOverDifferentSquare = false;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index));
      square.classList.add("is-dragging");
    });
    square.addEventListener("dragend", (event) => {
      const releaseTarget = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest(".bingo-square");
      if (releaseTarget === square && !draggedOverDifferentSquare) {
        toggleSquare(index);
      }
      draggedIndex = null;
      draggedOverDifferentSquare = false;
      square.classList.remove("is-dragging");
      grid.querySelectorAll(".drop-target").forEach((target) => target.classList.remove("drop-target"));
    });
    square.addEventListener("dragenter", () => {
      if (draggedIndex !== null && draggedIndex !== index) {
        draggedOverDifferentSquare = true;
      }
    });
    square.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      square.classList.add("drop-target");
    });
    square.addEventListener("dragleave", () => square.classList.remove("drop-target"));
    square.addEventListener("drop", (event) => {
      event.preventDefault();
      square.classList.remove("drop-target");
      const fromIndex = Number(event.dataTransfer.getData("text/plain"));
      movePrompt(fromIndex, index);
    });
    grid.append(square);
  }

  const filled = card.prompts.filter((prompt) => prompt.trim().length > 0).length;
  const isComplete = filled === squareCount;
  promptCount.classList.toggle("is-invalid", !isComplete);
  promptCount.textContent = isComplete
    ? `${filled} of ${squareCount} squares filled`
    : `${filled} prompts entered · exactly ${squareCount} needed`;
}

function updateClearButton() {
  const lines = promptsInput.value.split(/\r?\n/);
  clearEmptyButton.disabled = promptsInput.value.length === 0 ||
    !lines.some((line) => line.trim().length === 0);
}

function movePrompt(fromIndex, toIndex) {
  if (!Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex >= state.rows * state.columns || fromIndex === toIndex) {
    return;
  }

  const prompts = [...state.prompts];
  while (prompts.length < state.rows * state.columns) {
    prompts.push("");
  }
  const [movedPrompt] = prompts.splice(fromIndex, 1);
  prompts.splice(toIndex, 0, movedPrompt);

  state = {
    ...state,
    prompts,
    marked: state.marked.map((index) => {
      if (index === fromIndex) return toIndex;
      if (fromIndex < toIndex && index > fromIndex && index <= toIndex) return index - 1;
      if (fromIndex > toIndex && index >= toIndex && index < fromIndex) return index + 1;
      return index;
    })
  };
  promptsInput.value = state.prompts.join("\n");
  syncUrl(state);
  render(state);
}

function updateFromInputs() {
  updateClearButton();
  formMessage.textContent = "";
  try {
    state = getFormState();
    syncUrl(state);
    render(state);
  } catch (error) {
    formMessage.textContent = error.message;
  }
}

function clearEmptyLines() {
  formMessage.textContent = "";
  try {
    const current = getFormState();
    const prompts = [];
    const newIndexByOld = new Map();
    current.prompts.forEach((prompt, index) => {
      if (prompt.length > 0) {
        newIndexByOld.set(index, prompts.length);
        prompts.push(prompt);
      }
    });

    state = {
      ...current,
      prompts,
      marked: current.marked
        .filter((index) => newIndexByOld.has(index))
        .map((index) => newIndexByOld.get(index))
    };
    promptsInput.value = prompts.join("\n");
    syncUrl(state);
    render(state);
  } catch (error) {
    formMessage.textContent = error.message;
  }
}

function setTheme(theme, save = true) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  const toggle = document.querySelector("#theme-toggle");
  toggle.setAttribute("aria-pressed", String(isDark));
  toggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  document.querySelector("#theme-icon").textContent = isDark ? "☼" : "◐";
  document.querySelector('meta[name="theme-color"]').content = isDark ? "#151515" : "#f3f3f3";
  if (save) {
    localStorage.setItem("bingo-theme", theme);
  }
}

let draggedIndex = null;
let suppressClickAfterDrag = false;
let draggedOverDifferentSquare = false;
let state = readStateFromUrl();
boardSizeInput.value = String(state.rows);
promptsInput.value = state.prompts.join("\n");
render(state);

for (const input of [boardSizeInput, promptsInput]) {
  input.addEventListener("input", updateFromInputs);
}

clearEmptyButton.addEventListener("click", clearEmptyLines);

document.querySelector("#shuffle").addEventListener("click", () => {
  const squareCount = state.rows * state.columns;
  const prompts = [...state.prompts];
  while (prompts.length < squareCount) {
    prompts.push("");
  }
  const boardPrompts = prompts.slice(0, squareCount);
  for (let index = boardPrompts.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [boardPrompts[index], boardPrompts[swapIndex]] = [boardPrompts[swapIndex], boardPrompts[index]];
  }
  state = { ...state, prompts: [...boardPrompts, ...prompts.slice(squareCount)], marked: [] };
  promptsInput.value = state.prompts.join("\n");
  syncUrl(state);
  render(state);
});

document.querySelector("#theme-toggle").addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
});

setTheme(localStorage.getItem("bingo-theme") === "dark" ? "dark" : "light", false);

document.querySelector("#copy-link").addEventListener("click", async () => {
  copyMessage.textContent = "";
  try {
    await navigator.clipboard.writeText(window.location.href);
    copyMessage.textContent = "Link copied!";
  } catch {
    copyMessage.textContent = "Copy isn't available here. Copy the address bar link instead.";
  }
});
