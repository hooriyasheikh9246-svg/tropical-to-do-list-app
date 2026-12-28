const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const filterBtns = document.querySelectorAll('.filter-btn');
const remainingCount = document.getElementById('remaining-count');
const statusText = document.getElementById('status-text');
const greetingText = document.getElementById('greeting-text');

const sidebar = document.getElementById('sidebar');
const backdrop = document.getElementById('sidebar-backdrop');
const openSidebarBtn = document.getElementById('open-sidebar-btn');
const closeSidebarBtn = document.getElementById('close-sidebar-btn');

const nameInput = document.getElementById('name-input');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const exportBtn = document.getElementById('export-btn');
const resetAllBtn = document.getElementById('reset-all-btn');

const STORAGE_KEY = 'todos_v1';
const SETTINGS_KEY = 'todo_settings_v1';
const MOBILE_BREAKPOINT = window.matchMedia('(max-width: 760px)');

let todos = [];
let activeFilter = 'all';
let settings = {
  name: '',
  dark: false
};

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    if (statusText) statusText.textContent = 'Saved';
  } catch {
    if (statusText) statusText.textContent = 'Storage full';
  }
}

function loadTodos() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    todos = [];
    return;
  }

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      todos = [];
      return;
    }

    todos = parsed
      .filter((item) => item && typeof item.text === 'string')
      .map((item) => ({
        id: typeof item.id === 'string' && item.id ? item.id : createId(),
        text: item.text,
        done: Boolean(item.done)
      }));
  } catch {
    todos = [];
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors in restricted/private browsing contexts
  }
}

function loadSettings() {
  const saved = localStorage.getItem(SETTINGS_KEY);
  if (!saved) {
    settings = { name: '', dark: false };
    return;
  }

  try {
    const parsed = JSON.parse(saved);
    settings = {
      name: parsed && typeof parsed.name === 'string' ? parsed.name : '',
      dark: Boolean(parsed && parsed.dark === true)
    };
  } catch {
    settings = { name: '', dark: false };
  }
}

function applySettings() {
  document.body.classList.toggle('dark', settings.dark);

  if (themeToggleBtn) {
    themeToggleBtn.textContent = settings.dark ? 'Dark' : 'Light';
    themeToggleBtn.setAttribute('aria-pressed', String(settings.dark));
  }

  if (nameInput && nameInput.value !== settings.name) {
    nameInput.value = settings.name;
  }

  const cleanName = settings.name.trim();
  if (greetingText) {
    greetingText.textContent = cleanName ? `Welcome back, ${cleanName}` : 'Welcome back';
  }
}

function isMobileViewport() {
  return MOBILE_BREAKPOINT.matches;
}

function setSidebarOpen(open) {
  const shouldOpen = Boolean(open) && isMobileViewport();

  if (sidebar) {
    sidebar.classList.toggle('is-open', shouldOpen);
    sidebar.setAttribute('aria-hidden', String(!shouldOpen && isMobileViewport()));
  }

  if (backdrop) {
    backdrop.classList.toggle('is-open', shouldOpen);
    backdrop.hidden = !shouldOpen;
  }

  if (openSidebarBtn) {
    openSidebarBtn.setAttribute('aria-expanded', String(shouldOpen));
  }
}

function syncSidebarForViewport() {
  if (!isMobileViewport()) {
    if (sidebar) {
      sidebar.classList.remove('is-open');
      sidebar.removeAttribute('aria-hidden');
    }
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.hidden = true;
    }
    if (openSidebarBtn) {
      openSidebarBtn.setAttribute('aria-expanded', 'false');
    }
  } else {
    setSidebarOpen(false);
  }
}

if (openSidebarBtn) {
  openSidebarBtn.addEventListener('click', () => setSidebarOpen(true));
}

if (closeSidebarBtn) {
  closeSidebarBtn.addEventListener('click', () => setSidebarOpen(false));
}

