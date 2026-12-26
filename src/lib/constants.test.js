import { describe, it, expect } from 'vitest'
import { getDefaultLocation, getDefaultStore, hasKeyword, TAXONOMY } from './constants'

describe('getDefaultLocation', () => {
  it.each([
    // pieces of words used to match: ham, sage, corn, cream, butter
    ['Shampoo', 'home_goods', 'Personal Care'],
    ['Graham crackers', 'pantry', 'Snacks'],
    ['Sausage', 'freezer', 'Ground Meat'],
    ['Popcorn', 'pantry', 'Snacks'],
    ['Cornstarch', 'pantry', 'Baking'],
    ['Eggplant', 'fridge', 'Fresh Produce'],
    // the whole phrase, then the last word, says what it is
    ['Ice cream', 'freezer', 'Frozen Meals'],
    ['Peanut butter', 'pantry', 'Snacks'],
    ['Garlic powder', 'pantry', 'Spices'],
    ['Black pepper', 'pantry', 'Spices'],
    ['Bell peppers', 'fridge', 'Fresh Produce'],
    ['Tomato sauce', 'pantry', 'Canned Goods'],
    ['Orange juice', 'fridge', 'Beverages'],
    ['Apple cider vinegar', 'pantry', 'Oils'],
    ['Lemon dish soap', 'home_goods', 'Cleaning'],
    ['Hot dog buns', 'fridge', 'Bread'],
    ['Butter lettuce', 'fridge', 'Fresh Produce'],
    ['Jalape\u00f1os', 'fridge', 'Fresh Produce'],
    ['half-and-half', 'fridge', 'Dairy'],
    ['Half & Half', 'fridge', 'Dairy'],
    // how it is sold wins
    ['Canned tomatoes', 'pantry', 'Canned Goods'],
    ['Can of corn', 'pantry', 'Canned Goods'],
    ['Frozen broccoli', 'freezer', 'Frozen Produce'],
    ['Frozen shrimp', 'freezer', 'Seafood'],
    ['Dried oregano', 'pantry', 'Spices'],
    ['Dog food', 'pantry', 'Other'],
    ['', 'pantry', 'Other'],
    [null, 'pantry', 'Other'],
  ])('%s goes to %s, %s', (name, location, category) => {
    expect(getDefaultLocation(name)).toEqual({ location, category })
    expect(TAXONOMY[location]).toHaveProperty([category])
  })
})

describe('getDefaultStore', () => {
  it("sends only fresh produce to Pilgrim's", () => {
    expect(getDefaultStore('Strawberries')).toBe("Pilgrim's")
    expect(getDefaultStore('Popcorn')).toBe('Grocery Store')
    expect(getDefaultStore('Garlic powder')).toBe('Grocery Store')
  })
})

describe('hasKeyword', () => {
  it('matches whole words and plurals only', () => {
    expect(hasKeyword('Large eggs', 'egg')).toBe(true)
    expect(hasKeyword('Eggplant', 'egg')).toBe(false)
  })
})
