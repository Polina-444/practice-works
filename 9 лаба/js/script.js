'use strict';

const STORAGE_KEY = 'study-planner-tasks';

const state = {
  tasks: [],            
  selectedDate: '',     
  filter: 'all',       
  editingId: null,      
  confirmedKey: null    
};

const $ = (selector) => document.querySelector(selector);
const el = {
  dateInput: $('#date-input'), dateLabel: $('#date-label'), formDate: $('#form-date'),
  prev: $('#prev-day'), next: $('#next-day'), today: $('#today-btn'),
  total: $('#stat-total'), done: $('#stat-done'), left: $('#stat-left'),
  percent: $('#stat-percent'), progress: $('#progress'), bar: $('#progress-bar'),
  form: $('#task-form'), formTitle: $('#form-title'),
  title: $('#title'), time: $('#time'), note: $('#note'),
  titleError: $('#title-error'), timeError: $('#time-error'), warning: $('#form-warning'),
  submit: $('#submit-btn'), cancel: $('#cancel-btn'),
  list: $('#task-list'), empty: $('#empty'), overall: $('#overall'), clearDone: $('#clear-done'),
  filters: document.querySelectorAll('.filter'), toast: $('#toast')
};

const pad = (n) => String(n).padStart(2, '0');

function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function isValidISO(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(parseISO(iso).getTime());
}

function shiftDate(iso, days) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

function formatLong(iso) {
  const text = parseISO(iso).toLocaleDateString('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function saveTasks() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks)); } catch (e) { }
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) return data;
    }
  } catch (e) { }
  return null;
}

function demoTasks(date) {
  return [
    { id: 1, date, time: '09:00', title: 'Лекция: технологии создания Web-приложений', note: 'Аудитория 433', done: true },
    { id: 2, date, time: '11:30', title: 'Практическая работа № 9', note: 'Планировщик на JavaScript', done: false },
    { id: 3, date, time: '16:00', title: 'Подготовить отчёт', note: 'Добавить скриншоты и ссылку на GitHub Pages', done: false }
  ];
}

const nextId = () => state.tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;

function sortByTime(list) {
  return list.slice().sort((a, b) => a.time.localeCompare(b.time) || a.id - b.id);
}

function tasksOfDay(date) {
  return sortByTime(state.tasks.filter((t) => t.date === date));
}

function visibleTasks() {
  const day = tasksOfDay(state.selectedDate);
  if (state.filter === 'todo') return day.filter((t) => !t.done);
  if (state.filter === 'done') return day.filter((t) => t.done);
  return day;
}

function findConflict(date, time, ignoreId) {
  return state.tasks.find((t) => t.date === date && t.time === time && t.id !== ignoreId);
}

function validateTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validate(title, time) {
  const errors = {};
  if (title.length === 0) errors.title = 'Введите название занятия.';
  else if (title.length < 2) errors.title = 'Название должно содержать не менее 2 символов.';
  if (!time) errors.time = 'Укажите время занятия.';
  else if (!validateTime(time)) errors.time = 'Некорректное время. Используйте формат чч:мм (00:00–23:59).';
  return errors;
}

function showFieldError(input, box, message) {
  box.textContent = message || '';
  box.hidden = !message;
  input.classList.toggle('is-invalid', Boolean(message));
}

function clearErrors() {
  showFieldError(el.title, el.titleError, '');
  showFieldError(el.time, el.timeError, '');
  setWarning('');
}

function setWarning(message) {
  el.warning.textContent = message;
  el.warning.hidden = !message;
}

let toastTimer = null;
function toast(message, type = 'success') {
  el.toast.textContent = message;
  el.toast.className = `toast is-${type}`;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2800);
}

function renderDate() {
  el.dateInput.value = state.selectedDate;
  el.dateLabel.textContent = formatLong(state.selectedDate);
  el.formDate.textContent = formatLong(state.selectedDate);
}

