// TheMealDB API client

export interface MealDBMeal {
    idMeal: string;
    strMeal: string;
    strCategory: string;
    strArea: string;
    strInstructions: string;
    strMealThumb: string;
    [key: `strIngredient${number}`]: string | null;
    [key: `strMeasure${number}`]: string | null;
}

export interface MealDBResponse {
    meals: MealDBMeal[] | null;
}

export interface Recipe {
    id: string;
    name: string;
    category: string;
    area: string;
    thumbnail: string;
}

export interface RecipeDetails extends Recipe {
    instructions: string;
    ingredients: Array<{
        ingredient: string;
        measure: string;
    }>;
    servings: number;
}

/**
 * Search for recipes by name or dish
 */
export async function searchRecipes(query: string): Promise<Recipe[]> {
    const response = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`);
    const data = await response.json() as MealDBResponse;

    return (data.meals || []).map(meal => ({
        id: meal.idMeal,
        name: meal.strMeal,
        category: meal.strCategory,
        area: meal.strArea,
        thumbnail: meal.strMealThumb
    }));
}

/**
 * Get full recipe details by ID
 */
export async function getRecipeDetails(recipeId: string): Promise<RecipeDetails> {
    const response = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${recipeId}`);
    const data = await response.json() as MealDBResponse;

    if (!data.meals || data.meals.length === 0) {
        throw new Error(`Recipe not found: ${recipeId}`);
    }

    const meal = data.meals[0];

    // Parse ingredients and measurements from the quirky API format
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}` as keyof MealDBMeal];
        const measure = meal[`strMeasure${i}` as keyof MealDBMeal];

        if (ingredient && ingredient.trim()) {
            ingredients.push({
                ingredient: ingredient.trim(),
                measure: measure?.trim() || ''
            });
        }
    }

    return {
        id: meal.idMeal,
        name: meal.strMeal,
        category: meal.strCategory,
        area: meal.strArea,
        instructions: meal.strInstructions,
        thumbnail: meal.strMealThumb,
        ingredients,
        servings: 4 // TheMealDB doesn't provide this, assume 4
    };
}
