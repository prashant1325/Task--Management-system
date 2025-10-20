const API_BASE = 'http://localhost:5000/api';
const tokenKey = 'tm_token';


async function api(path, options = {}){
  options.headers = options.headers || {};
  const token = localStorage.getItem(tokenKey);
  if (token) options.headers['Authorization'] = 'Bearer ' + token;
  options.headers['Content-Type'] = 'application/json';
  const res = await fetch(API_BASE + path, options);
  return res.json();
}


const signupForm = document.getElementById('signupForm');
if (signupForm) signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(signupForm);
  const data = { name: f.get('name'), email: f.get('email'), password: f.get('password') };
  const res = await fetch(API_BASE + '/users/register', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) });
  alert(res.message || 'Registered. Please log in.');
  if (!res.message) location.href = 'login.html';
});


const loginForm = document.getElementById('loginForm');
if (loginForm) loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(loginForm);
  const data = { email: f.get('email'), password: f.get('password') };
  const res = await fetch(API_BASE + '/users/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) });
  if (res.token){
    localStorage.setItem(tokenKey, res.token);
    location.href = 'dashboard.html';
  } else {
    alert(res.message || 'Login failed');
  }
});


const taskForm = document.getElementById('taskForm');
const tasksList = document.getElementById('tasks');
const stats = document.getElementById('stats');
const logoutBtn = document.getElementById('logout');
const filterButtons = document.querySelectorAll('.filters button');
let currentFilter = 'all';

if (filterButtons) filterButtons.forEach(btn => btn.addEventListener('click', () => {
  currentFilter = btn.dataset.filter;
  loadTasks();
}));

if (taskForm) taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(taskForm);
  const data = { title: f.get('title'), description: f.get('description'), dueDate: f.get('dueDate') || null };
  const res = await api('/tasks', { method:'POST', body: JSON.stringify(data) });
  if (res._id) { taskForm.reset(); loadTasks(); } else alert(res.message || 'Could not add');
});

async function loadTasks(){
  if (!tasksList) return;
  const q = currentFilter === 'all' ? '' : '?status=' + currentFilter;
  const res = await api('/tasks' + q, { method:'GET' });
  if (!Array.isArray(res)) { if (res.message) { alert(res.message); location.href='login.html'; } return; }
  tasksList.innerHTML = '';
  let completedCount = 0;
  res.forEach(t => {
    const li = document.createElement('li');
    li.innerHTML = `<div>
      <strong class="${t.completed ? 'completed' : ''}">${t.title}</strong><br/>
      <small>${t.description || ''} ${t.dueDate ? '- Due: '+ new Date(t.dueDate).toLocaleDateString() : ''}</small>
    </div>
    <div>
      <button data-id="${t._id}" class="toggle">${t.completed ? 'Unmark' : 'Done'}</button>
      <button data-id="${t._id}" class="del">Delete</button>
    </div>`;
    tasksList.appendChild(li);
    if (t.completed) completedCount++;
  });
  stats && (stats.textContent = `Total: ${res.length} • Completed: ${completedCount}`);
  // attach handlers
  document.querySelectorAll('.toggle').forEach(b => b.addEventListener('click', async () => {
    const id = b.dataset.id;
    await api('/tasks/'+id+'/toggle', { method:'PUT' });
    loadTasks();
  }));
  document.querySelectorAll('.del').forEach(b => b.addEventListener('click', async () => {
    const id = b.dataset.id;
    if (confirm('Delete?')) { await api('/tasks/'+id, { method:'DELETE' }); loadTasks(); }
  }));
}

if (logoutBtn) logoutBtn.addEventListener('click', () => {
  localStorage.removeItem(tokenKey);
  location.href = 'index.html';
});

if (location.pathname.endsWith('dashboard.html')) loadTasks();
