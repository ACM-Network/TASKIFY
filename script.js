const KEY = "taskify.tasks.v1";
const CATEGORIES = ["Work", "Study", "Personal", "Other"];
const $ = s => document.querySelector(s);

let tasks = readTasks();
let filter = "all";
let tab = "all";
let toastTimer = null;
let isSubmitting = false;
let pendingDeleteId = null;

function localDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isValidISODate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function normalizeTask(raw) {
  if (!raw || typeof raw !== "object") return null;
  const title = typeof raw.title === "string" ? raw.title.trim().slice(0, 90) : "";
  if (!title) return null;
  const category = CATEGORIES.includes(raw.category) ? raw.category : "Other";
  const due = isValidISODate(raw.due) ? raw.due : "";
  const description = typeof raw.description === "string" ? raw.description.trim().slice(0, 280) : "";
  const taskId = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : createId();
  const created = typeof raw.created === "string" && raw.created ? raw.created : new Date().toISOString();
  return {
    ...raw,
    id: taskId,
    title,
    description,
    category,
    due,
    done: Boolean(raw.done),
    created
  };
}

function readTasks() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const cleaned = [];
    for (const item of parsed) {
      const task = normalizeTask(item);
      if (!task || seen.has(task.id)) continue;
      seen.add(task.id);
      cleaned.push(task);
    }
    return cleaned;
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(tasks));
    return true;
  } catch {
    toast("Unable to save changes to browser storage");
    return false;
  }
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function safe(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function dateLabel(s) {
  if (!isValidISODate(s)) return "";
  const today = localDateString();
  if (s === today) return "Today";
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const sameYear = y === new Date().getFullYear();
  return dt.toLocaleDateString(undefined, sameYear
    ? { day: "numeric", month: "short" }
    : { day: "numeric", month: "short", year: "numeric" });
}

function overdue(t) {
  if (!isValidISODate(t.due) || t.done) return false;
  return t.due < localDateString();
}

function scopeTasks() {
  const today = localDateString();
  if (filter === "today") return tasks.filter(t => t.due === today);
  return tasks;
}

function matchesStatus(t, status) {
  if (status === "pending") return !t.done;
  if (status === "completed") return t.done;
  return true;
}

function visible() {
  const q = $("#search").value.trim().toLowerCase();
  const cat = $("#categoryFilter").value;
  const scoped = scopeTasks();
  return scoped
    .filter(t => {
      if (!matchesStatus(t, filter === "today" ? tab : filter)) return false;
      if (filter !== "today" && !matchesStatus(t, tab)) return false;
      if (q && !t.title.toLowerCase().includes(q)) return false;
      if (cat !== "all" && t.category !== cat) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.due && b.due) {
        const cmp = a.due.localeCompare(b.due);
        if (cmp !== 0) return cmp;
      } else if (a.due || b.due) {
        return a.due ? -1 : 1;
      }
      return (b.created || "").localeCompare(a.created || "");
    });
}

function hasActiveFilters() {
  return (
    $("#search").value.trim() !== "" ||
    $("#categoryFilter").value !== "all" ||
    filter !== "all" ||
    tab !== "all"
  );
}

function renderEmptyState() {
  const titleEl = $("#emptyTitle");
  const descEl = $("#emptyDesc");
  const firstBtn = $("#firstTask");
  const resetBtn = $("#resetFilters");

  if (tasks.length === 0) {
    titleEl.textContent = "No tasks here yet";
    descEl.textContent = "Add a task to turn your plans into progress.";
    firstBtn.hidden = false;
    firstBtn.className = "secondary";
    firstBtn.textContent = "＋ Create your first task";
    resetBtn.hidden = true;
    return;
  }

  const q = $("#search").value.trim();
  const cat = $("#categoryFilter").value;

  if (q) {
    titleEl.textContent = "No matching tasks";
    descEl.textContent = `No tasks match "${q}". Try a different title or clear your filters.`;
  } else if (cat !== "all") {
    titleEl.textContent = `No ${cat} tasks found`;
    descEl.textContent = "Try switching categories or add a new task in this category.";
  } else if (filter === "today") {
    titleEl.textContent = "Nothing due today";
    descEl.textContent = "Tasks with today's due date will appear here.";
  } else if (filter === "completed" || tab === "completed") {
    titleEl.textContent = "No completed tasks yet";
    descEl.textContent = "Complete a pending task to see your wins here.";
  } else if (filter === "pending" || tab === "pending") {
    titleEl.textContent = "All caught up";
    descEl.textContent = "You have no pending tasks right now.";
  } else {
    titleEl.textContent = "No tasks match these filters";
    descEl.textContent = "Reset filters to view all of your tasks.";
  }

  const showReset = hasActiveFilters();
  firstBtn.hidden = false;
  firstBtn.className = showReset ? "cancel" : "secondary";
  firstBtn.textContent = "＋ Add new task";
  resetBtn.className = "secondary";
  resetBtn.hidden = !showReset;
}

