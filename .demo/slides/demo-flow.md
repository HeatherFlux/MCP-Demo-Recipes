---
theme: default
layout: default
---

# Live Demo: Tool Chain Execution

## User Request
> "I want to make seafood paella for 6 people tonight"

---

## AI Tool Chain (Automatic)

### 1. 🔍 `search_recipes`
Search TheMealDB for "paella" → Returns recipe list with IDs

### 2. 📋 `get_recipe_details`
Fetch full recipe by ID → Ingredients, instructions, default 4 servings

### 3. 🔢 `scale_recipe`
Scale from 4 → 6 servings → Handles fractions (½ tsp → 0.75 tsp)

### 4. 📏 `convert_units` (Optional)
Convert imperial → metric → User preference

### 5. 🛒 `create_shopping_list`
Categorize by store section → Seafood, Produce, Pantry, Spices

### 6. 💰 `estimate_cost`
Calculate total cost → Category breakdown + grand total

---

## Result
**Complete shopping list with cost estimate** — ready to shop!
