
import { useEffect, useState } from 'react';
import {
  Home,
  Plus,
  CalendarDays,
  UserRound,
  Utensils,
  Apple,
  ChevronRight,
  Leaf,
  LogOut,
  Trash2,
  Pencil
} from 'lucide-react';

import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Auth from './Auth';
import {
  getMeals,
  addMeal as saveMeal,
  deleteMeal as removeMeal,
  updateMeal as updateSavedMeal,
} from './services/mealService';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('home');

  const [meals, setMeals] = useState([]);
  const [mealsLoading, setMealsLoading] = useState(true);
  const [mealError, setMealError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [foodName, setFoodName] = useState('');
  const [foodDetail, setFoodDetail] = useState('');
  const [foodCategory, setFoodCategory] = useState('Breakfast');
  const handleDeleteMeal = async (mealId) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this meal?'
  );

  if (!confirmed) return;

  try {
    await removeMeal(user.uid, mealId);

    setMeals((prevMeals) =>
      prevMeals.filter((meal) => meal.id !== mealId)
    );
  } catch (error) {
    console.error('Error deleting meal:', error);
    setMealError('Could not delete meal. Please try again.');
  }
};

const handleEditMeal = (meal) => {
  setEditingMeal(meal);
  setFoodName(meal.name);
  setFoodDetail(meal.detail || '');
  setFoodCategory(meal.category || 'Breakfast');
  setShowForm(true);
};

const closeMealForm = () => {
  setShowForm(false);
  setEditingMeal(null);
  setFoodName('');
  setFoodDetail('');
  setFoodCategory('Breakfast');
};

