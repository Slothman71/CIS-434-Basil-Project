const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');
const crypto = require('node:crypto');

const UNIT_DEFINITIONS = {
  g: { base: 'g', factor: 1 },
  kg: { base: 'g', factor: 1000 },
  oz: { base: 'g', factor: 28.3495 },
  lb: { base: 'g', factor: 453.592 },

  ml: { base: 'ml', factor: 1 },
  l: { base: 'ml', factor: 1000 },
  floz: { base: 'ml', factor: 29.5735 },
  tsp: { base: 'ml', factor: 4.92892 },
  tbsp: { base: 'ml', factor: 14.7868 },
  cup: { base: 'ml', factor: 236.588 },
  pint: { base: 'ml', factor: 473.176 },
  gallon: { base: 'ml', factor: 3785.41 },


  count: { base: 'count', factor: 1 }
};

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
      ],
      history: []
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
      const loaded = JSON.parse(raw);
      if (!Array.isArray(loaded.ingredients)) loaded.ingredients = [];
      if (!Array.isArray(loaded.recipes)) loaded.recipes = [];
      if (!Array.isArray(loaded.history)) loaded.history = [];
      return loaded;
    } catch (error) {
      console.error('Failed to load store:', error);
      return this.defaultState();
    }
  }

  save() {
    this.sortState();
    fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf8');
  }

  getState() {
    this.sortState();
    return structuredClone(this.state);
  }

  createId() {
    return crypto.randomUUID();
  }

  addHistory(type, message) {
    if (!Array.isArray(this.state.history)) {
      this.state.history = [];
    }

    this.state.history.unshift({
      id: this.createId(),
      type,
      message,
      timestamp: new Date().toISOString()
    });

    this.state.history = this.state.history.slice(0, 100);
  }

  normalizeName(name) {
    return String(name || '').trim();
  }

  normalizeKey(name) {
    return this.normalizeName(name).toLowerCase();
  }

  sortState() {
    this.state.ingredients.sort((a, b) =>
      this.normalizeName(a.name).localeCompare(this.normalizeName(b.name), undefined, { sensitivity: 'base' })
    );

    this.state.recipes.sort((a, b) =>
      this.normalizeName(a.name).localeCompare(this.normalizeName(b.name), undefined, { sensitivity: 'base' })
    );

    for (const recipe of this.state.recipes) {
      recipe.ingredients.sort((a, b) =>
        this.normalizeName(a.ingredientName).localeCompare(this.normalizeName(b.ingredientName), undefined, { sensitivity: 'base' })
      );
    }
  }

  getUnitDefinition(unit) {
    const def = UNIT_DEFINITIONS[unit.toLowerCase()];
    if (!def) {
      throw new Error(`Unsupported unit: ${unit}`);
    }
    return def;
  }

  convertToBase(quantity, unit) {
    const def = this.getUnitDefinition(unit);
    return Number((quantity * def.factor).toFixed(3));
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

  formatShortage(req, pantryItem, type = 'insufficient') {
    // ✅ Missing pantry item
    if (type === 'missing' || !pantryItem) {
      return `${req.ingredientName} (missing from pantry)`;
    }

    // ✅ Unit mismatch
    if (type === 'unit-mismatch') {
      return `${req.ingredientName} (unit mismatch)`;
    }

    const baseShortage = req.quantity - pantryItem.quantity;

    // Safety fallback
    if (baseShortage <= 0) {
      return null;
    }

    const unitDef = UNIT_DEFINITIONS[req.displayUnit];

    // Fallback if unit definition is missing (should never happen)
    if (!unitDef) {
      return `Not enough ${req.ingredientName}.`;
    }

    const displayShortage = baseShortage / unitDef.factor;
    const rounded = Number(displayShortage.toFixed(2));

    // ✅ Count units use serving labels
    if (req.displayUnit === 'count') {
      const label = req.servingLabel || 'count';


      return `Not enough ${req.ingredientName}. Need ${rounded} ${label} more.`;
    }

    // ✅ Weight / volume units
    return `Not enough ${req.ingredientName}. Need ${rounded} ${req.displayUnit} more.`;
  }

  checkAvailabilityCore(recipeId) {
    const recipe = this.findRecipeById(recipeId);
    if (!recipe) throw new Error('Recipe not found.');

    const shortages = [];

    for (const req of recipe.ingredients) {
      const pantryItem = this.findIngredientById(req.ingredientId);

      if (!pantryItem) {
        shortages.push({
          req,
          pantryItem: null,
          type: 'missing'
        });
        continue;
      }

      if (pantryItem.baseUnit !== req.baseUnit) {
        shortages.push({
          req,
          pantryItem,
          type: 'unit-mismatch'
        });
        continue;
      }

      if (pantryItem.quantity < req.quantity) {
        shortages.push({
          req,
          pantryItem,
          type: 'insufficient'
        });
      }
    }

    return shortages;
  }

  addIngredient(ingredient) {
    const name = this.normalizeName(ingredient.name);
    const quantity = this.toNumber(ingredient.quantity);
    const unit = this.normalizeUnit(ingredient.unit);

    const baseQty = this.convertToBase(quantity, unit);
    const def = this.getUnitDefinition(unit);
    const servingLabel = this.normalizeName(ingredient.servingLabel);
    const displayQuantity = quantity;
    const displayUnit = unit;

    if (!name) throw new Error('Ingredient name is required.');
    if (!unit) throw new Error('Ingredient unit is required.');

    const duplicate = this.state.ingredients.find(
      (item) => this.normalizeKey(item.name) === this.normalizeKey(name)
    );

    if (duplicate) {
      throw new Error('Duplicate ingredient. Please enter a different ingredient name.');
    }

    const newIngredient = {
      id: this.createId(),
      name,
      quantity: baseQty,              // ✅ base units (math)
      baseUnit: def.base,              // g / ml / count
      displayQuantity,                 // ✅ what user entered
      displayUnit,                     // ✅ what user chose
      servingLabel: servingLabel || null
    };

    this.state.ingredients.push(newIngredient);
    this.addHistory('Ingredient', `Added ingredient: ${name}`);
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
    const quantity = this.toNumber(ingredient.quantity);
    const unit = this.normalizeUnit(ingredient.unit);
    const servingLabel = this.normalizeName(ingredient.servingLabel);
    const baseQty = this.convertToBase(quantity, unit);
    const def = this.getUnitDefinition(unit);

    if (!name) throw new Error('Ingredient name is required.');
    if (!unit) throw new Error('Ingredient unit is required.');

    const duplicate = this.state.ingredients.find(
      (item) => item.id !== existing.id && this.normalizeKey(item.name) === this.normalizeKey(name)
    );

    if (duplicate) {
      throw new Error('Duplicate ingredient. Please enter a different ingredient name.');
    }

    const oldName = existing.name;

    existing.name = name;
    existing.quantity = baseQty;          // ✅ base units
    existing.baseUnit = def.base;          // ✅ g / ml / count
    existing.displayQuantity = quantity;  // ✅ user-entered value
    existing.displayUnit = unit;           // ✅ user-selected unit
    existing.servingLabel = servingLabel || null;


    // Update changes to recipe ingredients
    for (const recipe of this.state.recipes) {
      for (const ri of recipe.ingredients) {
        if (ri.ingredientId === existing.id) {
          ri.ingredientName = name;

          // ✅ Update serving label (count-based ingredients)
          if (existing.baseUnit === 'count') {
            ri.servingLabel = existing.servingLabel || null;
          }

        }
      }
    }


    this.addHistory('Alteration', `Edited ingredient: ${oldName} → ${name}`);
    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  deleteIngredient(id) {
    const existing = this.findIngredientById(id);
    this.state.ingredients = this.state.ingredients.filter((item) => item.id !== id);

    // Remove deleted ingredient from recipes too
    for (const recipe of this.state.recipes) {
      recipe.ingredients = recipe.ingredients.filter((ri) => ri.ingredientId !== id);
    }

    if (existing) {
      this.addHistory('Ingredient', `Deleted ingredient: ${existing.name}`);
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

    const seenIngredientIds = new Set();

    const rawIngredients = Array.isArray(recipe.ingredients)
      ? recipe.ingredients
      : [];

    // ✅ ✅ BLOCK EMPTY RECIPES HERE (correct place)
    if (rawIngredients.length === 0) {
      throw new Error('A recipe must have at least one ingredient.');
    }

    const ingredients = rawIngredients.map((ri) => {
      const ingredientId = String(ri.ingredientId || '').trim();
      const displayUnit = this.normalizeUnit(ri.unit);
      const quantity = this.toNumber(ri.quantity);


      if (!ingredientId) {
        throw new Error('Each recipe ingredient must reference a pantry ingredient.');
      }

      if (seenIngredientIds.has(ingredientId)) {
        throw new Error('Duplicate recipe ingredient. Please enter each ingredient only once.');
      }
      seenIngredientIds.add(ingredientId);

      if (!displayUnit) {
        throw new Error('Recipe ingredient unit is required.');
      }

      const pantryIngredient = this.findIngredientById(ingredientId);
      if (!pantryIngredient) {
        throw new Error('A selected pantry ingredient no longer exists.');
      }

      const unitDef = this.getUnitDefinition(displayUnit);

      // ✅ Enforce same UNIT TYPE (weight, volume, count)
      if (pantryIngredient.baseUnit !== unitDef.base) {
        throw new Error(
          `Invalid unit for ${pantryIngredient.name}. Unit must match ingredient type.`
        );
      }

      const convertedQty = this.convertToBase(quantity, displayUnit);

      return {
        ingredientId,
        ingredientName: pantryIngredient.name,

        // ✅ base units (for deduction)
        quantity: convertedQty,
        baseUnit: pantryIngredient.baseUnit,

        // ✅ display values (for UI)
        displayQuantity: quantity,
        displayUnit,

        // ✅ ONLY needed for count units
        servingLabel: pantryIngredient.servingLabel || null

      };

    });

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
    this.addHistory('Recipe', `Added recipe: ${validated.name}`);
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

    const oldName = existing.name;

    existing.name = validated.name;
    existing.notes = validated.notes;
    existing.ingredients = validated.ingredients;

    this.addHistory('Recipe', `Updated recipe: ${oldName} → ${validated.name}`);
    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  deleteRecipe(id) {
    const existing = this.findRecipeById(id);
    this.state.recipes = this.state.recipes.filter((item) => item.id !== id);
    if (existing) {
      this.addHistory('Recipe', `Deleted recipe: ${existing.name}`);
    }
    this.save();

    return {
      success: true,
      state: this.getState()
    };
  }

  checkRecipeAvailability(recipeId) {
    const shortages = this.checkAvailabilityCore(recipeId);

    const missing = shortages
      .map(({ req, pantryItem, type }) => this.formatShortage(req, pantryItem, type))
      .filter(Boolean);

    return {
      canCook: missing.length === 0,
      missing
    };
  }

  cookRecipe(recipeId) {
    const recipe = this.findRecipeById(recipeId);
    if (!recipe) throw new Error('Recipe not found.');


    if (!recipe.ingredients || recipe.ingredients.length === 0) {
      throw new Error('This recipe has no ingredients and cannot be cooked.');
    }

    // ✅ Get ALL shortages at once
    const shortages = this.checkAvailabilityCore(recipeId)
      .map(({ req, pantryItem, type }) => this.formatShortage(req, pantryItem, type))
      .filter(Boolean);

    // ❌ If ANY shortages exist, abort cooking
    if (shortages.length > 0) {
      throw new Error(
        `Cannot cook recipe. Missing or insufficient ingredients:\n\n` +
        shortages.map(s => `• ${s}`).join('\n')
      );
    }

    // ✅ All good — perform deduction
    for (const req of recipe.ingredients) {
      const pantryItem = this.findIngredientById(req.ingredientId);
      pantryItem.quantity = Number(
        (pantryItem.quantity - req.quantity).toFixed(3)
      );

      // ✅ Keep displayQuantity in sync
      const def = this.getUnitDefinition(pantryItem.displayUnit);
      pantryItem.displayQuantity = Number(
        (pantryItem.quantity / def.factor).toFixed(3)
      );
    }


    this.addHistory(
      'Cooked Recipe',
      `Cooked "${recipe.name}"`
    );

    this.save();

    return {
      success: true,
      message: `"${recipe.name}" cooked successfully.`,
      state: this.getState()
    };
  }
}

module.exports = Store;