/**
 * Complete Store & Menu Catalog for The Burger Company — Wardha (INR).
 */

export const STORE_INFO = {
  name: 'The Burger Company (Wardha)',
  shortName: 'TBC Wardha',
  tagline: 'Crafted Fresh · Street Bold · 100% Craving Worthy',
  address: 'N/S Sewagram Petroleum, Near Wardha Railway Station, Shastri Chowk, Wardha 442001',
  whatsappPhone: '919366585338',
  displayPhones: ['919366585338', '9322122502'],
  gstRate: 0.05,
  gstLabel: '5% GST',
  currency: 'INR',
  currencySymbol: '₹'
};

export const TBC_CUSTOMIZATIONS = {
  addons: [
    { id: 'addon-cheese-slice', name: 'Cheese Slice', priceInr: 20, appliesTo: ['burger', 'sandwich', 'fries', 'pasta', 'appetizer', 'crunchos', 'pizza'] },
    { id: 'addon-cheese-dip', name: 'Cheese Dip', priceInr: 30, appliesTo: ['burger', 'sandwich', 'fries', 'appetizer', 'fried-chicken', 'momos', 'crunchos', 'pizza'] },
    { id: 'addon-tandoori-dip', name: 'Tandoori Dip', priceInr: 30, appliesTo: ['burger', 'sandwich', 'fries', 'appetizer', 'fried-chicken', 'momos', 'crunchos', 'pizza'] },
    { id: 'addon-korean-dip', name: 'Korean BBQ Dip', priceInr: 30, appliesTo: ['burger', 'sandwich', 'fries', 'appetizer', 'fried-chicken', 'momos', 'crunchos', 'pizza'] },
    { id: 'addon-whipped-cream', name: 'Whipped Cream', priceInr: 29, appliesTo: ['milkshake', 'cold-coffee', 'dessert'] }
  ],
  combo: {
    id: 'combo-meal',
    name: 'Make It a Meal (Fries + Pepsi)',
    priceInr: 99,
    appliesTo: ['burger', 'sandwich', 'crunchos']
  },
  spiceLevels: ['Mild', 'Medium', 'Fiery'],
  extraToppings: [
    { id: 'extra-jalapenos', name: 'Pickled Jalapeños', priceInr: 20, veg: true, appliesTo: ['burger', 'pizza', 'sandwich', 'fries', 'pasta'] },
    { id: 'extra-olives-corn', name: 'Olives & Sweet Corn', priceInr: 25, veg: true, appliesTo: ['pizza', 'pasta', 'sandwich', 'fries'] },
    { id: 'extra-mozzarella', name: 'Extra Mozzarella Melt', priceInr: 35, veg: true, appliesTo: ['pizza', 'burger', 'sandwich', 'pasta', 'fries'] },
    { id: 'extra-paneer', name: 'Tandoori Paneer Cubes', priceInr: 40, veg: true, appliesTo: ['pizza', 'burger', 'sandwich', 'pasta'] },
    { id: 'extra-chicken', name: 'Herb Grilled Chicken', priceInr: 50, veg: false, appliesTo: ['pizza', 'burger', 'sandwich', 'pasta'] }
  ]
};