function render() {
  const today = localDateString();
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const pending = total - done;
  const todayCount = tasks.filter(t => t.due === today).length;
  const rate = total ? Math.round((done / total) * 100) : 0;

  $("#total").textContent = total;
  $("#pending").textContent = pending;
  $("#completed").textContent = done;
  $("#rate").textContent = rate;
  $("#bar").style.width = `${rate}%`;
  $("#focusRate").textContent = `${rate}%`;
  $("#focusBar").style.width = `${rate}%`;
  $("#navAll").textContent = total;
  $("#navToday").textContent = todayCount;
  $("#navPending").textContent = pending;
  $("#navCompleted").textContent = done;

  const scoped = scopeTasks();
  const scopedDone = scoped.filter(t => t.done).length;
  $("#allTab").textContent = scoped.length;
  $("#pendingTab").textContent = scoped.length - scopedDone;
  $("#completedTab").textContent = scopedDone;

  const list = visible();
  const todayStr = localDateString();
  $("#taskList").innerHTML = list
    .map(t => {
      const isOverdue = overdue(t);
      const isDueToday = !t.done && t.due === todayStr;
      const dueText = isOverdue ? `Overdue · ${dateLabel(t.due)}` : dateLabel(t.due);
      const dueClass = isOverdue ? "overdue" : isDueToday ? "today" : "";
      return `
        <article class="task-row ${t.done ? "is-done" : ""}" data-id="${safe(t.id)}">
          <button type="button" class="check ${t.done ? "done" : ""}" data-action="toggle" aria-label="${t.done ? "Reopen task" : "Mark task completed"}" aria-pressed="${t.done}" title="${t.done ? "Reopen task" : "Mark as completed"}">${t.done ? "✓" : ""}</button>
          <div class="task-info">
            <div class="task-title">${safe(t.title)}</div>
            ${t.description ? `<div class="task-desc">${safe(t.description)}</div>` : ""}
          </div>
          <div class="task-meta">
            <span class="tag ${safe(t.category.toLowerCase())}">${safe(t.category)}</span>
            ${dueText ? `<span class="due ${dueClass}">${safe(dueText)}</span>` : ""}
          </div>
          <div class="actions">
            <button type="button" class="icon" data-action="edit" aria-label="Edit task" title="Edit task">✎</button>
            <button type="button" class="icon" data-action="delete" aria-label="Delete task" title="Delete task">⌫</button>
          </div>
        </article>`;
    })
    .join("");

  $("#empty").hidden = list.length !== 0;
  $("#taskList").hidden = list.length === 0;
  if (list.length === 0) renderEmptyState();

  const activeCategory = $("#categoryFilter").value;
  $("#breakdown").innerHTML = CATEGORIES.map(c => {
    const n = tasks.filter(t => t.category === c).length;
    const p = Math.round((n / (total || 1)) * 100);
    const activeClass = activeCategory === c ? "active" : "";
    return `
      <button type="button" class="cat-item ${activeClass}" data-cat="${c}" aria-pressed="${activeCategory === c}">
        <div class="cat-head"><span>${c}</span><b>${n}</b></div>
        <div class="cat-line"><span style="width:${p}%"></span></div>
      </button>`;
  }).join("");
}