if (backdrop) {
  backdrop.addEventListener('click', () => setSidebarOpen(false));
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sidebar && sidebar.classList.contains('is-open')) {
    setSidebarOpen(false);
  }
});

if (typeof MOBILE_BREAKPOINT.addEventListener === 'function') {
  MOBILE_BREAKPOINT.addEventListener('change', syncSidebarForViewport);
} else if (typeof MOBILE_BREAKPOINT.addListener === 'function') {
  MOBILE_BREAKPOINT.addListener(syncSidebarForViewport);
}

if (nameInput) {
  nameInput.addEventListener('input', () => {
    settings.name = nameInput.value;
    saveSettings();
    applySettings();
  });
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', () => {
    settings.dark = !settings.dark;
    saveSettings();
    applySettings();
  });
}

if (clearCompletedBtn) {
  clearCompletedBtn.addEventListener('click', () => {
    todos = todos.filter((todo) => !todo.done);
    saveTodos();
    render();
    if (isMobileViewport()) setSidebarOpen(false);
  });
}

if (exportBtn) {
  exportBtn.addEventListener('click', () => {
    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), settings, todos },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'todos-backup.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (isMobileViewport()) setSidebarOpen(false);
  });
}

if (resetAllBtn) {
  resetAllBtn.addEventListener('click', () => {
    const confirmed = window.confirm('Reset all tasks and settings? This cannot be undone.');
    if (!confirmed) return;

    todos = [];
    settings = { name: '', dark: false };
    activeFilter = 'all';

    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SETTINGS_KEY);

    filterBtns.forEach((b) => {
      const isAll = b.dataset.filter === 'all';
      b.classList.toggle('is-active', isAll);
      b.setAttribute('aria-selected', String(isAll));
    });

    applySettings();
    render();
    if (statusText) statusText.textContent = 'Reset';
    if (isMobileViewport()) setSidebarOpen(false);
  });
}

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter || 'all';
    filterBtns.forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle('is-active', isActive);
      b.setAttribute('aria-selected', String(isActive));
    });
    render();
  });
});

if (form && input) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const task = input.value.trim();
    if (!task) return;

    todos.push({ id: createId(), text: task, done: false });
    input.value = '';
    input.focus();
    saveTodos();
    render();
  });
}

function getVisibleTodos() {
  if (activeFilter === 'active') return todos.filter((todo) => !todo.done);
  if (activeFilter === 'completed') return todos.filter((todo) => todo.done);
  return todos;
}

function render() {
  if (!list) return;

  list.innerHTML = '';
  const visibleTodos = getVisibleTodos();

  if (visibleTodos.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'todo-empty';
    empty.textContent =
      activeFilter === 'all'
        ? 'No tasks yet. Add one above.'
        : `No ${activeFilter} tasks.`;
    list.appendChild(empty);
  } else {
    visibleTodos.forEach((todo) => {
      const li = document.createElement('li');
      li.className = 'todo-item';
      if (todo.done) li.classList.add('is-completed');

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = todo.done;
      checkbox.setAttribute('aria-label', `Mark "${todo.text}" as completed`);
      checkbox.addEventListener('change', () => {
        todo.done = checkbox.checked;
        saveTodos();
        render();
      });

      const span = document.createElement('span');
      span.className = 'todo-title';
      span.textContent = todo.text;

      const actions = document.createElement('div');
      actions.className = 'todo-actions';

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'delete-btn';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', `Delete "${todo.text}"`);
      deleteBtn.addEventListener('click', () => {
        todos = todos.filter((item) => item.id !== todo.id);
        saveTodos();
        render();
      });

      actions.appendChild(deleteBtn);
      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  const left = todos.filter((todo) => !todo.done).length;
  if (remainingCount) {
    remainingCount.textContent = `${left} left`;
  }
}

loadSettings();
loadTodos();
applySettings();
syncSidebarForViewport();
render();