// Preset stores for grocery list
export const STORES = ["Pilgrim's", 'Costco', 'Grocery Store']

// Produce keywords that default to Pilgrim's
const PRODUCE_KEYWORDS = [
  'apple', 'apricot', 'avocado', 'banana', 'berry', 'blackberry', 'blueberry',
  'broccoli', 'cabbage', 'cantaloupe', 'carrot', 'cauliflower', 'celery',
  'cherry', 'clementine', 'corn', 'cucumber', 'date', 'eggplant', 'fig',
  'garlic', 'ginger', 'grape', 'grapefruit', 'greens', 'honeydew', 'jalapeno',
  'kale', 'kiwi', 'leek', 'lemon', 'lettuce', 'lime', 'mandarin', 'mango', 'melon',
  'mushroom', 'nectarine', 'onion', 'orange', 'papaya', 'parsnip', 'peach',
  'pear', 'pepper', 'pineapple', 'plum', 'pomegranate', 'potato', 'radish',
  'raspberry', 'romaine', 'scallion', 'shallot', 'spinach', 'sprout', 'squash',
  'strawberry', 'sweet potato', 'tangerine', 'tomato', 'turnip', 'watermelon',
  'yam', 'zucchini', 'arugula', 'asparagus', 'beet', 'bell pepper', 'brussels sprout',
  'butter lettuce', 'butternut squash', 'chive', 'cranberry', 'green bean', 'green onion',
  'snap pea', 'corn on the cob',
  // herbs
  'basil', 'cilantro', 'dill', 'herb', 'mint', 'oregano', 'parsley',
  'rosemary', 'sage', 'thyme',
  // general
  'produce', 'fruit', 'vegetable', 'veggie', 'salad',
]

