import {
  STORE_INFO,
  TBC_CUSTOMIZATIONS,
  TBC_CATEGORIES,
  getTbcItem,
  getTbcAddon,
  getTbcTopping
} from './tbcMenuCatalog.js';

/**
 * Authoritative menu catalog in Indian Rupees (INR).
 * Exports both The Burger Company (Wardha) full menu and legacy custom-burger layer catalog.
 */

export const BURGER_CATEGORIES = [
  {
    id: 'bun',
    name: '1. Choose Your Bun',
    subtitle: 'Pick 1 base',
    selectionMode: 'single',
    required: true,
    items: [
      { id: 'bun-brioche', name: 'Toasted Brioche Bun', priceInr: 60, tag: 'Popular', color: '#E3A857', squareCatalogId: 'MOD_BUN_BRIOCHE' },
      { id: 'bun-sesame', name: 'Sesame Milk Bun', priceInr: 75, tag: 'Classic', color: '#D99B4E', squareCatalogId: 'MOD_BUN_SESAME' },
      { id: 'bun-multigrain', name: 'Multigrain Sourdough', priceInr: 80, tag: 'Artisan', color: '#B07D4B', squareCatalogId: 'MOD_BUN_MULTI' },
      { id: 'bun-lettuce', name: 'Crisp Lettuce Wrap', priceInr: 70, tag: 'Low-Carb', color: '#5F9E4A', squareCatalogId: 'MOD_BUN_LETTUCE' }
    ]
  },
  {
    id: 'patty',
    name: '2. Stack Your Patties',
    subtitle: 'Tap + to double or triple up (up to 4)',
    selectionMode: 'quantity',
    minTotal: 1,
    maxTotal: 4,
    items: [
      { id: 'patty-beef', name: 'Smashed Tenderloin Patty', priceInr: 140, tag: 'Juicy', color: '#6E3B2B', squareCatalogId: 'MOD_PATTY_BEEF' },
      { id: 'patty-chicken', name: 'Crispy Herb Chicken Patty', priceInr: 130, tag: 'Crunchy', color: '#C67D38', squareCatalogId: 'MOD_PATTY_CHICKEN' },
      { id: 'patty-paneer', name: 'Spiced Paneer & Corn Patty', priceInr: 120, tag: 'Veg', color: '#E4B14C', squareCatalogId: 'MOD_PATTY_PANEER' },
      { id: 'patty-portobello', name: 'Charred Mushroom & Bean Patty', priceInr: 125, tag: 'Vegan', color: '#5A463A', squareCatalogId: 'MOD_PATTY_VEGAN' }
    ]
  },
  {
    id: 'cheese',
    name: '3. Melt Some Cheese',
    subtitle: 'Stack up to 3 slices',
    selectionMode: 'quantity',
    minTotal: 0,
    maxTotal: 3,
    items: [
      { id: 'cheese-cheddar', name: 'Aged Cheddar', priceInr: 45, tag: 'Sharp', color: '#F5B324', squareCatalogId: 'MOD_CHEESE_CHEDDAR' },
      { id: 'cheese-gouda', name: 'Smoked Gouda', priceInr: 55, tag: 'Smoky', color: '#F2C14E', squareCatalogId: 'MOD_CHEESE_GOUDA' },
      { id: 'cheese-pepperjack', name: 'Pepper Jack', priceInr: 50, tag: 'Spicy', color: '#F7E396', squareCatalogId: 'MOD_CHEESE_PJACK' },
      { id: 'cheese-vegan', name: 'Vegan Cashew Melt', priceInr: 60, tag: 'Plant-Based', color: '#EFE1B1', squareCatalogId: 'MOD_CHEESE_VEGAN' }
    ]
  },
  {
    id: 'greens',
    name: '4. Greens & Slaw',
    subtitle: 'Fresh crunch and tang',
    selectionMode: 'multi',
    items: [
      { id: 'green-rocket', name: 'Wild Rocket', priceInr: 30, tag: 'Peppery', color: '#3E8E41', squareCatalogId: 'MOD_GREEN_ROCKET' },
      { id: 'green-coleslaw', name: 'House Coleslaw', priceInr: 40, tag: 'Creamy', color: '#E8DFC5', squareCatalogId: 'MOD_GREEN_COLESLAW' },
      { id: 'green-iceberg', name: 'Crisp Iceberg Lettuce', priceInr: 20, tag: 'Fresh', color: '#78C257', squareCatalogId: 'MOD_GREEN_ICEBERG' },
      { id: 'green-spinach', name: 'Baby Spinach', priceInr: 25, tag: 'Leafy', color: '#2F6F38', squareCatalogId: 'MOD_GREEN_SPINACH' }
    ]
  },
  {
    id: 'toppings',
    name: '5. Peppers, Pickles & Extras',
    subtitle: 'Customize the bite',
    selectionMode: 'multi',
    items: [
      { id: 'top-peppers', name: 'Roasted Bell Peppers', priceInr: 35, tag: 'Sweet Char', color: '#D93829', squareCatalogId: 'MOD_TOP_PEPPERS' },
      { id: 'top-jalapenos', name: 'Pickled Jalapeños', priceInr: 25, tag: 'Hot', color: '#4E8F3D', squareCatalogId: 'MOD_TOP_JALAPENOS' },
      { id: 'top-onions', name: 'Caramelised Onions', priceInr: 35, tag: 'Sweet', color: '#9E5B34', squareCatalogId: 'MOD_TOP_ONIONS' },
      { id: 'top-shallots', name: 'Crispy Fried Shallots', priceInr: 30, tag: 'Crunch', color: '#B57B45', squareCatalogId: 'MOD_TOP_SHALLOTS' },
      { id: 'top-pickles', name: 'Dill Pickles', priceInr: 20, tag: 'Tangy', color: '#618B3A', squareCatalogId: 'MOD_TOP_PICKLES' },
      { id: 'top-egg', name: 'Sunny-Side Farm Egg', priceInr: 45, tag: 'Rich', color: '#F9C22E', squareCatalogId: 'MOD_TOP_EGG' }
    ]
  },
  {
    id: 'sauces',
    name: '6. Finish With Sauces',
    subtitle: 'Pick your drizzles',
    selectionMode: 'multi',
    items: [
      { id: 'sauce-chipotle', name: 'Smoky Chipotle Mayo', priceInr: 0, tag: 'Included', color: '#D9643A', squareCatalogId: 'MOD_SAUCE_CHIPOTLE' },
      { id: 'sauce-aioli', name: 'Roasted Garlic Aioli', priceInr: 20, tag: 'Savory', color: '#F3E9C9', squareCatalogId: 'MOD_SAUCE_AIOLI' },
      { id: 'sauce-relish', name: 'Classic Burger Relish', priceInr: 0, tag: 'Included', color: '#C84B31', squareCatalogId: 'MOD_SAUCE_RELISH' },
      { id: 'sauce-truffle', name: 'Truffle Mustard', priceInr: 35, tag: 'Signature', color: '#C79F42', squareCatalogId: 'MOD_SAUCE_TRUFFLE' },
      { id: 'sauce-periperi', name: 'Fiery Peri-Peri', priceInr: 20, tag: 'Spicy', color: '#B8291E', squareCatalogId: 'MOD_SAUCE_PERI' }
    ]
  }
];

