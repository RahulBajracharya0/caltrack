
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase';

export async function getMeals(userId) {
  const mealsRef = collection(db, 'users', userId, 'meals');

  const mealsQuery = query(
    mealsRef,
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(mealsQuery);

  return snapshot.docs.map((mealDoc) => ({
    id: mealDoc.id,
    ...mealDoc.data(),
  }));
}

export async function addMeal(userId, meal) {
  const mealsRef = collection(db, 'users', userId, 'meals');

  const mealData = {
    name: meal.name,
    detail: meal.detail || 'No details added',
    category: meal.category,
    calories: meal.calories ?? null,
    icon: meal.icon || '🍽️',
    createdAt: serverTimestamp(),
  };

  const result = await addDoc(mealsRef, mealData);

  return result.id;
}

export async function deleteMeal(userId, mealId) {
  await deleteDoc(
    doc(db, 'users', userId, 'meals', mealId)
  );
}

export async function updateMeal(userId, mealId, meal) {
  const mealRef = doc(db, 'users', userId, 'meals', mealId);

  await updateDoc(mealRef, {
    name: meal.name,
    detail: meal.detail || 'No details added',
    category: meal.category,
    calories: meal.calories ?? null,
  });
}
