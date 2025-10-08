# Recipe Assistant Demo Flow

This demonstrates how an AI can chain multiple tools to solve a complex user request.

## Demo Scenario

**User Request**: "I want to make seafood paella for 6 people tonight"

## Tool Chain Execution

### Step 1: Search for Recipe
**Tool**: `search_recipes`
```json
{
  "query": "seafood paella"
}
```
**Returns**: List of paella recipes with IDs

### Step 2: Get Recipe Details
**Tool**: `get_recipe_details`
```json
{
  "recipeId": "52836"
}
```
**Returns**: Full recipe with ingredients for 4 servings (default)

### Step 3: Scale Recipe
**Tool**: `scale_recipe`
```json
{
  "ingredients": [...],
  "currentServings": 4,
  "targetServings": 6
}
```
**Returns**: Ingredients scaled for 6 people

### Step 4: Convert Units (Optional)
**Tool**: `convert_units`
```json
{
  "ingredients": [...],
  "targetSystem": "metric"
}
```
**Returns**: Ingredients in metric measurements

### Step 5: Create Shopping List
**Tool**: `create_shopping_list`
```json
{
  "ingredients": [...]
}
```
**Returns**: Ingredients organized by grocery store section (seafood, produce, pantry, etc.)

### Step 6: Estimate Cost
**Tool**: `estimate_cost`
```json
{
  "categories": {
    "seafood": [...],
    "produce": [...],
    "pantry": [...]
  }
}
```
**Returns**: Cost breakdown by category and total estimated cost

## Expected AI Behavior

The AI should:
1. Understand the user wants a recipe for a specific dish
2. Recognize they need it for 6 people (requires scaling)
3. Chain the tools in logical order:
   - Search → Get Details → Scale → Organize → Estimate Cost
4. Present the final shopping list and cost in a user-friendly format

## Key Demo Points

- **Intelligent chaining**: AI determines correct tool sequence
- **Data passing**: Output from one tool becomes input to next
- **Practical utility**: Solves real-world problem from single request
- **Multiple domains**: Search, math, categorization, estimation