export const UPSELL_CATEGORIES = [
  {
    id: 'sides',
    name: 'Crispy Sides',
    subtitle: 'Made to share (or not)',
    items: [
      { id: 'side-masala-fries', name: 'Hand-Cut Masala Fries', priceInr: 119, description: 'Skin-on potatoes tossed in house spice dust', tag: 'Bestseller', squareCatalogId: 'ITEM_SIDE_MASALA_FRIES' },
      { id: 'side-truffle-fries', name: 'Truffle Parmesan Fries', priceInr: 169, description: 'White truffle oil, aged parmesan, parsley', tag: 'Chef Pick', squareCatalogId: 'ITEM_SIDE_TRUFFLE_FRIES' },
      { id: 'side-onion-rings', name: 'Beer-Battered Onion Rings', priceInr: 139, description: 'Golden crunch with smoky chipotle dip', tag: 'Crispy', squareCatalogId: 'ITEM_SIDE_ONION_RINGS' },
      { id: 'side-coleslaw-cup', name: 'Extra House Coleslaw Bowl', priceInr: 89, description: 'Crunchy cabbage, carrot & mustard-cream dressing', tag: 'Fresh', squareCatalogId: 'ITEM_SIDE_COLESLAW' }
    ]
  },
  {
    id: 'desserts',
    name: 'Sweet Finishes',
    subtitle: 'Baked fresh on site',
    items: [
      { id: 'dessert-choco-lava', name: 'Warm Choco-Lava Cookie', priceInr: 149, description: 'Gooey 70% dark chocolate center, sea salt flake', tag: 'Warm', squareCatalogId: 'ITEM_DES_LAVA_COOKIE' },
      { id: 'dessert-brownie', name: 'Salted Caramel Brownie', priceInr: 139, description: 'Fudge brownie ribboned with house caramel', tag: 'Rich', squareCatalogId: 'ITEM_DES_BROWNIE' },
      { id: 'dessert-biscoff', name: 'Biscoff Cheesecake Cup', priceInr: 179, description: 'Whipped mascarpone cream & spiced biscuit crumble', tag: 'Popular', squareCatalogId: 'ITEM_DES_BISCOFF' }
    ]
  },
  {
    id: 'drinks',
    name: 'Cold Drinks & Shakes',
    subtitle: 'Wash it down cold',
    items: [
      { id: 'drink-lime-cooler', name: 'Fresh Lime Mint Cooler', priceInr: 99, description: 'Crushed mint, Gondhoraj lime, sparkling fizz', tag: 'Refreshing', squareCatalogId: 'ITEM_DRK_LIME_COOLER' },
      { id: 'drink-peach-tea', name: 'Iced Peach Green Tea', priceInr: 109, description: 'Brewed slow with white peach puree', tag: 'Light', squareCatalogId: 'ITEM_DRK_PEACH_TEA' },
      { id: 'drink-choco-shake', name: 'Belgian Chocolate Thickshake', priceInr: 169, description: 'Double scoop gelato spun thick', tag: 'Indulgent', squareCatalogId: 'ITEM_DRK_CHOCO_SHAKE' },
      { id: 'drink-cold-brew', name: 'Sparkling Cold Brew Tonic', priceInr: 139, description: '18-hour single origin steep over tonic & orange peel', tag: 'Energizing', squareCatalogId: 'ITEM_DRK_COLD_BREW' }
    ]
  }
];

