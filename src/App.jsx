import { useEffect, useState } from 'react';
import { Home, Plus, CalendarDays, UserRound, Utensils, Leaf, LogOut, Trash2, Pencil } from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Auth from './Auth';
import { getMeals, addMeal, deleteMeal, updateMeal } from './services/mealService';
import './App.css';

const CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const TABS = [
  ['home', 'Home', 'Home', Home],
  ['meals', 'My meals', 'Meals', Utensils],
  ['history', 'History', 'History', CalendarDays],
  ['profile', 'Profile', 'Profile', UserRound],
];
const EMPTY = { name: '', detail: '', calories: '', category: 'Breakfast' };

const toDate = (value) => (value?.toDate ? value.toDate() : value ? new Date(value) : null);
const dayKey = (date) => (date ? date.toLocaleDateString('en-CA') : 'unknown');
const longDate = (date) =>
  date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const totalCalories = (items) => items.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);

function MealCard({ meal, onEdit, onDelete }) {
  const date = toDate(meal.createdAt);
  return (
    <div className="meal-card">
      <div className="meal-emoji">{meal.icon}</div>
      <div className="meal-info">
        <h3>{meal.name}</h3>
        <p>{meal.detail}</p>
        {meal.calories != null && <strong>{meal.calories} cal</strong>}
      </div>
      <button className="edit-meal-btn" onClick={() => onEdit(meal)} aria-label={`Edit ${meal.name}`}>
        <Pencil size={18} />
      </button>
      <button className="delete-meal-btn" onClick={() => onDelete(meal)} aria-label={`Delete ${meal.name}`}>
        <Trash2 size={18} />
      </button>
      <div className="meal-meta">
        <span>{meal.category}</span>
        <small>{date?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
      </div>
    </div>
  );
}

function Journal({ user }) {
  const [tab, setTab] = useState('home');
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [form, setForm] = useState(null); // null means closed
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    getMeals(user.uid)
      .then(setMeals)
      .catch((error) => {
        console.error(error);
        setLoadError('Could not load your meals. Check your connection and refresh.');
      })
      .finally(() => setLoading(false));
  }, [user.uid]);

  const openForm = (meal) => {
    setActionError('');
    setForm(meal ? { id: meal.id, name: meal.name, detail: meal.detail || '', calories: meal.calories ?? '', category: meal.category } : EMPTY);
  };
  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim() || saving) return;
    const data = {
      name: form.name.trim(),
      detail: form.detail.trim() || 'No details added',
      category: form.category,
      calories: form.calories === '' ? null : Number(form.calories),
    };
    setSaving(true);
    setActionError('');
    try {
      if (form.id) {
        await updateMeal(user.uid, form.id, data);
        setMeals((list) => list.map((m) => (m.id === form.id ? { ...m, ...data } : m)));
      } else {
        const id = await addMeal(user.uid, { ...data, icon: '🍽️' });
        setMeals((list) => [{ ...data, id, icon: '🍽️', createdAt: new Date() }, ...list]);
      }
      setForm(null);
    } catch (error) {
      console.error(error);
      setActionError('Could not save your meal. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(meal) {
    if (!window.confirm(`Delete "${meal.name}"?`)) return;
    setActionError('');
    try {
      await deleteMeal(user.uid, meal.id);
      setMeals((list) => list.filter((m) => m.id !== meal.id));
    } catch (error) {
      console.error(error);
      setActionError('Could not delete that meal. Please try again.');
    }
  }

  const todaysMeals = meals.filter((m) => dayKey(toDate(m.createdAt)) === dayKey(new Date()));
  const found = meals.filter((m) =>
    `${m.name} ${m.detail} ${m.category}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const days = meals.reduce((groups, meal) => {
    const key = dayKey(toDate(meal.createdAt));
    (groups[key] ||= []).push(meal);
    return groups;
  }, {});
  const name = user.displayName || user.email;

  const list = (items, emptyText) => {
    if (loading) return <p>Loading your meals...</p>;
    if (loadError) return <p className="auth-error">{loadError}</p>;
    if (!items.length) {
      return (
        <div className="empty-state">
          <Utensils size={32} />
          <h3>{emptyText}</h3>
        </div>
      );
    }
    return (
      <div className="meal-list">
        {items.map((meal) => (
          <MealCard key={meal.id} meal={meal} onEdit={openForm} onDelete={handleDelete} />
        ))}
      </div>
    );
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Leaf /></div>
          <h2>CalTrack</h2>
        </div>
        <nav>
          {TABS.map(([id, label, , Icon]) => (
            <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
              <Icon size={19} /> {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer"><Leaf size={17} /><span>Build healthy habits.</span></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="mobile-brand"><Leaf size={22} /> CalTrack</div>
          <div className="topbar-right">
            <span>{name}</span>
            <div className="avatar">{name[0].toUpperCase()}</div>
          </div>
        </header>

        <div className="content">
          {actionError && !form && <p className="auth-error">{actionError}</p>}

          {tab === 'home' && (
            <>
              <div className="welcome">
                <div>
                  <p className="date">{longDate(new Date())}</p>
                  <h1>Your food journal</h1>
                  <p className="subtitle">
                    {loading ? 'Loading...' : `${todaysMeals.length} ${todaysMeals.length === 1 ? 'meal' : 'meals'} recorded today.`}
                  </p>
                </div>
                <button className="add-button" onClick={() => openForm()}>
                  <Plus size={19} /> Add meal
                </button>
              </div>
              {!loading && !loadError && <h2 className="total">Today’s total: {totalCalories(todaysMeals)} cal</h2>}
              {list(todaysMeals, 'No meals recorded today. Add your first one.')}
              <section className="guide">
                <h2>A balanced plate</h2>
                <p>A general guide: about half vegetables and fruit, a quarter whole grains, and a quarter protein such as dal, beans, eggs, fish or meat. Choose water often.</p>
                <p>Needs differ from person to person. Ask a doctor or dietitian for personal advice.</p>
              </section>
            </>
          )}

          {tab === 'meals' && (
            <>
              <h1>My meals</h1>
              <input
                className="search"
                type="search"
                aria-label="Search meals"
                placeholder="Search by food or category"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {list(found, search ? 'No meals match your search.' : 'No meals recorded yet.')}
            </>
          )}

          {tab === 'history' && (
            <>
              <h1>Meal history</h1>
              {loading || loadError || !meals.length
                ? list([], 'Your recorded meals will appear here.')
                : Object.entries(days)
                    .sort(([a], [b]) => b.localeCompare(a))
                    .map(([key, items]) => (
                      <section className="history-day" key={key}>
                        <h2 className="history-date">
                          {key === 'unknown' ? 'Date unavailable' : longDate(new Date(`${key}T00:00:00`))}
                        </h2>
                        <p className="total">Total: {totalCalories(items)} cal</p>
                        {list(items)}
                      </section>
                    ))}
            </>
          )}

          {tab === 'profile' && (
            <div className="empty-state">
              <UserRound size={35} />
              <h2>{user.displayName || 'Your profile'}</h2>
              <p>{user.email}</p>
              <button className="add-button" onClick={() => signOut(auth).catch(console.error)}>
                <LogOut size={18} /> Sign out
              </button>
            </div>
          )}
        </div>
      </main>

      <nav className="mobile-nav">
        {TABS.map(([id, , label, Icon], index) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            style={{ order: index < 2 ? index : index + 1 }}
            onClick={() => setTab(id)}
          >
            <Icon /><span>{label}</span>
          </button>
        ))}
        <button className="mobile-add" style={{ order: 2 }} onClick={() => openForm()} aria-label="Add meal">
          <Plus />
        </button>
      </nav>

      {form && (
        <div className="modal-overlay" onClick={() => !saving && setForm(null)}>
          <form className="meal-form" onSubmit={handleSave} onClick={(e) => e.stopPropagation()}>
            <div className="form-heading">
              <h2>{form.id ? 'Edit meal' : 'Add a meal'}</h2>
              <button type="button" className="close-button" onClick={() => setForm(null)} disabled={saving} aria-label="Close">×</button>
            </div>
            <label htmlFor="food">Food name</label>
            <input id="food" value={form.name} onChange={change('name')} placeholder="e.g. Chicken momo" required autoFocus />
            <label htmlFor="detail">Details</label>
            <input id="detail" value={form.detail} onChange={change('detail')} placeholder="e.g. 8 pieces" />
            <label htmlFor="calories">Calories (optional)</label>
            <input id="calories" type="number" min="0" step="1" inputMode="numeric" value={form.calories} onChange={change('calories')} placeholder="e.g. 500" />
            <label htmlFor="category">Meal category</label>
            <select id="category" value={form.category} onChange={change('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            {actionError && <p className="auth-error">{actionError}</p>}
            <button type="submit" className="submit-button" disabled={saving}>
              {saving ? 'Saving...' : form.id ? 'Update meal' : 'Save meal'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined); // undefined means still checking

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) return <div className="auth-page"><p>Loading CalTrack...</p></div>;
  return user ? <Journal key={user.uid} user={user} /> : <Auth />;
}
