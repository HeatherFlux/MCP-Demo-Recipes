import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { searchRecipes, getRecipeDetails } from '../api/mealdb.js';

/**
 * Register all recipe assistant tools with the MCP server
 */
export function registerTools(server: McpServer) {
    // Recipe search tool
    server.registerTool(
        'search_recipes',
        {
            title: 'Search Recipes',
            description: 'Search for recipes by name using TheMealDB API',
            inputSchema: {
                query: z.string().describe('Recipe name or dish to search for')
            },
            outputSchema: {
                recipes: z.array(z.object({
                    id: z.string(),
                    name: z.string(),
                    category: z.string(),
                    area: z.string(),
                    thumbnail: z.string()
                }))
            }
        },
        async ({ query }) => {
            const recipes = await searchRecipes(query);
            const output = { recipes };

            return {
                content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
                structuredContent: output
            };
        }
    );

    // Get recipe details tool
    server.registerTool(
        'get_recipe_details',
        {
            title: 'Get Recipe Details',
            description: 'Get full recipe details including ingredients and instructions by recipe ID',
            inputSchema: {
                recipeId: z.string().describe('The recipe ID from search results')
            },
            outputSchema: {
                id: z.string(),
                name: z.string(),
                category: z.string(),
                area: z.string(),
                instructions: z.string(),
                thumbnail: z.string(),
                ingredients: z.array(z.object({
                    ingredient: z.string(),
                    measure: z.string()
                })),
                servings: z.number()
            }
        },
        async ({ recipeId }) => {
            const recipeDetails = await getRecipeDetails(recipeId);

            return {
                content: [{ type: 'text', text: JSON.stringify(recipeDetails, null, 2) }],
                structuredContent: recipeDetails as unknown as Record<string, unknown>
            };
        }
    );

    // Scale recipe tool
    server.registerTool(
        'scale_recipe',
        {
            title: 'Scale Recipe',
            description: 'Scale recipe ingredients to a different number of servings',
            inputSchema: {
                ingredients: z.array(z.object({
                    ingredient: z.string(),
                    measure: z.string()
                })).describe('List of ingredients with measurements'),
                currentServings: z.number().describe('Current number of servings'),
                targetServings: z.number().describe('Desired number of servings')
            },
            outputSchema: {
                scaledIngredients: z.array(z.object({
                    ingredient: z.string(),
                    originalMeasure: z.string(),
                    scaledMeasure: z.string()
                })),
                scalingFactor: z.number()
            }
        },
        async ({ ingredients, currentServings, targetServings }) => {
            const scalingFactor = targetServings / currentServings;

            // Helper function to convert fractions to decimals
            const parseFraction = (str: string): number | null => {
                const fractionMap: Record<string, number> = {
                    '¼': 0.25, '½': 0.5, '¾': 0.75,
                    '⅐': 0.142857, '⅑': 0.111111, '⅒': 0.1,
                    '⅓': 0.333333, '⅔': 0.666667,
                    '⅕': 0.2, '⅖': 0.4, '⅗': 0.6, '⅘': 0.8,
                    '⅙': 0.166667, '⅚': 0.833333,
                    '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875
                };

                // Check for unicode fractions
                if (fractionMap[str]) {
                    return fractionMap[str];
                }

                // Check for ASCII fractions like "1/2"
                const fracMatch = str.match(/^(\d+)\/(\d+)$/);
                if (fracMatch) {
                    return parseInt(fracMatch[1]) / parseInt(fracMatch[2]);
                }

                return null;
            };

            const scaledIngredients = ingredients.map(({ ingredient, measure }) => {
                let value = 0;
                let unit = '';

                // Try to parse mixed numbers like "2 ½ cups" or "2½ cups"
                const mixedMatch = measure.match(/^(\d+)\s*([¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\d+\/\d+)\s*(.*)$/);
                if (mixedMatch) {
                    const whole = parseInt(mixedMatch[1]);
                    const fraction = parseFraction(mixedMatch[2]);
                    value = whole + (fraction || 0);
                    unit = mixedMatch[3];
                }
                // Try to parse just a fraction like "½ tsp"
                else {
                    const fractionMatch = measure.match(/^([¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\d+\/\d+)\s*(.*)$/);
                    if (fractionMatch) {
                        const fraction = parseFraction(fractionMatch[1]);
                        value = fraction || 0;
                        unit = fractionMatch[2];
                    }
                    // Fall back to decimal parsing
                    else {
                        const numMatch = measure.match(/^(\d+\.?\d*)\s*(.*)$/);
                        if (numMatch) {
                            value = parseFloat(numMatch[1]);
                            unit = numMatch[2];
                        }
                    }
                }

                let scaledMeasure = measure;
                if (value > 0) {
                    const scaledValue = value * scalingFactor;

                    // Format with appropriate precision
                    const formatted = scaledValue % 1 === 0
                        ? scaledValue.toString()
                        : scaledValue.toFixed(2).replace(/\.?0+$/, '');

                    scaledMeasure = unit ? `${formatted} ${unit}` : formatted;
                }

                return {
                    ingredient,
                    originalMeasure: measure,
                    scaledMeasure
                };
            });

            const output = {
                scaledIngredients,
                scalingFactor
            };

            return {
                content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
                structuredContent: output
            };
        }
    );

    // Convert units tool
    server.registerTool(
        'convert_units',
        {
            title: 'Convert Units',
            description: 'Convert ingredient measurements between metric and imperial units',
            inputSchema: {
                ingredients: z.array(z.object({
                    ingredient: z.string(),
                    measure: z.string()
                })).describe('List of ingredients with measurements'),
                targetSystem: z.enum(['metric', 'imperial']).describe('Target measurement system')
            },
            outputSchema: {
                convertedIngredients: z.array(z.object({
                    ingredient: z.string(),
                    originalMeasure: z.string(),
                    convertedMeasure: z.string()
                }))
            }
        },
        async ({ ingredients, targetSystem }) => {
            const conversions: Record<string, { metric: string; imperial: string; ratio: number }> = {
                // Volume
                'cup': { metric: 'ml', imperial: 'cup', ratio: 236.588 },
                'cups': { metric: 'ml', imperial: 'cups', ratio: 236.588 },
                'tbsp': { metric: 'ml', imperial: 'tbsp', ratio: 14.787 },
                'tablespoon': { metric: 'ml', imperial: 'tablespoon', ratio: 14.787 },
                'tablespoons': { metric: 'ml', imperial: 'tablespoons', ratio: 14.787 },
                'tsp': { metric: 'ml', imperial: 'tsp', ratio: 4.929 },
                'teaspoon': { metric: 'ml', imperial: 'teaspoon', ratio: 4.929 },
                'teaspoons': { metric: 'ml', imperial: 'teaspoons', ratio: 4.929 },
                'fl oz': { metric: 'ml', imperial: 'fl oz', ratio: 29.574 },
                'pint': { metric: 'ml', imperial: 'pint', ratio: 473.176 },
                'pints': { metric: 'ml', imperial: 'pints', ratio: 473.176 },
                // Weight
                'oz': { metric: 'g', imperial: 'oz', ratio: 28.35 },
                'ounce': { metric: 'g', imperial: 'ounce', ratio: 28.35 },
                'ounces': { metric: 'g', imperial: 'ounces', ratio: 28.35 },
                'lb': { metric: 'g', imperial: 'lb', ratio: 453.592 },
                'lbs': { metric: 'g', imperial: 'lbs', ratio: 453.592 },
                'pound': { metric: 'g', imperial: 'pound', ratio: 453.592 },
                'pounds': { metric: 'g', imperial: 'pounds', ratio: 453.592 },
            };

            const convertedIngredients = ingredients.map(({ ingredient, measure }) => {
                const numMatch = measure.match(/^(\d+\.?\d*)\s*(.*)$/);

                if (!numMatch) {
                    return { ingredient, originalMeasure: measure, convertedMeasure: measure };
                }

                const value = parseFloat(numMatch[1]);
                const unit = numMatch[2].toLowerCase().trim();

                const conversion = conversions[unit];
                if (!conversion) {
                    return { ingredient, originalMeasure: measure, convertedMeasure: measure };
                }

                let convertedValue: number;
                let convertedUnit: string;

                if (targetSystem === 'metric') {
                    convertedValue = value * conversion.ratio;
                    convertedUnit = conversion.metric;
                } else {
                    convertedValue = value / conversion.ratio;
                    convertedUnit = conversion.imperial;
                }

                // Format with appropriate precision
                const formatted = convertedValue % 1 === 0
                    ? convertedValue.toString()
                    : convertedValue.toFixed(1).replace(/\.0$/, '');

                const convertedMeasure = `${formatted} ${convertedUnit}`;

                return {
                    ingredient,
                    originalMeasure: measure,
                    convertedMeasure
                };
            });

            const output = { convertedIngredients };

            return {
                content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
                structuredContent: output
            };
        }
    );

    // Create shopping list tool
    server.registerTool(
        'create_shopping_list',
        {
            title: 'Create Shopping List',
            description: 'Organize ingredients into a categorized shopping list by grocery store section',
            inputSchema: {
                ingredients: z.array(z.object({
                    ingredient: z.string(),
                    measure: z.string()
                })).describe('List of ingredients with measurements')
            },
            outputSchema: {
                categories: z.record(z.array(z.object({
                    ingredient: z.string(),
                    measure: z.string()
                })))
            }
        },
        async ({ ingredients }) => {
            const categoryMap: Record<string, string> = {
                // Seafood
                'prawns': 'seafood', 'shrimp': 'seafood', 'fish': 'seafood', 'salmon': 'seafood',
                'tuna': 'seafood', 'cod': 'seafood', 'mussels': 'seafood', 'clams': 'seafood',
                'crab': 'seafood', 'lobster': 'seafood', 'squid': 'seafood', 'scallops': 'seafood',
                // Meat & Poultry
                'chicken': 'meat', 'beef': 'meat', 'pork': 'meat', 'lamb': 'meat', 'turkey': 'meat',
                'bacon': 'meat', 'sausage': 'meat', 'ham': 'meat', 'chorizo': 'meat',
                // Dairy
                'milk': 'dairy', 'cream': 'dairy', 'butter': 'dairy', 'cheese': 'dairy',
                'yogurt': 'dairy', 'eggs': 'dairy', 'egg': 'dairy',
                // Produce
                'tomato': 'produce', 'tomatoes': 'produce', 'onion': 'produce', 'onions': 'produce',
                'garlic': 'produce', 'pepper': 'produce', 'peppers': 'produce', 'potato': 'produce',
                'potatoes': 'produce', 'carrot': 'produce', 'carrots': 'produce', 'celery': 'produce',
                'lettuce': 'produce', 'spinach': 'produce', 'lemon': 'produce', 'lime': 'produce',
                'parsley': 'produce', 'cilantro': 'produce', 'basil': 'produce', 'peas': 'produce',
                // Spices & Seasonings
                'salt': 'spices', 'paprika': 'spices', 'cumin': 'spices',
                'oregano': 'spices', 'thyme': 'spices', 'bay': 'spices', 'saffron': 'spices',
                'cayenne': 'spices', 'turmeric': 'spices', 'cinnamon': 'spices',
                // Pantry
                'rice': 'pantry', 'pasta': 'pantry', 'flour': 'pantry', 'sugar': 'pantry',
                'oil': 'pantry', 'olive oil': 'pantry', 'stock': 'pantry', 'broth': 'pantry',
                'wine': 'pantry', 'vinegar': 'pantry', 'tomato puree': 'pantry',
            };

            const categories: Record<string, Array<{ ingredient: string; measure: string }>> = {};

            ingredients.forEach(({ ingredient, measure }) => {
                const ingredientLower = ingredient.toLowerCase();
                let category = 'other';

                // Find matching category
                for (const [key, cat] of Object.entries(categoryMap)) {
                    if (ingredientLower.includes(key)) {
                        category = cat;
                        break;
                    }
                }

                if (!categories[category]) {
                    categories[category] = [];
                }

                categories[category].push({ ingredient, measure });
            });

            const output = { categories };

            return {
                content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
                structuredContent: output
            };
        }
    );

    // Estimate cost tool
    server.registerTool(
        'estimate_cost',
        {
            title: 'Estimate Cost',
            description: 'Estimate the total cost of ingredients with breakdown by category',
            inputSchema: {
                categories: z.record(z.array(z.object({
                    ingredient: z.string(),
                    measure: z.string()
                }))).describe('Categorized ingredients from shopping list')
            },
            outputSchema: {
                categoryTotals: z.record(z.number()),
                totalCost: z.number(),
                currency: z.string()
            }
        },
        async ({ categories }) => {
            // Simple price estimation (in USD, rough averages per category)
            const categoryPriceEstimates: Record<string, number> = {
                'seafood': 8.50,   // per item average
                'meat': 6.00,
                'dairy': 3.50,
                'produce': 2.00,
                'spices': 1.50,
                'pantry': 4.00,
                'other': 3.00
            };

            const categoryTotals: Record<string, number> = {};
            let totalCost = 0;

            for (const [category, items] of Object.entries(categories)) {
                const pricePerItem = categoryPriceEstimates[category] || categoryPriceEstimates['other'];
                const categoryTotal = items.length * pricePerItem;

                categoryTotals[category] = parseFloat(categoryTotal.toFixed(2));
                totalCost += categoryTotal;
            }

            const output = {
                categoryTotals,
                totalCost: parseFloat(totalCost.toFixed(2)),
                currency: 'USD'
            };

            return {
                content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
                structuredContent: output
            };
        }
    );
}
