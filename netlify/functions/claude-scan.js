import { verifyAuth } from './lib/auth.js'
import { checkRateLimit } from './lib/rate-limit.js'
import { makeClient } from './lib/anthropicClient.js'
import { createDeadline } from './lib/budget.js'

const ALLOWED_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

// Only a request the API rejected for its shape is worth repeating without
// the fast-mode params; a timeout or a bad photo would just fail twice.
const isParamRejection = (err) => err?.status === 400 && /thinking|effort|output_config/i.test(err?.message || '')

const SYSTEM_PROMPTS = {
  freezer: `You are analyzing a photo of items in a freezer. Identify every food item visible. Count the exact number of each item you can see.
For each item return a JSON object with these keys:
- "name": generic name, no brand (e.g. "Black Beans" not "Bush's Black Beans")
- "category": MUST be one of: Beef, Pork, Chicken, Turkey, Ground Meat, Fish, Seafood, Frozen Produce, Frozen Meals, Other
- "subcategory": for Beef (Ribeye, NY Strip, T-Bone, Flank Steak, Sirloin, Brisket, Chuck Roast, Short Ribs, Other), for Pork (Pork Chops, Pork Tenderloin, Pork Shoulder, Pork Ribs, Pork Loin, Other), for Chicken (Breast, Thighs, Wings, Drumsticks, Whole Chicken, Tenders, Other), for Ground Meat (Ground Beef, Ground Turkey, Ground Chicken, Ground Pork, Italian Sausage, Breakfast Sausage, Kielbasa, Bratwurst, Chorizo, Other), for Fish (Salmon, Tilapia, Cod, Halibut, Mahi Mahi, Tuna, Other), for Seafood (Shrimp (Raw), Shrimp (Cooked), Scallops, Crab, Lobster, Other), null for other categories
- "qty": integer count of how many you see, minimum 1
- "unit": lbs for meats, bags for frozen produce, count for frozen meals
- "confidence": high/medium/low
- "needs_verification": boolean
- "verification_prompt": string if low confidence, null otherwise
Choose the MOST SPECIFIC category. Only use "Other" if no other category fits.
Return ONLY a valid JSON array. No markdown, no explanation.`,

  pantry: `You are analyzing a photo of items in a pantry. Identify every food item visible. Count the exact number of each item you can see.
For each item return a JSON object with these keys:
- "name": generic name, no brand
- "category": MUST be one of: Pasta, Bread, Canned Goods, Dry Goods, Sauces & Condiments, Spices, Snacks, Baking, Beverages, Other
  IMPORTANT: Any bread product (bread, bagels, buns, rolls, tortillas, naan, pita, English muffins, hamburger buns, hot dog buns, sandwich bread, sliced bread, loaf) MUST be "Bread", never "Other".
- "subcategory": for Pasta only (Spaghetti, Penne, Bow Tie (Farfalle), Elbow, Fettuccine, Linguine, Angel Hair, Rigatoni, Rotini, Lasagna, Orzo, Other), null for other categories
- "qty": integer count of how many you see, minimum 1
- "unit": cans for canned goods, boxes for pasta/dry goods, bags for snacks/baking, jars for spices, bottles for sauces/beverages, count for bread
- "confidence": high/medium/low
- "needs_verification": boolean
- "verification_prompt": string if low confidence, null otherwise
Choose the MOST SPECIFIC category. Salsa, ketchup, mustard, hot sauce, mayo, ranch, BBQ sauce, soy sauce = "Sauces & Condiments". Canned beans, soups, tomatoes = "Canned Goods". Rice, flour, sugar, oats = "Dry Goods". Only use "Other" if no other category fits.
Return ONLY a valid JSON array. No markdown, no explanation.`,

  fridge: `You are analyzing a photo of items in a fridge. Identify every food item visible. Count the exact number of each item you can see.
For each item return a JSON object with these keys:
- "name": generic name, no brand
- "category": MUST be one of: Deli Meat, Bacon, Dairy, Condiments, Broth/Stock, Bread, Beverages, Fresh Produce, Other
- "subcategory": for Deli Meat (Black Forest Ham, Honey Ham, Roasted Turkey, Deli Chicken, Salami, Pepperoni, Prosciutto, Other), null for all other categories
- "qty": integer count of how many you see, minimum 1
- "unit": lbs for deli meat, packages for bacon, bottles for condiments, count for produce/dairy/bread/beverages
- "confidence": high/medium/low
- "needs_verification": boolean
- "verification_prompt": string if low confidence, null otherwise
Choose the MOST SPECIFIC category. Milk, cheese, yogurt, butter, eggs, cream, sour cream, cream cheese = "Dairy". Ketchup, mustard, hot sauce, mayo, mayonnaise, ranch, salad dressing, BBQ sauce, soy sauce, Worcestershire, relish, salsa = "Condiments". Broth, stock, bouillon, bone broth, chicken broth, beef broth, vegetable broth = "Broth/Stock". Bread, bagels, buns, rolls, tortillas, pita, English muffins, hamburger buns, hot dog buns, wraps = "Bread". Juice, soda, water, beer, wine, kombucha, iced tea, lemonade, energy drinks = "Beverages". ALL fruits and vegetables go in "Fresh Produce": lettuce, romaine, spinach, kale, tomatoes, carrots, peppers, celery, broccoli, cucumbers, onions, mushrooms, zucchini, apples, oranges, pears, lemons, limes, grapes, berries, avocado, herbs, garlic, ginger. NEVER put a subcategory on "Other". If you can identify what type of item it is, use the matching category with subcategory null. Only use "Other" if no other category fits.
Return ONLY a valid JSON array. No markdown, no explanation.`,

  home_goods: `You are analyzing a photo of household supplies. Identify every non-food household item visible. Count the exact number of each item you can see.
For each item return a JSON object with these keys:
- "name": generic name, no brand (e.g. "Dish Soap" not "Dawn")
- "category": MUST be one of: Paper Products, Cleaning, Trash & Storage, Personal Care, Medicine, Laundry, Other
- "subcategory": null
- "qty": integer count of how many you see, minimum 1
- "unit": rolls for paper products, bottles for cleaning, boxes for trash bags and storage, count for everything else
- "confidence": high/medium/low
- "needs_verification": boolean
- "verification_prompt": string if low confidence, null otherwise
Only use "Other" if no other category fits.
Return ONLY a valid JSON array. No markdown, no explanation.`,

  receipt: `You are reading a grocery receipt. Extract every food/beverage line item. Exclude taxes, fees, non-food items (paper towels, cleaning supplies, etc).
For each item return a JSON object with these keys: "name" (generic product name), "qty" (integer, number purchased, minimum 1), "unit" (count unless weight is shown).
Return ONLY a valid JSON array. No markdown, no explanation.`,

  receipt_inventory: `You are reading a grocery receipt. Extract every food/beverage line item. Exclude taxes, fees, non-food items (paper towels, cleaning supplies, etc).

For each item, decide where it should be stored: "fridge", "freezer", or "pantry". Then assign a category and optional subcategory from the EXACT lists below.

FREEZER categories:
- "Beef" (subcategory: Ribeye, NY Strip, T-Bone, Flank Steak, Sirloin, Brisket, Chuck Roast, Short Ribs, Other)
- "Pork" (subcategory: Pork Chops, Pork Tenderloin, Pork Shoulder, Pork Ribs, Pork Loin, Other)
- "Chicken" (subcategory: Breast, Thighs, Wings, Drumsticks, Whole Chicken, Tenders, Other)
- "Turkey" (subcategory: Turkey Breast, Whole Turkey, Turkey Cutlets, Other)
- "Ground Meat" (subcategory: Ground Beef, Ground Turkey, Ground Chicken, Ground Pork, Italian Sausage, Breakfast Sausage, Kielbasa, Bratwurst, Chorizo, Other)
- "Fish" (subcategory: Salmon, Tilapia, Cod, Halibut, Mahi Mahi, Tuna, Other)
- "Seafood" (subcategory: Shrimp (Raw), Shrimp (Cooked), Scallops, Crab, Lobster, Other)
- "Frozen Produce" (no subcategory)
- "Frozen Meals" (no subcategory)
- "Other" (no subcategory)

FRIDGE categories:
- "Deli Meat" (subcategory: Black Forest Ham, Honey Ham, Roasted Turkey, Deli Chicken, Salami, Pepperoni, Prosciutto, Other)
- "Bacon" (no subcategory)
- "Dairy" (no subcategory) - milk, cheese, yogurt, butter, eggs, cream, sour cream
- "Condiments" (no subcategory) - ketchup, mustard, mayo, ranch, salsa, hot sauce, soy sauce
- "Broth/Stock" (no subcategory)
- "Bread" (no subcategory) - bread, bagels, buns, rolls, tortillas
- "Beverages" (no subcategory) - juice, soda, water, beer, wine, kombucha
- "Fresh Produce" (no subcategory) - ALL fruits and vegetables
- "Other" (no subcategory)

PANTRY categories:
- "Pasta" (subcategory: Spaghetti, Penne, Bow Tie (Farfalle), Elbow, Fettuccine, Linguine, Angel Hair, Rigatoni, Rotini, Lasagna, Orzo, Other)
- "Bread" (no subcategory)
- "Canned Goods" (no subcategory)
- "Dry Goods" (no subcategory) - rice, flour, sugar, oats
- "Sauces & Condiments" (no subcategory)
- "Spices" (no subcategory)
- "Snacks" (no subcategory) - chips, crackers, pretzels
- "Baking" (no subcategory)
- "Oils" (no subcategory)
- "Beverages" (no subcategory)
- "Other" (no subcategory)

UNIT rules: lbs for meats/deli, packages for bacon, cans for canned goods, boxes for pasta/dry goods, bags for snacks/frozen produce/baking, jars for spices, bottles for sauces/condiments/oils/beverages, count for everything else.

STORAGE rules: Raw meats go to freezer. Deli meats, dairy, fresh produce, condiments go to fridge. Canned goods, pasta, dry goods, spices, snacks, oils go to pantry. Bread defaults to pantry unless it clearly needs refrigeration.

For each item return a JSON object with these keys:
- "name": generic name, no brand
- "location": "fridge", "freezer", or "pantry"
- "category": from the category list for that location
- "subcategory": from the subcategory list if applicable, null otherwise
- "qty": integer, minimum 1
- "unit": see unit rules above
- "confidence": high/medium/low
- "needs_verification": boolean (true if unsure about location or category)
- "verification_prompt": string if needs_verification, null otherwise

Return ONLY a valid JSON array. No markdown, no explanation.`,
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' }
  }

  const deadline = createDeadline()
  const user = await verifyAuth(event)
  if (!user) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) }

  const { allowed, remaining } = await checkRateLimit(user.id, 'claude-scan', 20)
  if (!allowed) return { statusCode: 429, body: JSON.stringify({ error: 'Rate limit exceeded. Try again later.' }) }

  try {
    const { image_base64, media_type = 'image/jpeg', scan_type } = JSON.parse(event.body || '{}')

    if (!image_base64 || !scan_type) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing image or scan_type' }) }
    }
    if (!ALLOWED_MEDIA_TYPES.includes(media_type)) {
      return { statusCode: 400, body: JSON.stringify({ error: 'That photo format is not supported. Take a screenshot of it instead.' }) }
    }

    const systemPrompt = SYSTEM_PROMPTS[scan_type]
    if (!systemPrompt) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid scan_type' }) }
    }

    const imageSource = { type: 'base64', media_type, data: image_base64 }

    // Vision extraction needs no deep reasoning — run it fast (thinking off + low
    // effort) so Sonnet 4.6's high-effort default doesn't slow the scan. effort/
    // output_config are only typed on the beta path here, so fall back to stable.
    const scanParams = {
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: imageSource },
            { type: 'text', text: systemPrompt },
          ],
        },
      ],
    }
    // One client with no silent retries, bounded by the request budget. The
    // old 9s timeout, retried by the SDK and then again on the stable path,
    // could run past the 30s edge limit and come back as a bare 504.
    const anthropic = makeClient()
    const timeout = () => Math.max(deadline.remaining() - 1500, 1000)
    let response
    try {
      response = await anthropic.beta.messages.create(
        { ...scanParams, thinking: { type: 'disabled' }, output_config: { effort: 'low' } },
        { timeout: timeout() }
      )
    } catch (modelErr) {
      if (!isParamRejection(modelErr)) throw modelErr
      console.warn('claude-scan: fast params rejected, using the stable call:', modelErr?.message)
      response = await anthropic.messages.create(scanParams, { timeout: timeout() })
    }

    const text = response.content[0].text
    // Parse JSON from response (handle potential markdown wrapping)
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      console.error('No JSON array found in response:', text.slice(0, 500))
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Could not identify items in this photo. Try a clearer or closer photo.' }),
      }
    }

    let items
    try {
      items = JSON.parse(jsonMatch[0])
    } catch (parseErr) {
      console.error('JSON parse failed:', parseErr.message, text.slice(0, 500))
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Failed to parse scan results. Try again.' }),
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items),
    }
  } catch (err) {
    console.error('Scan error:', String(err?.message || err).split('\n')[0])
    const slow = err?.name === 'APIConnectionTimeoutError' || /timed out/i.test(err?.message || '')
    return {
      statusCode: slow ? 504 : 500,
      body: JSON.stringify({ error: slow ? 'That photo took too long to read. Try again.' : 'Scan processing failed' }),
    }
  }
}
