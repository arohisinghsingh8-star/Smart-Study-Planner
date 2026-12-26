const $ = id => document.getElementById(id);

// ---------- Data ----------
let subjects = JSON.parse(localStorage.getItem('subjects')) || [];
const save = () => localStorage.setItem('subjects', JSON.stringify(subjects));

// Element banane ka helper
function el(tag, text = '', className = '') {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = className;
  return e;
}

// Exam mein kitne din bache
function daysLeft(date) {
  const [y, m, d] = date.split('-').map(Number);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

// ---------- Screen update ----------
function render() {
  subjects.sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = subjects.filter(s => daysLeft(s.date) >= 0);

  $('sCount').textContent = subjects.length;
  $('pCount').textContent = subjects.reduce((n, s) => n + s.topics.filter(t => !t.done).length, 0);
  $('nextExam').textContent = upcoming.length ? daysLeft(upcoming[0].date) : '-';

  // Aaj ka plan: pending topics ko bache hue dinon mein baanto
  $('plan').replaceChildren();
  upcoming.forEach(s => {
    const pending = s.topics.filter(t => !t.done);
    if (!pending.length) return;
    const perDay = Math.ceil(pending.length / Math.max(1, daysLeft(s.date)));
    const names = pending.slice(0, perDay).map(t => t.name).join(', ');
    $('plan').append(el('li', `${s.name}: ${names}`));
  });
  if (!$('plan').children.length) $('plan').append(el('li', 'Subjects aur topics add karo.'));

  $('subjects').replaceChildren(...subjects.map(subjectCard));
  save();
}

function subjectCard(s) {
  const card = el('article', '', 'card');
  const days = daysLeft(s.date);
  const done = s.topics.filter(t => t.done).length;

  card.append(
    el('h2', s.name),
    el('p', days < 0 ? 'Exam ho chuka' : `Exam ${s.date} (${days} din bache)`)
  );

  const bar = el('progress');
  bar.max = s.topics.length || 1;
  bar.value = done;
  card.append(bar, el('p', `${done}/${s.topics.length} topics complete`));

  const list = el('ul');
  s.topics.forEach(t => {
    const li = el('li');
    const label = el('label');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = t.done;
    box.onchange = () => { t.done = box.checked; render(); };
    label.append(box, el('span', ' ' + t.name, t.done ? 'done' : ''));
    li.append(label);
    list.append(li);
  });

  const form = el('form');
  const input = el('input');
  input.placeholder = 'Naya topic';
  input.required = true;
  form.append(input, el('button', 'Add topic'));
  form.onsubmit = e => {
    e.preventDefault();
    if (!input.value.trim()) return;
    s.topics.push({ name: input.value.trim(), done: false });
    render();
  };

  const del = el('button', 'Delete subject');
  del.style.marginTop = '12px';
  del.onclick = () => {
    subjects = subjects.filter(x => x !== s);
    render();
  };

  card.append(list, form, del);
  return card;
}

$('subjectForm').onsubmit = e => {
  e.preventDefault();
  const name = $('subName').value.trim();
  if (!name) return;
  subjects.push({ name, date: $('examDate').value, topics: [] });
  e.target.reset();
  render();
};

// ---------- Dark mode ----------
document.body.classList.toggle('dark', localStorage.getItem('dark') === 'yes');
$('themeBtn').onclick = () => {
  const dark = document.body.classList.toggle('dark');
  localStorage.setItem('dark', dark ? 'yes' : 'no');
};

// ---------- Pomodoro ----------
let studying = true, left = 25 * 60, timer = null, endAt = 0;

function showTime() {
  const m = String(Math.floor(left / 60)).padStart(2, '0');
  const s = String(left % 60).padStart(2, '0');
  $('time').textContent = `${m}:${s}`;
  $('mode').textContent = studying ? 'Padhai' : 'Break';
}

function stop() {
  clearInterval(timer);
  timer = null;
  $('startBtn').textContent = 'Start';
}

$('startBtn').onclick = () => {
  if (timer) return stop();
  endAt = Date.now() + left * 1000;
  $('startBtn').textContent = 'Pause';
  timer = setInterval(() => {
    left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    if (left === 0) {
      stop();
      studying = !studying;
      left = (studying ? 25 : 5) * 60;
      alert(studying ? 'Break khatam, padhai shuru karo!' : 'Shabaash! 5 minute break lo.');
    }
    showTime();
  }, 250);
};

$('resetBtn').onclick = () => {
  stop();
  studying = true;
  left = 25 * 60;
  showTime();
};

render();