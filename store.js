const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');
const crypto = require('node:crypto');

class Store {
  constructor() {
    this.filePath = path.join(app.getPath('userData'), 'pantry-data.json');
    this.state = this.load();
  }

  defaultState() {
    return {
      ingredients: [
        // example:
        // { id: '1', name: 'Flour', quantity: 5, unit: 'cups' }
      ],
      recipes: [
        // example:
        // {
        //   id: 'r1',
        //   name: 'Pancakes',
        //   notes: 'Breakfast recipe',
        //   ingredients: [
        //     { ingredientName: 'Flour', quantity: 2, unit: 'cups' },
        //     { ingredientName: 'Milk', quantity: 1.5, unit: 'cups' }
        //   ]
        // }
      ]
    };
  }

  load() {
    try {
      if (!fs.existsSync(this.filePath)) {
        const initial = this.defaultState();
        fs.writeFileSync(this.filePath, JSON.stringify(initial, null, 2), 'utf8');
        return initial;
      }

      const raw = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(raw);
    } catch (error) {
      console.error('Failed to load store:', error);
      return this.defaultState();
    }
  }

  save() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf8');
  }

  getState() {
    return structuredClone(this.state);
  }

  createId() {
    return crypto.randomUUID();
  }

  normalizeName(name) {
    return String(name || '').trim();
  }

  normalizeUnit(unit) {
    return String(unit || '').trim();
  }

  toNumber(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) {
      throw new Error('Quantity must be a valid non-negative number.');
    }
    return num;
  }

  findIngredientById(id) {
    return this.state.ingredients.find((item) => item.id === id);
  }

  findRecipeById(id) {
    return this.state.recipes.find((item) => item.id === id);
  }

  addIngredient(ingredient) {
    const name = this.normalizeName(ingredient.name);
    const unit = this.normalizeUnit(ingredient.unit);
    const quantity = this.toNumber(ingredient.quantity);

    if (!name) throw new Error('Ingredient name is required.');
    if (!unit) throw new Error('Ingredient unit is required.');

    const newIngredient = {
      id: this.createId(),
      name,
      quantity,
      unit
    };

    this.state.ingredients.push(newIngredient);
    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  updateIngredient(ingredient) {
    const existing = this.findIngredientById(ingredient.id);
    if (!existing) throw new Error('Ingredient not found.');

    const name = this.normalizeName(ingredient.name);
    const unit = this.normalizeUnit(ingredient.unit);
    const quantity = this.toNumber(ingredient.quantity);

    if (!name) throw new Error('Ingredient name is required.');
    if (!unit) throw new Error('Ingredient unit is required.');

    existing.name = name;
    existing.quantity = quantity;
    existing.unit = unit;

    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  deleteIngredient(id) {
    this.state.ingredients = this.state.ingredients.filter((item) => item.id !== id);

    // Remove deleted ingredient from recipes too
    for (const recipe of this.state.recipes) {
      recipe.ingredients = recipe.ingredients.filter((ri) => ri.ingredientId !== id);
    }

    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  validateRecipe(recipe) {
    const name = this.normalizeName(recipe.name);
    const notes = String(recipe.notes || '').trim();

    if (!name) throw new Error('Recipe name is required.');

    const ingredients = Array.isArray(recipe.ingredients)
      ? recipe.ingredients.map((ri) => {
          const ingredientId = String(ri.ingredientId || '').trim();
          const quantity = this.toNumber(ri.quantity);

          if (!ingredientId) {
            throw new Error('Each recipe ingredient must reference a pantry ingredient.');
          }

          const pantryIngredient = this.findIngredientById(ingredientId);
          if (!pantryIngredient) {
            throw new Error('A selected pantry ingredient no longer exists.');
          }

          return {
            ingredientId,
            ingredientName: pantryIngredient.name,
            quantity,
            unit: pantryIngredient.unit
          };
        })
      : [];

    return { name, notes, ingredients };
  }

  addRecipe(recipe) {
    const validated = this.validateRecipe(recipe);

    const newRecipe = {
      id: this.createId(),
      name: validated.name,
      notes: validated.notes,
      ingredients: validated.ingredients
    };

    this.state.recipes.push(newRecipe);
    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  updateRecipe(recipe) {
    const existing = this.findRecipeById(recipe.id);
    if (!existing) throw new Error('Recipe not found.');

    const validated = this.validateRecipe(recipe);

    existing.name = validated.name;
    existing.notes = validated.notes;
    existing.ingredients = validated.ingredients;

    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  deleteRecipe(id) {
    this.state.recipes = this.state.recipes.filter((item) => item.id !== id);
    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  cookRecipe(recipeId) {
    const recipe = this.findRecipeById(recipeId);
    if (!recipe) throw new Error('Recipe not found.');

    // Validate stock before deducting
    for (const req of recipe.ingredients) {
      const pantryItem = this.findIngredientById(req.ingredientId);

      if (!pantryItem) {
        throw new Error(`Missing pantry ingredient: ${req.ingredientName}`);
      }

      if (pantryItem.unit !== req.unit) {
        throw new Error(
          `Unit mismatch for ${pantryItem.name}. Pantry has "${pantryItem.unit}" but recipe needs "${req.unit}".`
        );
      }

      if (pantryItem.quantity < req.quantity) {
        throw new Error(
          `Not enough ${pantryItem.name}. Need ${req.quantity} ${req.unit}, but only have ${pantryItem.quantity} ${pantryItem.unit}.`
        );
      }
    }

    // Deduct
    for (const req of recipe.ingredients) {
      const pantryItem = this.findIngredientById(req.ingredientId);
      pantryItem.quantity = Number((pantryItem.quantity - req.quantity).toFixed(3));
    }

    this.save();

    return {
      success: true,
      message: `"${recipe.name}" cooked successfully.`,
      state: this.getState()
    };
  }
}

module.exports = Store;