// Item-to-location mapping for auto-adding checked grocery items to inventory.
// Keywords match whole words, never pieces of them ("ham" is not in "shampoo").
// The longest phrase wins, then the one nearest the end of the name, because
// that is the thing itself: "garlic powder", "orange juice", "potato chips".
const LOCATION_RULES = [
  // Fridge: produce (reuse existing PRODUCE_KEYWORDS)
  { keywords: PRODUCE_KEYWORDS, location: 'fridge', category: 'Fresh Produce' },
  // Fridge: dairy
  { keywords: ['milk', 'cream cheese', 'sour cream', 'half and half', 'half & half', 'half&half', 'h&h', 'heavy cream', 'whipping cream', 'cream', 'cheese', 'yogurt', 'butter', 'egg', 'eggs', 'cottage', 'mozzarella', 'parmesan', 'cheddar', 'provolone', 'swiss', 'gouda', 'brie', 'ricotta', 'feta', 'buttermilk', 'string cheese'], location: 'fridge', category: 'Dairy' },
  // Fridge: deli
  { keywords: ['deli', 'ham', 'turkey breast', 'deli turkey', 'deli chicken', 'sliced turkey', 'salami', 'pepperoni', 'prosciutto', 'lunch meat', 'roast beef'], location: 'fridge', category: 'Deli Meat' },
  // Fridge: bacon
  { keywords: ['bacon', 'bacon bits'], location: 'fridge', category: 'Bacon' },
  // Fridge: beverages
  { keywords: ['juice', 'kombucha', 'creamer', 'almond milk', 'oat milk'], location: 'fridge', category: 'Beverages' },
  // Fridge: condiments
  { keywords: ['ranch', 'ketchup', 'mustard', 'mayo', 'mayonnaise', 'hot sauce', 'soy sauce', 'sriracha', 'salsa', 'hummus', 'guacamole', 'pesto', 'relish', 'horseradish', 'tartar sauce', 'salad dressing', 'dressing', 'pickle', 'dijon mustard', 'jam', 'jelly'], location: 'fridge', category: 'Condiments' },
  // Fridge: broth
  { keywords: ['broth', 'stock', 'chicken broth', 'chicken stock', 'beef broth', 'beef stock', 'vegetable broth', 'vegetable stock', 'bone broth', 'bouillon'], location: 'fridge', category: 'Broth/Stock' },
  // Fridge: bread (fresh)
  { keywords: ['bread', 'tortilla', 'pita', 'naan', 'bagel', 'english muffin', 'bun', 'hot dog bun', 'roll', 'croissant'], location: 'fridge', category: 'Bread' },
  // Freezer: meats (check before generic frozen)
  { keywords: ['chicken breast', 'chicken thigh', 'chicken wing', 'chicken tender', 'chicken drum', 'whole chicken', 'chicken'], location: 'freezer', category: 'Chicken' },
  { keywords: ['ground beef', 'ground turkey', 'ground chicken', 'ground pork', 'italian sausage', 'breakfast sausage', 'kielbasa', 'bratwurst', 'chorizo', 'sausage', 'hot dog', 'corn dog'], location: 'freezer', category: 'Ground Meat' },
  { keywords: ['steak', 'ribeye', 'ny strip', 'sirloin', 'flank', 'brisket', 'chuck roast', 'short rib', 't-bone', 'beef', 'stew meat'], location: 'freezer', category: 'Beef' },
  { keywords: ['pork chop', 'pork tenderloin', 'pork shoulder', 'pork rib', 'pork loin', 'pork butt', 'pork'], location: 'freezer', category: 'Pork' },
  { keywords: ['turkey breast', 'whole turkey', 'turkey cutlet', 'turkey'], location: 'freezer', category: 'Turkey' },
  { keywords: ['salmon', 'tilapia', 'cod', 'halibut', 'mahi', 'tuna steak', 'swordfish', 'trout', 'fish'], location: 'freezer', category: 'Fish' },
  { keywords: ['shrimp', 'scallop', 'crab', 'lobster', 'clam', 'mussel', 'calamari'], location: 'freezer', category: 'Seafood' },
  { keywords: ['frozen', 'ice cream', 'popsicle', 'frozen pizza', 'frozen waffle', 'frozen fries', 'tater tot', 'hot pocket', 'tv dinner', 'pizza', 'waffle', 'fries', 'french fries', 'sweet potato fries', 'nugget', 'chicken nugget', 'cool whip'], location: 'freezer', category: 'Frozen Meals' },
  // Pantry
  { keywords: ['pasta', 'spaghetti', 'penne', 'fettuccine', 'linguine', 'rigatoni', 'macaroni', 'rotini', 'farfalle', 'orzo', 'lasagna', 'angel hair', 'elbow', 'noodle', 'ramen', 'mac and cheese', 'macaroni and cheese'], location: 'pantry', category: 'Pasta' },
  { keywords: ['canned', 'can of', 'cans of', 'beans', 'chickpea', 'lentil', 'diced tomato', 'crushed tomato', 'tomato paste', 'tomato sauce', 'coconut milk', 'tuna', 'soup', 'black bean', 'kidney bean', 'pinto bean', 'refried bean', 'enchilada', 'rotel', 'chicken soup', 'tomato soup', 'beef stew', 'san marzano tomato', 'peeled tomato'], location: 'pantry', category: 'Canned Goods' },
  { keywords: ['rice', 'flour', 'sugar', 'oats', 'oatmeal', 'quinoa', 'cereal', 'granola', 'cornmeal', 'panko', 'breadcrumb', 'bread crumb', 'corn flakes', 'couscous', 'pancake mix', 'protein powder'], location: 'pantry', category: 'Dry Goods' },
  { keywords: ['chips', 'crackers', 'pretzels', 'popcorn', 'granola bar', 'snack', 'trail mix', 'nuts', 'almonds', 'cashews', 'peanuts', 'pistachios', 'cookie', 'candy', 'chocolate', 'jerky', 'beef jerky', 'raisin', 'potato chips', 'tortilla chips', 'corn chips', 'rice cake', 'fruit snack', 'protein bar', 'graham cracker', 'peanut butter', 'almond butter', 'nutella'], location: 'pantry', category: 'Snacks' },
  { keywords: ['olive oil', 'vegetable oil', 'canola oil', 'coconut oil', 'avocado oil', 'sesame oil', 'cooking spray', 'vinegar', 'oil', 'apple cider vinegar'], location: 'pantry', category: 'Oils' },
  { keywords: ['cumin', 'paprika', 'garlic powder', 'onion powder', 'cinnamon', 'pepper flake', 'chili powder', 'cayenne', 'turmeric', 'nutmeg', 'italian seasoning', 'taco seasoning', 'everything bagel', 'seasoning', 'spice', 'powder', 'black pepper', 'white pepper', 'ground pepper', 'cayenne pepper', 'peppercorn', 'pepper corn', 'pepper flakes', 'ground ginger', 'salt', 'garlic salt', 'celery salt', 'bay leaf', 'bay leaves'], location: 'pantry', category: 'Spices' },
  { keywords: ['baking soda', 'baking powder', 'vanilla extract', 'cocoa', 'chocolate chip', 'yeast', 'cornstarch', 'powdered sugar', 'brown sugar', 'confectioner', 'corn starch', 'corn syrup', 'cocoa powder', 'cream of tartar', 'cake mix', 'pie crust', 'evaporated milk', 'condensed milk', 'vanilla'], location: 'pantry', category: 'Baking' },
  { keywords: ['marinara', 'pasta sauce', 'bbq sauce', 'teriyaki', 'worcestershire', 'enchilada sauce', 'alfredo', 'hoisin', 'fish sauce', 'oyster sauce', 'barbecue sauce', 'honey', 'maple syrup', 'syrup', 'gravy'], location: 'pantry', category: 'Sauces & Condiments' },
  { keywords: ['coffee', 'coffee bean', 'tea bag', 'hot chocolate', 'water bottle', 'soda', 'sparkling water', 'gatorade', 'energy drink', 'tea', 'green tea', 'iced tea', 'beer', 'wine', 'water'], location: 'pantry', category: 'Beverages' },
  // Home goods
  { keywords: ['paper towel', 'toilet paper', 'napkin', 'tissue', 'paper plate', 'paper cup', 'paper product', 'kleenex'], location: 'home_goods', category: 'Paper Products' },
  { keywords: ['dish soap', 'hand soap', 'cleaner', 'sponge', 'bleach', 'wipe', 'disinfectant', 'lysol', 'clorox', 'soap', 'dishwasher pod', 'dishwasher detergent'], location: 'home_goods', category: 'Cleaning' },
  { keywords: ['trash bag', 'garbage bag', 'ziploc', 'zip lock', 'aluminum foil', 'plastic wrap', 'parchment', 'sandwich bag', 'freezer bag', 'foil', 'wax paper', 'storage bag'], location: 'home_goods', category: 'Trash & Storage' },
  { keywords: ['shampoo', 'conditioner', 'toothpaste', 'toothbrush', 'deodorant', 'lotion', 'razor', 'body wash', 'sunscreen', 'floss', 'mouthwash', 'cotton ball', 'q tip', 'tampon', 'lip balm'], location: 'home_goods', category: 'Personal Care' },
  { keywords: ['advil', 'tylenol', 'ibuprofen', 'vitamin', 'medicine', 'bandaid', 'band-aid', 'pepto', 'tums', 'allergy'], location: 'home_goods', category: 'Medicine' },
  { keywords: ['detergent', 'laundry', 'dryer sheet', 'fabric softener', 'stain remover', 'tide', 'downy'], location: 'home_goods', category: 'Laundry' },
]