function renderStats() {
  const day = tasksOfDay(state.selectedDate);
  const done = day.filter((t) => t.done).length;
  const percent = day.length === 0 ? 0 : Math.round((done / day.length) * 100);
  el.total.textContent = day.length;
  el.done.textContent = done;
  el.left.textContent = day.length - done;
  el.percent.textContent = `${percent}%`;
  el.bar.style.width = `${percent}%`;
  el.bar.classList.toggle('is-complete', day.length > 0 && percent === 100);
  el.progress.setAttribute('aria-valuenow', String(percent));
  el.clearDone.disabled = done === 0;
  const dates = new Set(state.tasks.map((t) => t.date));
  el.overall.textContent = `Всего в планировщике: ${state.tasks.length} зан. на ${dates.size} дат.`;
}

function createTaskNode(task, isNew) {
  const li = document.createElement('li');
  li.className = 'task';
  li.dataset.id = String(task.id);
  if (task.done) li.classList.add('is-done');
  if (task.id === state.editingId) li.classList.add('is-editing');
  if (isNew) li.classList.add('is-entering');

  const check = document.createElement('button');
  check.type = 'button';
  check.className = 'check';
  check.dataset.action = 'toggle';
  check.setAttribute('aria-pressed', String(task.done));
  check.setAttribute('aria-label', task.done ? 'Отметить невыполненным' : 'Отметить выполненным');
  check.textContent = task.done ? '✓' : '';

  const time = document.createElement('span');
  time.className = 'task-time';
  time.textContent = task.time;

  const body = document.createElement('div');
  body.className = 'task-body';
  const title = document.createElement('p');
  title.className = 'task-title';
  title.textContent = task.title;
  body.appendChild(title);
  if (task.note) {
    const note = document.createElement('p');
    note.className = 'task-note';
    note.textContent = task.note;
    body.appendChild(note);
  }

  const actions = document.createElement('div');
  actions.className = 'task-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'icon-btn small';
  edit.dataset.action = 'edit';
  edit.setAttribute('aria-label', `Редактировать: ${task.title}`);
  edit.textContent = '✎';
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'icon-btn small danger';
  del.dataset.action = 'delete';
  del.setAttribute('aria-label', `Удалить: ${task.title}`);
  del.textContent = '✕';
  actions.append(edit, del);

  li.append(check, time, body, actions);
  return li;
}

function renderList(newId) {
  const list = visibleTasks();
  el.list.replaceChildren(...list.map((t) => createTaskNode(t, t.id === newId)));

  const dayCount = tasksOfDay(state.selectedDate).length;
  if (list.length === 0) {
    el.empty.hidden = false;
    el.empty.textContent = dayCount === 0
      ? 'На этот день занятий нет. Добавьте первое занятие с помощью формы.'
      : 'В выбранном фильтре занятий нет. Выберите другой фильтр.';
  } else {
    el.empty.hidden = true;
  }
}

function render(newId) {
  renderDate();
  renderStats();
  renderList(newId);
}

function resetForm() {
  state.editingId = null;
  state.confirmedKey = null;
  el.form.reset();
  clearErrors();
  el.formTitle.textContent = 'Новое занятие';
  el.submit.textContent = 'Добавить занятие';
  el.cancel.hidden = true;
}

function startEdit(task) {
  state.editingId = task.id;
  state.confirmedKey = null;
  clearErrors();
  el.title.value = task.title;
  el.time.value = task.time;
  el.note.value = task.note;
  el.formTitle.textContent = 'Редактирование занятия';
  el.submit.textContent = 'Сохранить изменения';
  el.cancel.hidden = false;
  renderList();
  el.title.focus();
}

function selectDate(iso) {
  if (!isValidISO(iso)) {
    toast('Некорректная дата. Выбрана сегодняшняя.', 'error');
    iso = toISO(new Date());
  }
  state.selectedDate = iso;
  if (state.editingId !== null) resetForm();   
  render();
}

