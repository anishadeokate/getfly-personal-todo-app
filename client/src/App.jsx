import { useEffect, useMemo, useState } from 'react';
import {
  Check, CheckCircle2, Circle, Clock3, LayoutDashboard, LogOut,
  Plus, Search, Settings, Trash2, UserRound, X,
} from 'lucide-react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function api(path, options = {}) {
  const token = localStorage.getItem('todo_token');
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  }).then(async (response) => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Something went wrong');
    return data;
  });
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(value));
}

function taskStatus(task) {
  if (task.completed) return 'completed';
  return new Date(task.dueDate) < new Date() ? 'overdue' : 'upcoming';
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) });
      localStorage.setItem('todo_token', data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <div className="brand-mark"><Check size={22} strokeWidth={3} /></div>
        <div><span className="brand-name">Taskflow</span><p>Plan clearly. Finish confidently.</p></div>
      </section>
      <section className="auth-card">
        <div className="auth-heading">
          <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p>{mode === 'login' ? 'Sign in to manage your tasks.' : 'Start organizing your day.'}</p>
        </div>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={submit}>
          {mode === 'register' && (
            <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Alex Morgan" required /></label>
          )}
          <label>Email address<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required /></label>
          <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" required /></label>
          <button className="primary-button auth-submit" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <button className="switch-auth" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </section>
    </main>
  );
}

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'medium',
    dueDate: task?.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '',
  });
  const [error, setError] = useState('');

  function save(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.dueDate) {
      setError('Title and due date are required');
      return;
    }
    onSave({ ...form, dueDate: new Date(form.dueDate).toISOString() }).catch((err) => setError(err.message));
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="modal">
        <div className="modal-header">
          <div><span className="eyebrow">{task ? 'Task details' : 'New task'}</span><h2>{task ? 'Edit task' : 'Create a task'}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={save} className="task-form">
          <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What needs to be done?" required /></label>
          <label>Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Add any useful details..." rows={4} /></label>
          <div className="form-grid">
            <label>Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
            <label>Due date & time<input type="datetime-local" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required /></label>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button className="primary-button" type="submit">{task ? 'Save changes' : 'Create task'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function OverviewCard({ label, value, icon: Icon, tone, onClick }) {
  return (
    <button className={`overview-card ${tone}`} onClick={onClick}>
      <div className="overview-icon"><Icon size={20} /></div>
      <div><strong>{value}</strong><span>{label}</span></div>
    </button>
  );
}

function ProfilePanel({ user, setUser }) {
  const [profile, setProfile] = useState({ name: user.name, email: user.email });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function updateProfile(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const data = await api('/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) });
      setUser(data.user);
      setMessage('Profile updated successfully');
    } catch (err) {
      setError(err.message);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const data = await api('/auth/password', { method: 'PATCH', body: JSON.stringify(password) });
      setPassword({ currentPassword: '', newPassword: '' });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="workspace profile-workspace">
      <header className="topbar"><div><span className="eyebrow">Account settings</span><h1>Profile</h1></div></header>
      {message && <div className="success-message">{message}</div>}
      {error && <div className="form-error">{error}</div>}
      <div className="profile-grid">
        <section className="settings-card">
          <div className="settings-heading"><Settings size={19} /><div><h2>Basic details</h2><p>Update your personal information.</p></div></div>
          <form onSubmit={updateProfile}>
            <label>Full name<input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required /></label>
            <label>Email address<input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} required /></label>
            <button className="primary-button">Save profile</button>
          </form>
        </section>
        <section className="settings-card">
          <div className="settings-heading"><UserRound size={19} /><div><h2>Change password</h2><p>Use at least 6 characters.</p></div></div>
          <form onSubmit={savePassword}>
            <label>Current password<input type="password" value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} required /></label>
            <label>New password<input type="password" value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} required /></label>
            <button className="secondary-button">Change password</button>
          </form>
        </section>
      </div>
    </section>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [view, setView] = useState('dashboard');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalTask, setModalTask] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('todo_token')) {
      setCheckingSession(false);
      return;
    }
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem('todo_token'))
      .finally(() => setCheckingSession(false));
  }, []);

  async function loadTasks() {
    const data = await api('/tasks');
    setTasks(data.tasks);
  }

  useEffect(() => {
    if (user) loadTasks().catch(console.error);
  }, [user]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const filteredTasks = useMemo(() => tasks.filter((task) => {
    const status = taskStatus(task);
    const statusMatch = statusFilter === 'all'
      || (statusFilter === 'pending' ? !task.completed : status === statusFilter);
    const priorityMatch = priorityFilter === 'all' || task.priority === priorityFilter;
    const term = search.trim().toLowerCase();
    const searchMatch = !term || task.title.toLowerCase().includes(term) || task.description?.toLowerCase().includes(term);
    return statusMatch && priorityMatch && searchMatch;
  }), [tasks, statusFilter, priorityFilter, search]);

  const counts = useMemo(() => ({
    pending: tasks.filter((task) => !task.completed).length,
    completed: tasks.filter((task) => task.completed).length,
    overdue: tasks.filter((task) => taskStatus(task) === 'overdue').length,
    upcoming: tasks.filter((task) => taskStatus(task) === 'upcoming').length,
  }), [tasks]);

  async function saveTask(form) {
    if (modalTask) {
      await api(`/tasks/${modalTask._id}`, { method: 'PATCH', body: JSON.stringify(form) });
      setToast('Task updated');
    } else {
      await api('/tasks', { method: 'POST', body: JSON.stringify(form) });
      setToast('Task created');
    }
    setModalOpen(false);
    setModalTask(null);
    await loadTasks();
  }

  async function toggleTask(task) {
    await api(`/tasks/${task._id}`, { method: 'PATCH', body: JSON.stringify({ completed: !task.completed }) });
    setToast(task.completed ? 'Task reopened' : 'Task completed');
    await loadTasks();
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    await api(`/tasks/${task._id}`, { method: 'DELETE' });
    setToast('Task deleted');
    await loadTasks();
  }

  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); } catch {}
    localStorage.removeItem('todo_token');
    setUser(null);
  }

  if (checkingSession) return <main className="loading-screen">Loading...</main>;
  if (!user) return <AuthScreen onAuth={setUser} />;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><div className="brand-mark"><Check size={20} strokeWidth={3} /></div><span>Taskflow</span></div>
        <nav>
          <button className={view === 'dashboard' ? 'nav-item active' : 'nav-item'} onClick={() => setView('dashboard')}><LayoutDashboard size={19} /> Dashboard</button>
          <button className={view === 'profile' ? 'nav-item active' : 'nav-item'} onClick={() => setView('profile')}><UserRound size={19} /> Profile</button>
        </nav>
        <button className="nav-item logout" onClick={logout}><LogOut size={19} /> Sign out</button>
      </aside>

      {view === 'dashboard' ? (
        <section className="workspace">
          <header className="topbar">
            <div><span className="eyebrow">Personal workspace</span><h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user.name.split(' ')[0]}</h1></div>
            <button className="primary-button" onClick={() => { setModalTask(null); setModalOpen(true); }}><Plus size={18} /> Add task</button>
          </header>
          <div className="overview-grid">
            <OverviewCard label="Pending" value={counts.pending} icon={Circle} tone="blue" onClick={() => setStatusFilter('pending')} />
            <OverviewCard label="Completed" value={counts.completed} icon={CheckCircle2} tone="green" onClick={() => setStatusFilter('completed')} />
            <OverviewCard label="Overdue" value={counts.overdue} icon={Clock3} tone="red" onClick={() => setStatusFilter('overdue')} />
            <OverviewCard label="Upcoming" value={counts.upcoming} icon={Clock3} tone="purple" onClick={() => setStatusFilter('upcoming')} />
          </div>
          <section className="tasks-panel">
            <div className="panel-header">
              <div><h2>My tasks</h2><p>{filteredTasks.length} task{filteredTasks.length === 1 ? '' : 's'} shown</p></div>
              <div className="task-controls">
                <div className="search-box"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..." /></div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                  <option value="all">All status</option><option value="pending">Pending</option><option value="completed">Completed</option><option value="overdue">Overdue</option><option value="upcoming">Upcoming</option>
                </select>
                <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority">
                  <option value="all">All priority</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="task-list">
              {filteredTasks.length === 0 ? (
                <div className="empty-state"><div className="empty-icon"><CheckCircle2 size={28} /></div><h3>No tasks found</h3><p>Create a task or adjust your filters.</p><button className="secondary-button" onClick={() => { setModalTask(null); setModalOpen(true); }}>Create task</button></div>
              ) : filteredTasks.map((task) => (
                <article className={task.completed ? 'task-row completed' : 'task-row'} key={task._id}>
                  <button className="task-check" onClick={() => toggleTask(task)} aria-label={task.completed ? 'Reopen task' : 'Complete task'}>{task.completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}</button>
                  <button className="task-main" onClick={() => { setModalTask(task); setModalOpen(true); }}>
                    <div className="task-title-line"><h3>{task.title}</h3><span className={`priority ${task.priority}`}>{task.priority}</span></div>
                    {task.description && <p>{task.description}</p>}
                    <div className="task-meta"><span className={taskStatus(task)}><Clock3 size={14} /> {formatDate(task.dueDate)}</span></div>
                  </button>
                  <button className="icon-button delete-button" onClick={() => deleteTask(task)} aria-label="Delete task"><Trash2 size={17} /></button>
                </article>
              ))}
            </div>
          </section>
        </section>
      ) : <ProfilePanel user={user} setUser={setUser} />}
      {modalOpen && <TaskModal task={modalTask} onClose={() => { setModalOpen(false); setModalTask(null); }} onSave={saveTask} />}
      {toast && <div className="toast"><CheckCircle2 size={17} /> {toast}</div>}
    </main>
  );
}

export default App;
