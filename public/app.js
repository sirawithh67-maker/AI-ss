const byId = id => document.getElementById(id);
const form = byId('report');
const message = byId('message');
const submit = byId('submit');
const result = byId('result');
const error = byId('error');
const list = byId('history-list');
const storageKey = 'campus-desk-history-v1';
const placeholder = result.firstElementChild.cloneNode(true);
let history = [];

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) history = saved.slice(0, 10);
} catch {
  // The app can still classify messages when browser storage is unavailable.
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function updateCounter() {
  byId('counter').value = message.value.length + ' / 500';
}

function setMessage(text) {
  message.value = text;
  updateCounter();
  error.hidden = true;
}

function showResult(data) {
  const section = element('div', '', 'outcome');
  const recommendation = element('div', '', 'recommendation');
  const category = data.category;
  recommendation.append(
    element('small', category ? category.label : 'คะแนนไม่ชัดเจน'),
    element('h3', category ? category.team : 'ควรตรวจสอบด้วยคน'),
    element('p', category ? 'หน่วยงานที่แนะนำ' : 'เพิ่มสถานที่หรืออาการที่พบ แล้วลองวิเคราะห์อีกครั้ง'),
  );
  section.append(recommendation);
  if (category) section.append(element('p', category.action, 'action'));
  const scores = element('div', '', 'scores');
  scores.append(element('h3', 'คะแนนโมเดล 3 อันดับแรก'));
  for (const option of data.alternatives.slice(0, 3)) {
    const row = element('div', '', 'score');
    const meter = element('meter');
    meter.min = 0;
    meter.max = 100;
    meter.value = option.score;
    meter.setAttribute('aria-label', option.label);
    row.append(element('span', option.label), meter, element('span', option.score + '%'));
    scores.append(row);
  }
  section.append(scores);
  result.replaceChildren(section);
}

function saveHistory() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(history));
  } catch {
    // Keep the current session's history when persistent storage is unavailable.
  }
  renderHistory();
}

function renderHistory() {
  list.replaceChildren();
  list.hidden = history.length === 0;
  byId('history-empty').hidden = history.length > 0;
  byId('clear-history').hidden = history.length === 0;
  for (const entry of history) {
    const row = element('li');
    const button = element('button', entry.text, 'history-item');
    button.type = 'button';
    button.title = entry.text;
    button.addEventListener('click', () => {
      if (submit.disabled) return;
      setMessage(entry.text);
      showResult(entry.data);
      byId('result-panel').scrollIntoView({ block: 'nearest' });
    });
    row.append(button, element('span', entry.data.category?.label ?? 'ตรวจสอบด้วยคน', 'history-tag'));
    list.append(row);
  }
}

function setBusy(busy) {
  for (const control of form.querySelectorAll('button, textarea')) control.disabled = busy;
  byId('result-panel').setAttribute('aria-busy', String(busy));
}

message.addEventListener('input', () => {
  updateCounter();
  error.hidden = true;
});
for (const button of document.querySelectorAll('[data-example]')) {
  button.addEventListener('click', () => {
    setMessage(button.dataset.example);
    message.focus();
  });
}
byId('reset').addEventListener('click', () => {
  setMessage('');
  result.replaceChildren(placeholder.cloneNode(true));
  message.focus();
});
byId('clear-history').addEventListener('click', () => {
  history = [];
  saveHistory();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  error.hidden = true;
  const text = message.value.trim();
  if (text.length < 10) {
    error.textContent = 'กรอกรายละเอียดอย่างน้อย 10 ตัวอักษร';
    error.hidden = false;
    return;
  }
  setBusy(true);
  result.replaceChildren(element('div', 'กำลังวิเคราะห์ข้อความ…', 'empty'));
  try {
    const response = await fetch('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error('Classify request failed');
    const data = await response.json();
    showResult(data);
    history = [{ text, data }, ...history.filter(entry => entry.text !== text)].slice(0, 10);
    saveHistory();
  } catch {
    result.replaceChildren(placeholder.cloneNode(true));
    error.textContent = 'วิเคราะห์ข้อความไม่สำเร็จ กรุณาลองใหม่';
    error.hidden = false;
  } finally {
    setBusy(false);
  }
});

renderHistory();