function submitForm(event) {
  event.preventDefault();
  const title = el.title.value.trim();
  const time = el.time.value;
  const note = el.note.value.trim();

  const errors = validate(title, time);
  showFieldError(el.title, el.titleError, errors.title);
  showFieldError(el.time, el.timeError, errors.time);
  setWarning('');
  if (errors.title || errors.time) {
    toast('Проверьте поля формы.', 'error');
    (errors.title ? el.title : el.time).focus();
    return;
  }

  const key = `${state.selectedDate} ${time}`;
  const conflict = findConflict(state.selectedDate, time, state.editingId);
  if (conflict && state.confirmedKey !== key) {
    state.confirmedKey = key;
    setWarning(`На ${time} уже запланировано «${conflict.title}». Нажмите кнопку ещё раз, чтобы сохранить занятие всё равно.`);
    return;
  }

  if (state.editingId !== null) {
    const task = state.tasks.find((t) => t.id === state.editingId);
    if (!task) {                                   
      resetForm();
      toast('Занятие не найдено: возможно, оно было удалено.', 'error');
      render();
      return;
    }
    task.title = title;
    task.time = time;
    task.note = note;
    saveTasks();
    resetForm();
    render();
    toast('Изменения сохранены.');
  } else {
    const task = { id: nextId(), date: state.selectedDate, time, title, note, done: false };
    state.tasks.push(task);
    saveTasks();
    resetForm();
    render(task.id);
    toast('Занятие добавлено.');
  }
}

function toggleTask(id) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  render();
}

function deleteTask(id, node) {
  const index = state.tasks.findIndex((t) => t.id === id);
  if (index === -1) return;
  const finish = () => {
    state.tasks.splice(index, 1);
    if (state.editingId === id) resetForm();
    saveTasks();
    render();
    toast('Занятие удалено.', 'warning');
  };
  node.classList.add('is-leaving');               
  setTimeout(finish, 220);
}

function clearDone() {
  const before = state.tasks.length;
  state.tasks = state.tasks.filter((t) => !(t.date === state.selectedDate && t.done));
  const removed = before - state.tasks.length;
  if (removed === 0) { toast('Нет выполненных занятий для удаления.', 'warning'); return; }
  if (state.editingId !== null && !state.tasks.some((t) => t.id === state.editingId)) resetForm();
  saveTasks();
  render();
  toast(`Удалено выполненных занятий: ${removed}.`, 'warning');
}

function setFilter(value) {
  state.filter = value;
  el.filters.forEach((btn) => {
    const active = btn.dataset.filter === value;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  renderList();
}

el.prev.addEventListener('click', () => selectDate(shiftDate(state.selectedDate, -1)));
el.next.addEventListener('click', () => selectDate(shiftDate(state.selectedDate, 1)));
el.today.addEventListener('click', () => selectDate(toISO(new Date())));
el.dateInput.addEventListener('change', () => selectDate(el.dateInput.value));

el.form.addEventListener('submit', submitForm);
el.cancel.addEventListener('click', () => { resetForm(); renderList(); });
// при изменении полей снимаем ошибки и подтверждение совпадения времени
[el.title, el.time].forEach((input) => input.addEventListener('input', () => {
  state.confirmedKey = null;
  setWarning('');
  if (input === el.title) showFieldError(el.title, el.titleError, '');
  else showFieldError(el.time, el.timeError, '');
}));

el.list.addEventListener('click', (event) => {     
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const node = button.closest('.task');
  const id = Number(node.dataset.id);
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  const action = button.dataset.action;
  if (action === 'toggle') toggleTask(id);
  if (action === 'edit') startEdit(task);
  if (action === 'delete') deleteTask(id, node);
});

el.filters.forEach((btn) => btn.addEventListener('click', () => setFilter(btn.dataset.filter)));
el.clearDone.addEventListener('click', clearDone);

(function init() {
  const today = toISO(new Date());
  const saved = loadTasks();
  state.tasks = saved || demoTasks(today);
  if (!saved) saveTasks();
  state.selectedDate = today;
  render();
})();