function toast(s) {
  const el = $("#toast");
  el.textContent = s;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

function clearFormErrors() {
  $("#title").classList.remove("is-invalid");
  $("#title").removeAttribute("aria-invalid");
  $("#titleError").hidden = true;
  $("#titleError").textContent = "";

  $("#due").classList.remove("is-invalid");
  $("#due").removeAttribute("aria-invalid");
  $("#dueError").hidden = true;
  $("#dueError").textContent = "";
}

function setFieldError(inputId, errorId, message) {
  const input = $(inputId);
  const err = $(errorId);
  input.classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");
  err.textContent = message;
  err.hidden = false;
}

function openModal(t) {
  isSubmitting = false;
  $("#save").disabled = false;
  $("#form").reset();
  clearFormErrors();

  const selectedFilterCat = $("#categoryFilter").value;
  const defaultCategory = selectedFilterCat !== "all" ? selectedFilterCat : "Work";

  $("#taskId").value = t?.id || "";
  $("#title").value = t?.title || "";
  $("#description").value = t?.description || "";
  $("#category").value = t?.category || defaultCategory;
  $("#due").value = t?.due || "";
  $("#modalTitle").textContent = t ? "Edit task" : "Create a task";
  $("#save").textContent = t ? "Save changes　↗" : "Create task　↗";

  $("#backdrop").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => $("#title").focus(), 40);
}

function closeModal() {
  isSubmitting = false;
  $("#save").disabled = false;
  $("#backdrop").hidden = true;
  if ($("#confirmBackdrop").hidden) {
    document.body.style.overflow = "";
  }
}

function openConfirmModal(task) {
  pendingDeleteId = task.id;
  $("#confirmMessage").textContent = `Are you sure you want to delete "${task.title}"? This action cannot be undone.`;
  $("#confirmBackdrop").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => $("#confirmCancel").focus(), 40);
}

function closeConfirmModal() {
  pendingDeleteId = null;
  $("#confirmBackdrop").hidden = true;
  if ($("#backdrop").hidden) {
    document.body.style.overflow = "";
  }
}

function syncHeaderDateAndGreeting() {
  const now = new Date();
  $("#date").textContent = now.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
  const h = now.getHours();
  $("#greeting").innerHTML = `${h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"} <span>✦</span>`;
}

function setFilter(f, nextTab) {
  filter = f;
  if (nextTab) {
    tab = nextTab;
  } else if (f === "pending" || f === "completed") {
    tab = f;
  } else {
    tab = "all";
  }

  const names = {
    all: "Overview",
    today: "Today",
    pending: "Pending tasks",
    completed: "Completed tasks"
  };

  $("#crumb").textContent = names[f];
  $("#listTitle").textContent = f === "all" ? "Your tasks" : names[f];

  document.querySelectorAll(".nav").forEach(b => {
    b.classList.toggle("active", b.dataset.filter === f);
  });
  document.querySelectorAll(".tab").forEach(b => {
    const active = b.dataset.tab === tab;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });

  render();
}

function resetAllFilters() {
  $("#search").value = "";
  $("#categoryFilter").value = "all";
  setFilter("all", "all");
}

function closeSidebar() {
  $("#sidebar").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
}

syncHeaderDateAndGreeting();

$("#add").onclick = $("#firstTask").onclick = () => openModal();
$("#resetFilters").onclick = resetAllFilters;
$("#close").onclick = $("#cancel").onclick = closeModal;
$("#backdrop").onclick = e => {
  if (e.target === $("#backdrop")) closeModal();
};

$("#confirmClose").onclick = $("#confirmCancel").onclick = closeConfirmModal;
$("#confirmBackdrop").onclick = e => {
  if (e.target === $("#confirmBackdrop")) closeConfirmModal();
};
$("#confirmDelete").onclick = () => {
  if (!pendingDeleteId) {
    closeConfirmModal();
    return;
  }
  const targetId = pendingDeleteId;
  const exists = tasks.some(t => t.id === targetId);
  closeConfirmModal();
  if (!exists) return;
  tasks = tasks.filter(t => t.id !== targetId);
  save();
  render();
  toast("Task deleted");
};

document.onkeydown = e => {
  if (e.key !== "Escape") return;
  if (!$("#confirmBackdrop").hidden) {
    closeConfirmModal();
  } else if (!$("#backdrop").hidden) {
    closeModal();
  } else if ($("#sidebar").classList.contains("open")) {
    closeSidebar();
  }
};

$("#title").addEventListener("input", () => {
  if ($("#title").classList.contains("is-invalid") && $("#title").value.trim()) {
    $("#title").classList.remove("is-invalid");
    $("#title").removeAttribute("aria-invalid");
    $("#titleError").hidden = true;
  }
});