export const BURGER_PRESETS = [
  {
    id: 'preset-double-rocket',
    name: 'Double Cheddar Rocket & Slaw',
    tagline: '2 patties, cheddar, wild rocket, roasted peppers & coleslaw',
    config: {
      bun: 'bun-brioche',
      patties: { 'patty-beef': 2 },
      cheeses: { 'cheese-cheddar': 2 },
      greens: ['green-rocket', 'green-coleslaw'],
      toppings: ['top-peppers', 'top-pickles'],
      sauces: ['sauce-chipotle']
    }
  },
  {
    id: 'preset-chicken-crunch',
    name: 'Crispy Chicken & Slaw Stack',
    tagline: 'Herb chicken, pepper jack, coleslaw, jalapeños & garlic aioli',
    config: {
      bun: 'bun-sesame',
      patties: { 'patty-chicken': 1 },
      cheeses: { 'cheese-pepperjack': 1 },
      greens: ['green-coleslaw', 'green-iceberg'],
      toppings: ['top-jalapenos', 'top-shallots'],
      sauces: ['sauce-aioli', 'sauce-periperi']
    }
  },
  {
    id: 'preset-paneer-char',
    name: 'Double Paneer & Charred Pepper',
    tagline: '2 paneer patties, gouda, rocket, roasted peppers & truffle mustard',
    config: {
      bun: 'bun-multigrain',
      patties: { 'patty-paneer': 2 },
      cheeses: { 'cheese-gouda': 1 },
      greens: ['green-rocket'],
      toppings: ['top-peppers', 'top-onions'],
      sauces: ['sauce-truffle', 'sauce-relish']
    }
  }
];

const burgerItemsById = new Map();
for (const cat of BURGER_CATEGORIES) {
  for (const item of cat.items) {
    burgerItemsById.set(item.id, { ...item, categoryId: cat.id });
  }
}

const upsellItemsById = new Map();
for (const cat of UPSELL_CATEGORIES) {
  for (const item of cat.items) {
    upsellItemsById.set(item.id, { ...item, categoryId: cat.id });
  }
}

export function getBurgerItem(id) {
  return burgerItemsById.get(id) ?? null;
}

export function getUpsellItem(id) {
  return upsellItemsById.get(id) ?? null;
}

export {
  STORE_INFO,
  TBC_CUSTOMIZATIONS,
  TBC_CATEGORIES,
  getTbcItem,
  getTbcAddon,
  getTbcTopping
};

export function getPublicMenu() {
  return {
    currency: 'INR',
    currencySymbol: '₹',
    store: STORE_INFO,
    gstRate: STORE_INFO.gstRate,
    categories: TBC_CATEGORIES,
    customizations: TBC_CUSTOMIZATIONS,
    burgerCategories: BURGER_CATEGORIES,
    upsellCategories: UPSELL_CATEGORIES,
    presets: BURGER_PRESETS
  };
}
