// Ingredient format: "amount|name|aisle". Aisle: P produce, D dairy and eggs, M meat and fish, A pantry.
// Fridge items are P, D and M. Pantry items are A.

export const LEVELS = { 1: 'Lighter', 2: 'Balanced', 3: 'Super healthy' };
export const COMFORT_LEVELS = { 1: 'Indulgent', 2: 'Better', 3: 'Lighter' };

export const CRAVINGS = [
  { id: 'pizza', label: 'Pizza', icon: 'pizza' },
  { id: 'burgers', label: 'Burgers', icon: 'burgers' },
  { id: 'chinese', label: 'Chinese', icon: 'chinese' },
  { id: 'american', label: 'American', icon: 'american' },
  { id: 'mexican', label: 'Mexican', icon: 'mexican' },
  { id: 'italian', label: 'Italian', icon: 'italian' },
  { id: 'sushi', label: 'Sushi', icon: 'sushi' },
  { id: 'indian', label: 'Indian', icon: 'indian' },
  { id: 'salad', label: 'Salad', icon: 'salad' },
  { id: 'thai', label: 'Thai', icon: 'thai' },
  { id: 'chicken', label: 'Chicken', icon: 'chicken' },
  { id: 'fries', label: 'Fries', icon: 'fries' },
  { id: 'mac', label: 'Mac & cheese', icon: 'mac' },
  { id: 'icecream', label: 'Ice cream', icon: 'icecream' },
  { id: 'donuts', label: 'Donuts', icon: 'donuts' },
  { id: 'chips', label: 'Chips', icon: 'chips' },
  { id: 'soda', label: 'Soda', icon: 'soda' },
];

export { HEALTHY, COMFORT_NEW, GF_SWAPS } from './recipes.js';

// What a cooked recipe turns into in the fridge.
export const MEAL_NAMES = {
  'chicken-1': 'Buttermilk drumsticks', 'chicken-2': 'Chicken tenders', 'chicken-3': 'Almond chicken bites',
};

export const STARTER_KITCHEN = [
  { name: 'Eggs', place: 'fridge' }, { name: 'Spinach', place: 'fridge', soon: true },
  { name: 'Chicken thighs', place: 'fridge' }, { name: 'Greek yogurt', place: 'fridge' },
  { name: 'Milk', place: 'fridge' }, { name: 'Carrots', place: 'fridge' },
  { name: 'Brown rice', place: 'pantry' }, { name: 'Black beans', place: 'pantry' },
  { name: 'Olive oil', place: 'pantry' }, { name: 'Salt', place: 'pantry' }, { name: 'Black pepper', place: 'pantry' }, { name: 'Smoked paprika', place: 'pantry' }, { name: 'Garlic', place: 'pantry' }, { name: 'Soy sauce', place: 'pantry' },
];

export const STARTER_TIKTOKS = [
  { id: 't1', url: '', title: 'Lighter baked feta pasta', icon: 'italian', level: 2 },
  { id: 't2', url: '', title: 'Crispy "fried" chicken, air-fryer', icon: 'chicken', level: 1 },
  { id: 't3', url: '', title: 'Protein cookie dough bites', icon: 'donuts', level: 2 },
];

// Demo result when the AI scan isn't connected yet.
export const DEMO_SCAN = [
  { name: 'Eggs', place: 'fridge' }, { name: 'Milk', place: 'fridge' }, { name: 'Spinach', place: 'fridge' },
  { name: 'Bell pepper', place: 'fridge' }, { name: 'Cheddar', place: 'fridge' }, { name: 'Strawberries', place: 'fridge' },
  { name: 'Hot sauce', place: 'fridge', unsure: true }, { name: 'Brown rice', place: 'pantry' },
  { name: 'Chickpeas', place: 'pantry' }, { name: 'Peanut butter', place: 'pantry' }, { name: 'Rolled oats', place: 'pantry' },
];

export const AISLES = { P: 'Produce', D: 'Dairy and eggs', M: 'Meat and fish', A: 'Pantry', O: 'Other' };