// Words that would turn into a different word without their s.
const KEEP_S = new Set(['greens', 'swiss', 'molasses'])

function singular(word) {
  if (word.length <= 3 || KEEP_S.has(word)) return word
  if (/ies$/.test(word) && word.length > 4) return `${word.slice(0, -3)}y`
  if (/(?:oes|ches|shes|xes|sses)$/.test(word)) return word.slice(0, -2)
  if (/(?:ss|us)$/.test(word)) return word
  return word.endsWith('s') ? word.slice(0, -1) : word
}

// "Half & Half" and "half-and-half" are the same words; plurals fold together.
function words(s) {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/&/g, ' and ').replace(/['\u2019]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean).map(singular)
}

// Index just past the last place `phrase` appears in `name` as whole words, or 0.
function phraseEnd(name, phrase) {
  for (let end = name.length; end >= phrase.length; end--) {
    if (phrase.every((w, i) => name[end - phrase.length + i] === w)) return end
  }
  return 0
}

export function hasKeyword(itemName, keyword) {
  return phraseEnd(words(itemName), words(keyword)) > 0
}

const PHRASES = LOCATION_RULES.flatMap(({ keywords, location, category }) =>
  keywords.map(kw => ({ phrase: words(kw), location, category })))

function bestRule(name, rules) {
  let best = null
  for (const rule of rules) {
    const end = phraseEnd(name, rule.phrase)
    if (!end) continue
    if (!best || rule.phrase.length > best.size || (rule.phrase.length === best.size && end > best.end)) {
      best = { rule, end, size: rule.phrase.length }
    }
  }
  return best?.rule ?? null
}

const HERBS = new Set(['basil', 'cilantro', 'dill', 'herb', 'mint', 'oregano', 'parsley', 'rosemary', 'sage', 'thyme'])
const MEAT = new Set(['Chicken', 'Ground Meat', 'Beef', 'Pork', 'Turkey', 'Fish', 'Seafood'])
const place = (location, category) => ({ location, category })

export function getDefaultLocation(itemName) {
  const name = words(itemName)
  const has = (w) => name.includes(w)
  const rule = bestRule(name, PHRASES)

  // How it is sold decides before what it is.
  if (has('canned') || (has('can') && has('of'))) return place('pantry', 'Canned Goods')
  if (has('frozen')) {
    if (MEAT.has(rule?.category)) return place('freezer', rule.category)
    const food = bestRule(name.filter(w => w !== 'frozen'), PHRASES)
    return place('freezer', food?.category === 'Fresh Produce' ? 'Frozen Produce' : 'Frozen Meals')
  }
  if ((has('dried') || has('ground')) && name.some(w => HERBS.has(w))) return place('pantry', 'Spices')

  return rule ? place(rule.location, rule.category) : place('pantry', 'Other')
}

// Fresh produce comes from Pilgrim's; everything else from the grocery store.
export function getDefaultStore(itemName) {
  return getDefaultLocation(itemName).category === 'Fresh Produce' ? "Pilgrim's" : 'Grocery Store'
}

// Common units
export const UNITS = ['count', 'slices', 'lbs', 'oz', 'bags', 'boxes', 'cans', 'jars', 'bottles', 'packages']

// Full taxonomy: categories and subcategories per location
export const TAXONOMY = {
  freezer: {
    'Beef': ['Ribeye', 'NY Strip', 'T-Bone', 'Flank Steak', 'Sirloin', 'Brisket', 'Chuck Roast', 'Short Ribs', 'Other'],
    'Pork': ['Pork Chops', 'Pork Tenderloin', 'Pork Shoulder', 'Pork Ribs', 'Pork Loin', 'Other'],
    'Chicken': ['Breast', 'Thighs', 'Wings', 'Drumsticks', 'Whole Chicken', 'Tenders', 'Other'],
    'Turkey': ['Turkey Breast', 'Whole Turkey', 'Turkey Cutlets', 'Other'],
    'Ground Meat': ['Ground Beef', 'Ground Turkey', 'Ground Chicken', 'Ground Pork', 'Italian Sausage', 'Breakfast Sausage', 'Kielbasa', 'Bratwurst', 'Chorizo', 'Other'],
    'Fish': ['Salmon', 'Tilapia', 'Cod', 'Halibut', 'Mahi Mahi', 'Tuna', 'Other'],
    'Seafood': ['Shrimp (Raw)', 'Shrimp (Cooked)', 'Scallops', 'Crab', 'Lobster', 'Other'],
    'Frozen Produce': null,
    'Frozen Meals': null,
    'Other': null,
  },
  fridge: {
    'Deli Meat': ['Black Forest Ham', 'Honey Ham', 'Roasted Turkey', 'Deli Chicken', 'Salami', 'Pepperoni', 'Prosciutto', 'Other'],
    'Bacon': null,
    'Dairy': null,
    'Condiments': null,
    'Broth/Stock': null,
    'Bread': null,
    'Beverages': null,
    'Fresh Produce': null,
    'Other': null,
  },
  pantry: {
    'Pasta': ['Spaghetti', 'Penne', 'Bow Tie (Farfalle)', 'Elbow', 'Fettuccine', 'Linguine', 'Angel Hair', 'Rigatoni', 'Rotini', 'Lasagna', 'Orzo', 'Other'],
    'Bread': null,
    'Canned Goods': null,
    'Dry Goods': null,
    'Sauces & Condiments': null,
    'Spices': null,
    'Snacks': null,
    'Baking': null,
    'Oils': null,
    'Beverages': null,
    'Other': null,
  },
  home_goods: {
    'Paper Products': null,
    'Cleaning': null,
    'Trash & Storage': null,
    'Personal Care': null,
    'Medicine': null,
    'Laundry': null,
    'Other': null,
  },
}

// Default units per category per location
export const DEFAULT_UNITS = {
  freezer: {
    'Beef': 'lbs',
    'Pork': 'lbs',
    'Chicken': 'lbs',
    'Turkey': 'lbs',
    'Ground Meat': 'lbs',
    'Fish': 'lbs',
    'Seafood': 'lbs',
    'Frozen Produce': 'bags',
    'Frozen Meals': 'count',
    'Other': 'count',
  },
  fridge: {
    'Deli Meat': 'lbs',
    'Bacon': 'packages',
    'Dairy': 'count',
    'Condiments': 'bottles',
    'Broth/Stock': 'count',
    'Bread': 'count',
    'Beverages': 'count',
    'Fresh Produce': 'count',
    'Other': 'count',
  },
  pantry: {
    'Pasta': 'boxes',
    'Bread': 'count',
    'Canned Goods': 'cans',
    'Dry Goods': 'bags',
    'Sauces & Condiments': 'bottles',
    'Spices': 'jars',
    'Snacks': 'bags',
    'Baking': 'bags',
    'Oils': 'bottles',
    'Beverages': 'count',
    'Other': 'count',
  },
  home_goods: {
    'Paper Products': 'rolls',
    'Cleaning': 'bottles',
    'Trash & Storage': 'boxes',
    'Personal Care': 'count',
    'Medicine': 'count',
    'Laundry': 'count',
    'Other': 'count',
  },
}