const handleAddMeal = () => {
  setEditingMeal(null);
  setFoodName('');
  setFoodDetail('');
  setFoodCategory('Breakfast');
  setShowForm(true);
};

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);
    });

    return () => unsubscribe();
  }, []);
      useEffect(() => {
      if (!user) return;

      let cancelled = false;

      async function loadUserMeals() {
        setMealsLoading(true);
        setMealError('');

        try {
          const savedMeals = await getMeals(user.uid);

          if (!cancelled) {
            setMeals(savedMeals);
          }
        } catch (error) {
          console.error('Failed to load meals:', error);

          if (!cancelled) {
            setMealError('Could not load your meals. Please try again.');
          }
        } finally {
          if (!cancelled) {
            setMealsLoading(false);
          }
        }
      }

      loadUserMeals();

      return () => {
        cancelled = true;
      };
    }, [user]);

  const addMeal = async (e) => {
  e.preventDefault();

  if (!foodName.trim() || !user) return;

  try {
    setMealError('');

    const mealData = {
      name: foodName.trim(),
      detail: foodDetail.trim() || 'No details added',
      category: foodCategory,
    };

    if (editingMeal) {
      // Update existing meal
      await updateSavedMeal(user.uid, editingMeal.id, mealData);

      setMeals((previousMeals) =>
        previousMeals.map((meal) =>
          meal.id === editingMeal.id
            ? { ...meal, ...mealData }
            : meal
        )
      );
    } else {
      // Save new meal
      const mealId = await saveMeal(user.uid, {
        ...mealData,
        icon: '🍽️',
      });

      setMeals((previousMeals) => [
        {
          ...mealData,
          icon: '🍽️',
          id: mealId,
          createdAt: new Date(),
        },
        ...previousMeals,
      ]);
    }

    setFoodName('');
    setFoodDetail('');
    setFoodCategory('Breakfast');
    setEditingMeal(null);
    setShowForm(false);

  } catch (error) {
    console.error('Failed to save meal:', error);
    setMealError('Could not save your meal. Please try again.');
  }
};

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  if (checkingAuth) {
    return (
      <div className="auth-page">
        <p>Loading CalTrack...</p>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Leaf /></div>
          <h2>CalTrack</h2>
        </div>

        <nav>
          <button
            onClick={() => setActiveTab('home')}
            className={activeTab === 'home' ? 'active' : ''}
          >
            <Home size={19} /> Home
          </button>

          <button
            onClick={() => setActiveTab('meals')}
            className={activeTab === 'meals' ? 'active' : ''}
          >
            <Utensils size={19} /> My meals
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={activeTab === 'history' ? 'active' : ''}
          >
            <CalendarDays size={19} /> History
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={activeTab === 'profile' ? 'active' : ''}
          >
            <UserRound size={19} /> Profile
          </button>
        </nav>

        <div className="sidebar-footer">
          <Leaf size={17} />
          <span>Build healthy habits.</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="mobile-brand">
            <Leaf size={22} /> CalTrack
          </div>

          <div className="topbar-right">
            <span>{user.displayName || user.email}</span>
            <div className="avatar">
              {(user.displayName || user.email || 'U')[0].toUpperCase()}
            </div>
          </div>
        </header>

        <div className="content">
          {activeTab === 'home' && (
            <>
              <div className="welcome">
                <div>
                  <p className="date">{today}</p>
                  <h1>Your food journal</h1>
                  <p className="subtitle">
                    Keep track of what you eat throughout the day.
                  </p>
                </div>

                <button
                  className="add-button"
                  onClick={handleAddMeal}
                >
                  <Plus size={19} /> Add meal
                </button>
              </div>

              <section className="summary-card">
                <div className="summary-icon">
                  <Apple size={25} />
                </div>

                <div>
                  <p className="summary-label">Today's food journal</p>
                  <h2>{meals.length} meals recorded</h2>
                  <p className="summary-description">
                    Every meal is a new opportunity to learn about your nutrition.
                  </p>
                </div>
              </section>

              <div className="section-heading">
                <div>
                  <h2>Today's meals</h2>
                  <p>Your food entries for today</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActiveTab('meals')}
                >
                  View all <ChevronRight size={16} />
                </button>
              </div>

              
<div className="meal-list">
  {mealsLoading ? (
    <p>Loading your meals...</p>
  ) : mealError ? (
    <p className="auth-error">{mealError}</p>
  ) : meals.length === 0 ? (
    <div className="empty-state">
      <Utensils size={32} />
      <h3>No meals recorded yet</h3>
      <p>Add your first meal to get started.</p>
    </div>
  ) : (
    meals.map((meal) => (
      <div className="meal-card" key={meal.id}>
        <div className="meal-emoji">{meal.icon}</div>

        <div className="meal-info">
  <h3>{meal.name}</h3>
  <p>{meal.detail}</p>
</div>

<button
  className="edit-meal-btn"
  onClick={() => handleEditMeal(meal)}
  title="Edit meal"
  aria-label={`Edit ${meal.name}`}
>
  <Pencil size={18} />
</button>

<button
  className="delete-meal-btn"
  onClick={() => handleDeleteMeal(meal.id)}
  title="Delete meal"
  aria-label={`Delete ${meal.name}`}
>
  <Trash2 size={18} />
</button>

<div className="meal-meta">
          <span>{meal.category}</span>
          <small>
            {meal.createdAt
              ? (meal.createdAt.toDate
                  ? meal.createdAt.toDate()
                  : new Date(meal.createdAt)
                ).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : ''}
          </small>
        </div>
      </div>
    ))
  )}
</div>

            </>
          )}

          {activeTab === 'meals' && ( 
            <>
              <h1>My meals</h1>
              <p className="subtitle">All your recorded meals.</p>

              
<div className="meal-list">
  {mealsLoading ? (
    <p>Loading your meals...</p>
  ) : mealError ? (
    <p className="auth-error">{mealError}</p>
  ) : meals.length === 0 ? (
    <div className="empty-state">
      <Utensils size={32} />
      <h3>No meals recorded yet</h3>
      <p>Add your first meal to get started.</p>
    </div>
  ) : (
    meals.map((meal) => (
      <div className="meal-card" key={meal.id}>
        <div className="meal-emoji">{meal.icon}</div>

        <div className="meal-info">
  <h3>{meal.name}</h3>
  <p>{meal.detail}</p>
</div>

<button
  className="edit-meal-btn"
  onClick={() => handleEditMeal(meal)}
  title="Edit meal"
  aria-label={`Edit ${meal.name}`}
>
  <Pencil size={18} />
</button>

<button
  className="delete-meal-btn"
  onClick={() => handleDeleteMeal(meal.id)}
  title="Delete meal"
  aria-label={`Delete ${meal.name}`}
>
  <Trash2 size={18} />
</button>

<div className="meal-meta">
          <span>{meal.category}</span>
          <small>
            {meal.createdAt
              ? (meal.createdAt.toDate
                  ? meal.createdAt.toDate()
                  : new Date(meal.createdAt)
                ).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : ''}
          </small>
        </div>
      </div>
    ))
  )}
</div>

            </>
          )}

          {activeTab === 'history' && (
            <div className="empty-state">
              <CalendarDays size={35} />
              <h2>Meal history</h2>
              <p>Your previous daily food journals will appear here.</p>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="empty-state">
              <UserRound size={35} />
              <h2>{user.displayName || 'Your profile'}</h2>
              <p>{user.email}</p>

              <button className="add-button" onClick={handleLogout}>
                <LogOut size={18} /> Sign out
              </button>
            </div>
          )}
        </div>
      </main>

      <nav className="mobile-nav">
        <button onClick={() => setActiveTab('home')}>
          <Home /><span>Home</span>
        </button>

        <button onClick={() => setActiveTab('meals')}>
          <Utensils /><span>Meals</span>
        </button>

        <button
          className="mobile-add"
          onClick={handleAddMeal}
        >
          <Plus />
        </button>

        <button onClick={() => setActiveTab('history')}>
          <CalendarDays /><span>History</span>
        </button>

        <button onClick={() => setActiveTab('profile')}>
          <UserRound /><span>Profile</span>
        </button>
      </nav>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={closeMealForm}
        >
          <form
            className="meal-form"
            onSubmit={addMeal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="form-heading">
              <div>
                <h2>{editingMeal ? 'Edit meal' : 'Add a meal'}</h2>
                <p>
                  {editingMeal
                    ? 'Update your meal details.'
                    : 'Record what you ate.'}
                </p>
              </div>

              <button
                type="button"
                className="close-button"
                onClick={closeMealForm}
              >
                ×
              </button>
            </div>

            <label>Food name</label>
            <input
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="e.g. Chicken momo"
              required
            />

            <label>Details</label>
            <input
              value={foodDetail}
              onChange={(e) => setFoodDetail(e.target.value)}
              placeholder="e.g. 8 pieces"
            />

            <label>Meal category</label>
            <select
              value={foodCategory}
              onChange={(e) => setFoodCategory(e.target.value)}
            >
              <option>Breakfast</option>
              <option>Lunch</option>
              <option>Dinner</option>
              <option>Snack</option>
            </select>

            <button type="submit" className="submit-button">
              {editingMeal ? 'Update meal' : 'Save meal'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