export const TBC_CATEGORIES = [
  {
    id: 'veg-burgers',
    name: 'Veg Burgers',
    subtitle: 'Crispy herb, makhani & volcano-inspired veg stacks',
    customizerType: 'burger',
    image: '/images/veg-rockstar.png',
    fallbackImage: '/images/veg-burger.svg',
    accent: '#2A9D8F',
    items: [
      { id: 'veg-rockstar', name: 'Veg Rockstar', priceInr: 59, veg: true, tag: 'Value Hit', image: '/images/veg-rockstar.png', description: 'Crispy aloo-herb patty, tangy house mayo & crisp lettuce.' },
      { id: 'veg-snacker', name: 'Veg Snacker', priceInr: 89, veg: true, tag: 'Light Bite', description: 'Golden veggie patty with creamy garlic sauce & fresh onion.' },
      { id: 'veg-makhani', name: 'Veg Makhani', priceInr: 109, veg: true, tag: 'Desi Twist', description: 'Rich butter-makhani glaze over crispy veg patty & pickled crunch.' },
      { id: 'punjabi-gabru', name: 'Punjabi Gabru', priceInr: 109, veg: true, tag: 'Bold Spice', description: 'Spiced North Indian masala patty, mint chutney & crispy onions.' },
      { id: 'korean-king', name: 'Korean King', priceInr: 149, veg: true, tag: 'Trending', image: '/images/korean-king.png', description: 'Sweet-spicy gochujang glaze, sesame slaw & double crunch.' },
      { id: 'mexican-marvel', name: 'Mexican Marvel', priceInr: 159, veg: true, tag: 'Zesty', description: 'Salsa, jalapeños, chipotle drizzle & crispy nacho crunch.' },
      { id: 'veg-mighty-cheese', name: 'Veg Mighty Cheese', priceInr: 189, veg: true, tag: 'Loaded', image: '/images/cheese-volcano.png', description: 'Double-thick veg patty drenched in molten cheese sauce.' },
      { id: 'tandoori-paneer', name: 'Tandoori Paneer', priceInr: 199, veg: true, tag: 'Chef Special', image: '/images/tandoori-paneer.png', description: 'Char-grilled smoky tandoori paneer slab, mint mayo & crunchy slaw.' }
    ]
  },
  {
    id: 'cheese-volcano',
    name: 'Cheese Volcano Burgers',
    subtitle: 'Molten cheese erupting with every single bite',
    customizerType: 'burger',
    image: '/images/cheese-volcano.png',
    fallbackImage: '/images/volcano-burger.svg',
    accent: '#F5B700',
    items: [
      { id: 'texas-cheese-volcano', name: 'Texas Cheese Volcano', priceInr: 159, veg: true, tag: 'Bestseller', description: 'Signature smoky BBQ glaze & overflowing warm cheddar volcano.' },
      { id: 'fiery-cheese-volcano', name: 'Fiery Cheese Volcano', priceInr: 159, veg: true, tag: 'Spicy Melt', description: 'Molten cheese core kicked up with red chilli & jalapeño heat.' }
    ]
  },
  {
    id: 'nonveg-burgers',
    name: 'Non-Veg Burgers',
    subtitle: 'Juicy crispy & char-grilled chicken stacks',
    customizerType: 'burger',
    image: '/images/crispy-chicken.png',
    fallbackImage: '/images/nonveg-burger.svg',
    accent: '#E63946',
    items: [
      { id: 'crispy-chicken', name: 'Crispy Chicken', priceInr: 99, veg: false, tag: 'Classic', image: '/images/crispy-chicken.png', description: 'Crunchy buttermilk chicken fillet, iceberg lettuce & pepper mayo.' },
      { id: 'butter-chicken-burger', name: 'Butter Chicken', priceInr: 129, veg: false, tag: 'Desi Hit', description: 'Tender chicken patty coated in velvety makhani butter gravy.' },
      { id: 'fried-chicken-snacker', name: 'Fried Chicken Snacker', priceInr: 139, veg: false, tag: 'Crunch', description: 'Southern-spiced fried fillet, pickles & signature burger sauce.' },
      { id: 'korean-bbq-chicken', name: 'Korean BBQ Grilled Chicken', priceInr: 189, veg: false, tag: 'Smoky Sweet', image: '/images/korean-king.png', description: 'Flame-grilled chicken glazed in sticky Korean BBQ & toasted sesame.' },
      { id: 'tandoori-grilled-chicken', name: 'Tandoori Grilled Chicken', priceInr: 189, veg: false, tag: 'Chargrilled', description: 'Juicy tandoori-marinated chicken breast, mint drizzle & onions.' },
      { id: 'chicken-mighty-cheese', name: 'Chicken Mighty Cheese', priceInr: 199, veg: false, tag: 'Ultimate', description: 'Loaded fried chicken fillet smothered in double cheese melt.' }
    ]
  },
  {
    id: 'crunchos',
    name: 'Crunchos',
    subtitle: 'Shatteringly crisp signature crunch burgers',
    customizerType: 'crunchos',
    image: '/images/cheese-crunchos.png',
    fallbackImage: '/images/crunchos.svg',
    accent: '#F77F00',
    items: [
      { id: 'mr-crunchos', name: 'Mr. Crunchos', priceInr: 199, veg: true, tag: 'Signature', description: 'Ultra-crispy layered veg crunch patty, tortilla chips & cheese drip.' },
      { id: 'cheese-chicken-crunchos', name: 'Cheese Chicken Crunchos', priceInr: 209, veg: false, tag: 'Loaded Crunch', description: 'Double-breaded crispy chicken, nacho crunch & warm cheddar pour.' }
    ]
  },
  {
    id: 'pizzas',
    name: 'Pizzas',
    subtitle: 'Hand-stretched crusts with molten mozzarella',
    customizerType: 'pizza',
    image: '/images/cheese-burst-pizza.png',
    fallbackImage: '/images/pizza.svg',
    accent: '#E63946',
    items: [
      { id: 'margherita-pizza', name: 'Margherita Pizza', priceInr: 179, veg: true, tag: 'Classic', description: 'San Marzano style tomato base, fresh mozzarella & basil oil.' },
      { id: 'veg-overloaded-pizza', name: 'Veg Overloaded Pizza', priceInr: 209, veg: true, tag: 'Loaded', description: 'Bell peppers, sweet corn, onions, black olives, jalapeños & mozzarella.' },
      { id: 'peppy-paneer-pizza', name: 'Peppy Paneer Pizza', priceInr: 229, veg: true, tag: 'Bestseller', description: 'Spiced paneer cubes, crisp capsicum & red paprika.' },
      { id: 'cheesy-chicken-pizza', name: 'Cheesy Chicken Pizza', priceInr: 249, veg: false, tag: 'Extra Cheese', description: 'Herb-roasted chicken chunks under a blanket of double cheese.' },
      { id: 'tandoori-chicken-pizza', name: 'Tandoori Chicken Pizza', priceInr: 249, veg: false, tag: 'Smoky', description: 'Charred tandoori chicken, red onion rings & mint-chilli swirl.' }
    ]
  },
  {
    id: 'fries',
    name: 'Fries',
    subtitle: 'Golden skin-on crunch, served hot',
    customizerType: 'fries',
    image: '/images/peri-peri-fries.png',
    fallbackImage: '/images/fries.svg',
    accent: '#F5B700',
    items: [
      {
        id: 'salted-fries',
        name: 'Salted Fries',
        priceInr: 79,
        veg: true,
        tag: 'Crispy',
        description: 'Classic golden fries dusted with sea salt.',
        variants: [
          { id: 'small', label: 'Small', priceInr: 79 },
          { id: 'regular', label: 'Regular', priceInr: 99 }
        ]
      },
      {
        id: 'peri-peri-fries',
        name: 'Peri Peri Fries',
        priceInr: 89,
        veg: true,
        tag: 'Zesty Shake',
        description: 'Hot crispy fries tossed in fiery African peri-peri spice.',
        variants: [
          { id: 'small', label: 'Small', priceInr: 89 },
          { id: 'regular', label: 'Regular', priceInr: 109 }
        ]
      },
      {
        id: 'tbc-cheese-loaded-fries',
        name: 'TBC Cheese Loaded Fries',
        priceInr: 149,
        veg: true,
        tag: 'House Favorite',
        description: 'Fries drowned in warm cheddar sauce, jalapeños & house drizzle.',
        variants: [
          { id: 'small', label: 'Small', priceInr: 149 },
          { id: 'regular', label: 'Regular', priceInr: 189 }
        ]
      }
    ]
  },
  {
    id: 'appetizers',
    name: 'Appetizers',
    subtitle: 'Hot shareables straight from the fryer & oven',
    customizerType: 'appetizer',
    image: '/images/appetizers.png',
    fallbackImage: '/images/appetizers.svg',
    accent: '#E07A5F',
    items: [
      { id: 'pizza-pockets', name: 'Pizza Pockets (3pcs)', priceInr: 119, veg: true, tag: '3 pcs', description: 'Crisp golden parcels stuffed with pizza sauce, corn & mozzarella.' },
      { id: 'cheese-garlic-breads', name: 'Cheese Garlic Breads (4pcs)', priceInr: 145, veg: true, tag: '4 pcs', description: 'Toasted herb-garlic bread topped with bubbling mozzarella.' },
      {
        id: 'chicken-nuggets',
        name: 'Chicken Nuggets',
        priceInr: 169,
        veg: false,
        tag: '6 / 9 pcs',
        description: 'Tender all-white meat chicken bites in a crisp golden coat.',
        variants: [
          { id: '6pcs', label: '6 pcs', priceInr: 169 },
          { id: '9pcs', label: '9 pcs', priceInr: 209 }
        ]
      },
      { id: 'onion-rings', name: 'Onion Rings (5pcs)', priceInr: 149, veg: true, tag: '5 pcs', description: 'Thick-cut sweet onion rings fried to an airy golden crunch.' }
    ]
  },
  {
    id: 'fried-chicken',
    name: 'Fried Chicken',
    subtitle: 'Juicy inside, shatter-crisp outside',
    customizerType: 'fried-chicken',
    image: '/images/fried-chicken-basket.png',
    fallbackImage: '/images/fried-chicken.svg',
    accent: '#D62828',
    items: [
      {
        id: 'chicken-popcorn',
        name: 'Chicken Popcorn',
        priceInr: 99,
        veg: false,
        tag: 'Bite-Sized',
        description: 'Poppable seasoned chicken bites with TBC spice dust.',
        variants: [
          { id: 'regular', label: 'Regular', priceInr: 99 },
          { id: 'large', label: 'Large', priceInr: 169 }
        ]
      },
      {
        id: 'chicken-strips',
        name: 'Chicken Strips',
        priceInr: 119,
        veg: false,
        tag: '3 / 6 pcs',
        description: 'Crispy boneless chicken tenders served piping hot.',
        variants: [
          { id: '3pcs', label: '3 pcs', priceInr: 119 },
          { id: '6pcs', label: '6 pcs', priceInr: 219 }
        ]
      },
      { id: 'wings-peri-peri', name: 'Chicken Wings Peri Peri', priceInr: 109, veg: false, tag: 'Fiery', description: 'Crispy wings tossed in tangy red peri-peri dry rub.' },
      { id: 'wings-korean-bbq', name: 'Chicken Wings Korean BBQ', priceInr: 119, veg: false, tag: 'Glazed', description: 'Sticky-sweet Korean BBQ glazed wings with sesame.' }
    ]
  },
  {
    id: 'pastas',
    name: 'Pastas',
    subtitle: 'Creamy penne bowls baked rich',
    customizerType: 'pasta',
    image: '/images/pasta.png',
    fallbackImage: '/images/pasta.svg',
    accent: '#F4A261',
    items: [
      {
        id: 'white-sauce-pasta',
        name: 'White Sauce Pasta',
        priceInr: 229,
        veg: true,
        tag: 'Alfredo',
        description: 'Velvety garlic-parmesan cream penne with sweet corn & herbs.',
        variants: [
          { id: 'veg', label: 'Veg', priceInr: 229, veg: true },
          { id: 'chicken', label: 'Chicken', priceInr: 259, veg: false }
        ]
      },
      {
        id: 'pink-sauce-pasta',
        name: 'Pink Sauce Pasta',
        priceInr: 229,
        veg: true,
        tag: 'Creamy Tang',
        description: 'Rich tomato-alfredo blush sauce with peppers & oregano.',
        variants: [
          { id: 'veg', label: 'Veg', priceInr: 229, veg: true },
          { id: 'chicken', label: 'Chicken', priceInr: 259, veg: false }
        ]
      }
    ]
  },
  {
    id: 'sandwiches',
    name: 'Sandwiches',
    subtitle: 'Grilled triple-layer toasties',
    customizerType: 'sandwich',
    image: '/images/sandwich.png',
    fallbackImage: '/images/sandwich.svg',
    accent: '#2A9D8F',
    items: [
      { id: 'veg-cheese-sandwich', name: 'Veg Cheese Sandwich', priceInr: 159, veg: true, tag: 'Classic', description: 'Crunchy cucumber, capsicum, onion & melted cheese.' },
      { id: 'paneer-tikka-sandwich', name: 'Paneer Tikka Sandwich', priceInr: 179, veg: true, tag: 'Smoky', description: 'Charred paneer tikka filling, mint chutney & grilled crunch.' },
      { id: 'peri-peri-paneer-sandwich', name: 'Peri Peri Paneer Sandwich', priceInr: 179, veg: true, tag: 'Spicy', description: 'Zesty peri-peri tossed paneer & creamy cheese spread.' },
      { id: 'tandoori-chicken-sandwich', name: 'Tandoori Chicken Sandwich', priceInr: 179, veg: false, tag: 'Bestseller', description: 'Shredded tandoori chicken, peppers & garlic mayo.' }
    ]
  },
  {
    id: 'momos',
    name: 'Momos (5pcs)',
    subtitle: 'Steaming hot or crisp dumplings with fiery chutney',
    customizerType: 'momos',
    image: '/images/momos.png',
    fallbackImage: '/images/momos.svg',
    accent: '#E76F51',
    items: [
      { id: 'veg-momos', name: 'Veg Momos (5pcs)', priceInr: 109, veg: true, tag: '5 pcs', description: '5 juicy spiced vegetable dumplings with red chilli dip.' },
      { id: 'chicken-momos', name: 'Chicken Momos (5pcs)', priceInr: 119, veg: false, tag: '5 pcs', description: '5 savory minced chicken momos served with spicy momo chutney.' }
    ]
  },
  {
    id: 'coolers',
    name: 'Coolers',
    subtitle: 'Ice-cold sparkling refreshers',
    customizerType: 'drink',
    image: '/images/coolers.png',
    fallbackImage: '/images/coolers.svg',
    accent: '#00B4D8',
    items: [
      { id: 'lit-lemon-iced-tea', name: 'L.I.T Lemon Iced Tea', priceInr: 89, veg: true, tag: 'Chilled', description: 'Crisp brewed tea shaken with zesty lemon & ice.' },
      { id: 'green-apple-mojito', name: 'Green Apple Mojito', priceInr: 109, veg: true, tag: 'Tangy', description: 'Tart green apple, crushed mint & sparkling fizz.' },
      { id: 'kaccha-aam', name: 'Kaccha Aam', priceInr: 109, veg: true, tag: 'Chatpata', description: 'Raw mango cooler with black salt & jeera punch.' },
      { id: 'chilli-guava', name: 'Chilli Guava', priceInr: 109, veg: true, tag: 'Street Hit', description: 'Pink guava nectar with a spicy chilli-salt rim vibe.' },
      { id: 'blueberry-lemonade', name: 'Blueberry Lemonade', priceInr: 129, veg: true, tag: 'Fruity', description: 'Sweet blueberry compote swirled into fresh lemonade.' },
      { id: 'virgin-mojito', name: 'Virgin Mojito', priceInr: 139, veg: true, tag: 'Classic', description: 'Fresh muddled mint, lime wedges & soda.' },
      { id: 'masala-lemonade', name: 'Masala Lemonade', priceInr: 139, veg: true, tag: 'Spiced', description: 'Indian spiced shikanji fizz served ice-cold.' }
    ]
  },
  {
    id: 'injectors',
    name: 'Injectors',
    subtitle: 'Interactive flavor-shot coolers',
    customizerType: 'drink',
    image: '/images/injectors.png',
    fallbackImage: '/images/injectors.svg',
    accent: '#3A86FF',
    items: [
      { id: 'blue-ocean-injector', name: 'Blue Ocean Injector', priceInr: 159, veg: true, tag: 'Signature', description: 'Citrusy blue curacao fizz with flavor-loaded injector shot.' },
      { id: 'watermelon-injector', name: 'Watermelon Injector', priceInr: 159, veg: true, tag: 'Refreshing', description: 'Juicy watermelon cooler topped with an interactive syrup syringe.' },
      { id: 'green-apple-injector', name: 'Green Apple Injector', priceInr: 159, veg: true, tag: 'Crisp', description: 'Sparkling apple refresher with tangy green apple injector.' }
    ]
  },
  {
    id: 'cold-coffee',
    name: 'Cold Coffee',
    subtitle: 'Thick, frothy blended coffee',
    customizerType: 'cold-coffee',
    image: '/images/cold-coffee.png',
    fallbackImage: '/images/cold-coffee.svg',
    accent: '#6F4E37',
    items: [
      { id: 'classic-cold-coffee', name: 'Classic Cold Coffee', priceInr: 129, veg: true, tag: 'Classic', description: 'Rich espresso blend whipped creamy with chilled milk.' },
      { id: 'hazelnut-cold-coffee', name: 'Hazelnut Cold Coffee', priceInr: 139, veg: true, tag: 'Nutty', description: 'Roasted hazelnut syrup spun into velvety iced coffee.' }
    ]
  },
  {
    id: 'milkshakes',
    name: 'Milkshakes',
    subtitle: 'Thick gelato-style shakes (add Whipped Cream +₹29)',
    customizerType: 'milkshake',
    image: '/images/milkshakes.png',
    fallbackImage: '/images/milkshakes.svg',
    accent: '#FF4D6D',
    items: [
      { id: 'strawberry-shake', name: 'Strawberry Milkshake', priceInr: 139, veg: true, tag: 'Berry', description: 'Creamy pink strawberry shake spun thick & cold.' },
      { id: 'butterscotch-shake', name: 'Butterscotch Milkshake', priceInr: 139, veg: true, tag: 'Caramel', description: 'Golden butterscotch praline crunch in thick milkshakes.' },
      { id: 'black-forest-shake', name: 'Black Forest Milkshake', priceInr: 149, veg: true, tag: 'Choco Cherry', description: 'Rich cocoa & cherry fusion inspired by the classic gateau.' },
      { id: 'choco-oreo-shake', name: 'Choco Oreo Milkshake', priceInr: 159, veg: true, tag: 'Bestseller', description: 'Crushed Oreo cookies blended with dark chocolate shake.' }
    ]
  },
  {
    id: 'desserts',
    name: 'Desserts',
    subtitle: 'Warm waffles & cool scoops',
    customizerType: 'dessert',
    image: '/images/desserts.png',
    fallbackImage: '/images/desserts.svg',
    accent: '#9B5DE5',
    items: [
      { id: 'ice-cream-scoop', name: 'Ice Cream Scoop', priceInr: 59, veg: true, tag: 'Cool Treat', description: 'Generous scoop of creamy vanilla bean or chocolate ice cream.' },
      { id: 'crunchy-choco-oreo-waffle', name: 'Crunchy Choco Oreo Waffle', priceInr: 139, veg: true, tag: 'Warm & Crisp', description: 'Fresh Belgian waffle loaded with dark chocolate & Oreo crumble.' },
      { id: 'nutella-waffle', name: 'Nutella Waffle', priceInr: 179, veg: true, tag: 'Indulgent', description: 'Crisp golden waffle smothered in warm hazelnut Nutella.' }
    ]
  },
  {
    id: 'hot-beverages',
    name: 'Hot Beverages',
    subtitle: 'Freshly brewed comfort in a cup',
    customizerType: 'drink',
    image: '/images/hot-coffee.png',
    fallbackImage: '/images/hot-coffee.svg',
    accent: '#8D5524',
    items: [
      { id: 'hot-coffee', name: 'Hot Coffee', priceInr: 79, veg: true, tag: 'Fresh Brew', description: 'Steaming frothy cappuccino-style house coffee.' }
    ]
  }
];

const tbcItemsById = new Map();
for (const cat of TBC_CATEGORIES) {
  for (const item of cat.items) {
    tbcItemsById.set(item.id, {
      ...item,
      categoryId: cat.id,
      categoryName: cat.name,
      customizerType: cat.customizerType,
      image: item.image || cat.image,
      fallbackImage: item.fallbackImage || cat.fallbackImage
    });
  }
}

const tbcAddonsById = new Map(TBC_CUSTOMIZATIONS.addons.map((a) => [a.id, a]));
const tbcToppingsById = new Map(TBC_CUSTOMIZATIONS.extraToppings.map((t) => [t.id, t]));

export function getTbcItem(id) {
  return tbcItemsById.get(id) ?? null;
}

export function getTbcAddon(id) {
  return tbcAddonsById.get(id) ?? null;
}

export function getTbcTopping(id) {
  return tbcToppingsById.get(id) ?? null;
}