$("#due").addEventListener("input", () => {
  if ($("#due").classList.contains("is-invalid")) {
    const val = $("#due").value;
    if (!val || isValidISODate(val)) {
      $("#due").classList.remove("is-invalid");
      $("#due").removeAttribute("aria-invalid");
      $("#dueError").hidden = true;
    }
  }
});

$("#form").onsubmit = e => {
  e.preventDefault();
  if (isSubmitting || $("#backdrop").hidden) return;

  clearFormErrors();
  const title = $("#title").value.trim();
  const description = $("#description").value.trim().slice(0, 280);
  const rawCategory = $("#category").value;
  const category = CATEGORIES.includes(rawCategory) ? rawCategory : "Other";
  const due = $("#due").value.trim();

  let hasError = false;
  if (!title) {
    setFieldError("#title", "#titleError", "Please enter a task title.");
    hasError = true;
  } else if (title.length > 90) {
    setFieldError("#title", "#titleError", "Task title must be 90 characters or fewer.");
    hasError = true;
  }

  if (due && !isValidISODate(due)) {
    setFieldError("#due", "#dueError", "Please enter a valid due date.");
    hasError = true;
  }

  if (hasError) {
    const firstInvalid = $("#form .is-invalid");
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  isSubmitting = true;
  $("#save").disabled = true;

  const editingId = $("#taskId").value;
  if (editingId) {
    const old = tasks.find(t => t.id === editingId);
    if (!old) {
      closeModal();
      toast("Task no longer exists");
      render();
      return;
    }
    const updated = {
      ...old,
      id: old.id,
      title,
      description,
      category,
      due,
      updated: new Date().toISOString()
    };
    tasks = tasks.map(x => (x.id === old.id ? updated : x));
    save();
    closeModal();
    render();
    toast("Task updated");
    return;
  }

  const createdTask = {
    id: createId(),
    title,
    description,
    category,
    due,
    done: false,
    created: new Date().toISOString()
  };

  tasks.unshift(createdTask);
  save();
  closeModal();

  // Ensure a newly created task is immediately visible if current filters would hide it
  const q = $("#search").value.trim().toLowerCase();
  if (q && !createdTask.title.toLowerCase().includes(q)) {
    $("#search").value = "";
  }
  if ($("#categoryFilter").value !== "all" && $("#categoryFilter").value !== createdTask.category) {
    $("#categoryFilter").value = "all";
  }
  const today = localDateString();
  if (filter === "completed" || (filter === "today" && createdTask.due !== today)) {
    setFilter("all", "all");
  } else if (filter === "today" && tab === "completed") {
    setFilter("today", "all");
  } else {
    render();
  }

  toast("Task added successfully");
};

$("#taskList").onclick = e => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const row = e.target.closest(".task-row");
  const t = tasks.find(x => x.id === row?.dataset.id);
  if (!t) return;

  if (b.dataset.action === "toggle") {
    t.done = !t.done;
    save();
    render();
    toast(t.done ? "Nice work — task completed!" : "Task reopened");
  } else if (b.dataset.action === "edit") {
    openModal(t);
  } else if (b.dataset.action === "delete") {
    openConfirmModal(t);
  }
};

$("#brand").onclick = e => {
  e.preventDefault();
  setFilter("all");
  closeSidebar();
};

document.querySelectorAll(".nav").forEach(b => {
  b.onclick = () => {
    setFilter(b.dataset.filter);
    closeSidebar();
  };
});

document.querySelectorAll(".tab").forEach(b => {
  b.onclick = () => {
    const nextTab = b.dataset.tab;
    if (filter === "today") {
      setFilter("today", nextTab);
    } else {
      setFilter(nextTab, nextTab);
    }
  };
});

$("#breakdown").onclick = e => {
  const item = e.target.closest("[data-cat]");
  if (!item) return;
  const cat = item.dataset.cat;
  $("#categoryFilter").value = $("#categoryFilter").value === cat ? "all" : cat;
  render();
};

$("#search").oninput = render;
$("#search").onsearch = render;
$("#categoryFilter").onchange = render;

$("#menu").onclick = () => {
  const isOpen = $("#sidebar").classList.toggle("open");
  $("#menu").setAttribute("aria-expanded", String(isOpen));
};

$("#sidebarClose").onclick = closeSidebar;

document.addEventListener("click", e => {
  if (innerWidth <= 820 && !e.target.closest("#sidebar") && !e.target.closest("#menu")) {
    closeSidebar();
  }
});

render();
