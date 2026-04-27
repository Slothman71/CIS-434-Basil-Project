let state = {
  ingredients: [],
  recipes: [],
  history: []
};

let currentRecipeIngredients = [];
let activeCookingRecipe = null;

const pantryHeader = document.getElementById('pantry-header');
const pantrySearchInput = document.getElementById('pantry-search');
const pantryOverlay = document.getElementById('pantry-form-overlay');
const pantryFormTitle = document.getElementById('pantry-form-title');
const addIngredientBtn = document.getElementById('add-ingredient-btn');
const ingredientForm = document.getElementById('ingredient-form');
const ingredientIdInput = document.getElementById('ingredient-id');
const ingredientNameInput = document.getElementById('ingredient-name');
const ingredientQtyInput = document.getElementById('ingredient-qty');
const ingredientUnitSelect = document.getElementById('ingredient-unit');
const ingredientServingLabelInput = document.getElementById('ingredient-serving-label');
const ingredientCancelBtn = document.getElementById('ingredient-cancel');
const ingredientList = document.getElementById('ingredient-list');

const recipeHeader = document.getElementById('recipe-header');
const recipeSearchInput = document.getElementById('recipe-search');
const recipeListView = document.getElementById('recipe-list-view');
const recipeFormView = document.getElementById('recipe-form-view');
const addRecipeBtn = document.getElementById('add-recipe-btn');
const recipeForm = document.getElementById('recipe-form');
const recipeIdInput = document.getElementById('recipe-id');
const recipeNameInput = document.getElementById('recipe-name');
const recipeNotesInput = document.getElementById('recipe-notes');
const recipeIngredientSearchInput = document.getElementById('recipe-ingredient-search');
const recipeIngredientSelect = document.getElementById('recipe-ingredient-select');
const recipeIngredientQty = document.getElementById('recipe-ingredient-qty');
const recipeIngredientUnitSelect = document.getElementById('recipe-ingredient-unit');
const addRecipeIngredientBtn = document.getElementById('add-recipe-ingredient');
const recipeIngredientPreview = document.getElementById('recipe-ingredient-preview');
const recipeCancelBtn = document.getElementById('recipe-cancel');
const recipeList = document.getElementById('recipe-list');

const cookingOverlay = document.getElementById('cooking-overlay');
const cookingTitle = document.getElementById('cooking-title');
const cookingNotes = document.getElementById('cooking-notes');
const finishCookingBtn = document.getElementById('finish-cooking-btn');
const cancelCookingBtn = document.getElementById('cancel-cooking-btn');

const messageBox = document.getElementById('message');
const historyList = document.getElementById('history-list');

const tabs = document.querySelectorAll('.tab');
const pages = document.querySelectorAll('.tab-page');


document.addEventListener('click', (event) => {
  // Ignore clicks inside cards

  if (
    event.target.closest('.card') ||
    event.target.closest('#pantry-form-panel') ||
    event.target.closest('#recipe-form-view')
  ) {
    return;
  }


  // Close all active cards
  document.querySelectorAll('.card.active')
    .forEach(card => card.classList.remove('active'));
});

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;

    // Update tab buttons
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    // Show correct page
    pages.forEach(page => {
      page.classList.toggle(
        'hidden',
        page.id !== `tab-${target}`
      );
    });
  });
});


function updateServingLabelVisibility() {
  ingredientServingLabelInput.style.display =
    ingredientUnitSelect.value === 'count' ? 'block' : 'none';
}

ingredientUnitSelect.addEventListener('change', updateServingLabelVisibility);

function activateCard(card) {
  document.querySelectorAll('.card.active')
    .forEach(c => c.classList.remove('active'));

  card.classList.add('active');
}

function showMessage(text) {
  messageBox.textContent = text;
  messageBox.classList.add('show');
  setTimeout(() => messageBox.classList.remove('show'), 2500);
}

function showCenteredError(text) {
  messageBox.textContent = text;
  messageBox.classList.add('show', 'centered-error');


  // Fade out first (stay centered)
  setTimeout(() => {
    messageBox.classList.remove('show');
  }, 2200);

  // Reset layout only after invisible
  setTimeout(() => {
    messageBox.classList.remove('centered-error');
  }, 2500);

}

function isDuplicateIngredientError(error) {
  return String(error.message || '').toLowerCase().includes('duplicate ingredient');
}

function sortByName(items, getName) {
  return [...items].sort((a, b) =>
    getName(a).localeCompare(getName(b), undefined, { sensitivity: 'base' })
  );
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function loadState() {
  state = await window.pantryAPI.getState();
  renderAll();
  closePantryForm();
  showRecipeListView();
}

function renderAll() {
  renderIngredientOptions();
  renderIngredients();
  renderRecipeIngredientPreview();
  renderRecipes();
  renderHistory();
}


function closePantryForm() {
  pantryOverlay.classList.remove('open');
}



function openPantryForm(mode = 'add') {
  pantryFormTitle.textContent =
    mode === 'edit' ? 'Edit Ingredient' : 'Add Ingredient';

  pantryOverlay.classList.add('open');
}



addIngredientBtn.addEventListener('click', () => {
  resetIngredientForm();
  openPantryForm('add');
});

ingredientCancelBtn.addEventListener('click', closePantryForm);

function openCookingView(recipe) {
  activeCookingRecipe = recipe;

  cookingTitle.textContent = `Cooking: ${recipe.name}`;

  cookingNotes.innerHTML = recipe.notes
    ? recipe.notes
      .split('\n')
      .map(line => `<p>${escapeHtml(line)}</p>`)
      .join('')
    : '<p>No cooking notes provided.</p>';

  cookingOverlay.classList.add('open');
}

function closeCookingView() {
  activeCookingRecipe = null;
  cookingOverlay.classList.remove('open');
}

finishCookingBtn.addEventListener('click', async () => {
  if (!activeCookingRecipe) return;

  const result = await window.pantryAPI.cookRecipe(activeCookingRecipe.id);

  state = result.state;
  closeCookingView();
  renderAll();

  if (result.success) {
    showMessage(result.message || 'Recipe cooked.');
  }
});

cancelCookingBtn.addEventListener('click', () => {
  closeCookingView();
});

function showRecipeListView() {
  recipeListView.classList.remove('hidden');
  recipeFormView.classList.add('hidden');

  recipeSearchInput.value = '';
  renderRecipes();

  recipeHeader.textContent = 'Recipes';
}

function showRecipeFormView(mode = 'add') {
  recipeListView.classList.add('hidden');
  recipeFormView.classList.remove('hidden');

  recipeHeader.textContent =
    mode === 'edit' ? 'Edit Recipe' : 'Add Recipe';
}

addRecipeBtn.addEventListener('click', () => {
  resetRecipeForm();
  showRecipeFormView();
});

recipeCancelBtn.addEventListener('click', () => {
  resetRecipeForm();
  showRecipeListView();
});

function filterBySearch(items, query, getText) {
  const q = query.trim().toLowerCase();
  if (!q) return items;

  return items.filter(item =>
    getText(item).toLowerCase().includes(q)
  );
}


function resetIngredientForm() {
  ingredientIdInput.value = '';
  ingredientNameInput.value = '';
  ingredientQtyInput.value = '';
  ingredientServingLabelInput.value = '';
  ingredientUnitSelect.value = 'g';

  updateServingLabelVisibility();
}


const UNIT_TYPE_MAP = {
  // Weight
  g: 'weight',
  kg: 'weight',
  oz: 'weight',
  lb: 'weight',

  // Volume
  ml: 'volume',
  l: 'volume',
  floz: 'volume',

  tsp: 'volume',
  tbsp: 'volume',
  cup: 'volume',
  pint: 'volume',
  gallon: 'volume',


  // Count
  count: 'count'
};


function resetRecipeForm() {
  recipeIdInput.value = '';
  recipeNameInput.value = '';
  recipeNotesInput.value = '';
  currentRecipeIngredients = [];
  recipeIngredientQty.value = '';
  recipeIngredientSelect.value = '';
  recipeIngredientUnitSelect.innerHTML =
    '<option value="">Unit</option>';
  recipeIngredientUnitSelect.disabled = true;
  recipeIngredientSearchInput.value = '';
  renderIngredientOptions();
  renderRecipeIngredientPreview();
}

function renderIngredientOptions() {
  recipeIngredientSelect.innerHTML = '<option value="" disabled selected>-Select ingredient-</option>';


  const filteredIngredients = sortByName(
    filterBySearch(
      state.ingredients,
      recipeIngredientSearchInput.value,
      ingredient => ingredient.name
    ),
    ingredient => ingredient.name
  );

  if (filteredIngredients.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'No matching ingredients';
    recipeIngredientSelect.appendChild(option);
    return;
  }

  for (const ingredient of filteredIngredients) {
    const unitLabel =
      ingredient.displayUnit === 'count'
        ? (ingredient.servingLabel || 'count')
        : ingredient.displayUnit;
    const option = document.createElement('option');
    option.value = ingredient.id;


    option.textContent = `${ingredient.name} (${ingredient.displayQuantity} ${unitLabel} in pantry)`;
    recipeIngredientSelect.appendChild(option);
  }
}

function renderIngredients() {
  ingredientList.innerHTML = '';

  const filteredIngredients = sortByName(
    filterBySearch(
      state.ingredients,
      pantrySearchInput.value,
      ingredient => ingredient.name
    ),
    ingredient => ingredient.name
  );

  if (filteredIngredients.length === 0) {
    ingredientList.innerHTML =
      '<div class="card">No matching ingredients.</div>';
    return;
  }

  for (const ingredient of filteredIngredients) {
    let unitLabel =
      ingredient.displayUnit === 'count'
        ? (ingredient.servingLabel || 'count')
        : ingredient.displayUnit;

    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
      <h3>${escapeHtml(ingredient.name)}</h3>
      <div class="meta">Quantity: ${ingredient.displayQuantity} ${escapeHtml(unitLabel)}</div>
      <div class="item-actions">
        <button class="secondary" data-action="edit-ingredient" data-id="${ingredient.id}">Edit</button>
        <button class="danger" data-action="delete-ingredient" data-id="${ingredient.id}">Delete</button>
      </div>
    `;

    ingredientList.appendChild(card);
  }
}

function renderRecipeIngredientPreview() {
  recipeIngredientPreview.innerHTML = '';

  if (currentRecipeIngredients.length === 0) {
    recipeIngredientPreview.innerHTML = '<div class="card">No ingredients in this recipe yet.</div>';
    return;
  }

  for (const item of sortByName(currentRecipeIngredients, item => item.ingredientName)) {
    const div = document.createElement('div');

    const unitLabel =
      item.unit === 'count'
        ? (item.servingLabel || 'count')
        : item.unit;


    div.className = 'recipe-item';
    div.innerHTML = `
      <div>
        <strong>${escapeHtml(item.ingredientName)}</strong><br />
        ${item.quantity} ${escapeHtml(unitLabel)}
      </div>
      <div>
        <button class="danger" data-action="remove-recipe-ingredient" data-id="${item.ingredientId}">Remove</button>
      </div>
    `;
    recipeIngredientPreview.appendChild(div);
  }
}

function formatHistoryTimestamp(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function renderHistory() {
  if (!historyList) return;

  historyList.innerHTML = '';

  const history = Array.isArray(state.history) ? state.history : [];

  if (history.length === 0) {
    historyList.innerHTML = '<div class="card">No history yet.</div>';
    return;
  }

  for (const entry of history) {
    const card = document.createElement('div');
    card.className = 'card history-card';
    card.innerHTML = `
      <h3>${escapeHtml(entry.type || 'History')}</h3>
      <div>${escapeHtml(entry.message || '')}</div>
      <div class="meta">${escapeHtml(formatHistoryTimestamp(entry.timestamp))}</div>
    `;
    historyList.appendChild(card);
  }
}

function renderRecipes() {
  recipeList.innerHTML = '';

  const filteredRecipes = sortByName(
    filterBySearch(
      state.recipes,
      recipeSearchInput.value,
      recipe =>
        recipe.name +
        ' ' +
        recipe.ingredients.map(i => i.ingredientName).join(' ')
    ),
    recipe => recipe.name
  );

  if (filteredRecipes.length === 0) {
    recipeList.innerHTML =
      '<div class="card">No matching recipes.</div>';
    return;
  }

  for (const recipe of filteredRecipes) {
    const card = document.createElement('div');
    card.className = 'card';

    const ingredientsHtml = recipe.ingredients.length
      ? sortByName(recipe.ingredients, ri => ri.ingredientName)
        .map((ri) => {
          // ✅ Compute unit label PER ingredient
          const unitLabel =
            ri.displayUnit === 'count'
              ? (ri.servingLabel || 'count')
              : ri.displayUnit;

          return `
              <li>
                ${escapeHtml(ri.ingredientName)} -
                ${ri.displayQuantity} ${escapeHtml(unitLabel)}
              </li>
            `;
        })
        .join('')
      : '<li>No ingredients</li>';

    card.innerHTML = `
      <h3 class="card-title">${escapeHtml(recipe.name)}</h3>
      <div class="recipe-details">
     
      <div class="meta"><strong>Ingredients:</strong></div>
      <ul>${ingredientsHtml}</ul>
      </div>
      <div class="item-actions">
        <button class="success" data-action="cook-recipe" data-id="${recipe.id}">Cook</button>
        <button class="secondary" data-action="edit-recipe" data-id="${recipe.id}">Edit</button>
        <button class="secondary" data-action="check-availability" data-id="${recipe.id}">Check</button>
        <button class="danger" data-action="delete-recipe" data-id="${recipe.id}">Delete</button>
      </div>
    `;

    recipeList.appendChild(card);
  }
}

function populateRecipeUnitOptions(pantryIngredient) {
  recipeIngredientUnitSelect.innerHTML = '';
  recipeIngredientUnitSelect.disabled = false;

  const type = UNIT_TYPE_MAP[pantryIngredient.displayUnit];

  // ❌ Count cannot change units
  if (type === 'count') {
    const option = document.createElement('option');
    option.value = 'count';
    option.textContent = pantryIngredient.servingLabel || 'count';
    recipeIngredientUnitSelect.appendChild(option);
    recipeIngredientUnitSelect.disabled = true;
    return;
  }



  for (const [unit, unitType] of Object.entries(UNIT_TYPE_MAP)) {
    if (unitType === type) {
      const option = document.createElement('option');
      option.value = unit;
      option.textContent = unit;
      recipeIngredientUnitSelect.appendChild(option);
    }
  }

  // Default to pantry unit
  recipeIngredientUnitSelect.value = pantryIngredient.displayUnit;
}

ingredientForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    id: ingredientIdInput.value.trim(),
    name: ingredientNameInput.value.trim(),
    quantity: ingredientQtyInput.value,
    unit: ingredientUnitSelect.value,
    servingLabel: ingredientServingLabelInput.value.trim()
  };

  try {
    if (payload.id) {
      const existing = state.ingredients.find(i => i.id === payload.id);

      if (existing) {
        const oldType = UNIT_TYPE_MAP[existing.displayUnit];
        const newType = UNIT_TYPE_MAP[payload.unit];

        if (oldType !== newType) {
          const confirmed = await window.pantryAPI.confirmUnitChange();

          if (!confirmed) {
            return; // ❌ User canceled – do nothing
          }
        }
      }
    }

    if (payload.unit !== 'count') {
      payload.servingLabel = '';
    }

    let result;
    if (payload.id) {

      result = await window.pantryAPI.updateIngredient(payload);
      showMessage('Ingredient updated.');
    } else {
      result = await window.pantryAPI.addIngredient(payload);
      showMessage('Ingredient added.');
    }

    state = result.state;
    resetIngredientForm();
    closePantryForm();
    renderAll();
  } catch (error) {
    if (isDuplicateIngredientError(error)) {
      showCenteredError('That ingredient is already in your pantry. Please enter a different one.');
    } else {
      showCenteredError(error.message);
    }
  }
});

pantrySearchInput.addEventListener('input', renderIngredients);
recipeSearchInput.addEventListener('input', renderRecipes);
recipeIngredientSearchInput.addEventListener('input', () => {
  renderIngredientOptions();
});

ingredientList.addEventListener('click', async (event) => {
  const card = event.target.closest('.card');
  if (!card) return;

  // If clicking the card itself, activate it
  if (!event.target.closest('button')) {
    activateCard(card);
    return;
  }

  // Button logic continues as before
  const button = event.target.closest('button');
  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'edit-ingredient') {
    const ingredient = state.ingredients.find((i) => i.id === id);
    if (!ingredient) return;

    ingredientIdInput.value = ingredient.id;
    ingredientNameInput.value = ingredient.name;
    ingredientQtyInput.value = ingredient.displayQuantity;
    ingredientUnitSelect.value = ingredient.displayUnit;
    ingredientServingLabelInput.value = ingredient.servingLabel || '';

    updateServingLabelVisibility();
    openPantryForm('edit')
  }

  if (action === 'delete-ingredient') {
    const confirmed = await window.pantryAPI.confirmDelete();
    if (!confirmed) return;

    const result = await window.pantryAPI.deleteIngredient(id);
    state = result.state;
    renderAll();
    showMessage('Ingredient deleted.');
  }
});

recipeIngredientSelect.addEventListener('change', () => {
  const ingredientId = recipeIngredientSelect.value;
  const pantryIngredient =
    state.ingredients.find(i => i.id === ingredientId);

  if (!pantryIngredient) return;

  populateRecipeUnitOptions(pantryIngredient);
});

addRecipeIngredientBtn.addEventListener('click', () => {
  const ingredientId = recipeIngredientSelect.value;
  const qty = Number(recipeIngredientQty.value);
  const unit = recipeIngredientUnitSelect.value;

  if (!ingredientId) {
    showCenteredError('Select an ingredient first.');
    return;
  }

  if (!Number.isFinite(qty) || qty <= 0) {
    showCenteredError('Enter a valid amount needed.');
    return;
  }

  const pantryIngredient = state.ingredients.find(i => i.id === ingredientId);
  if (!pantryIngredient) {
    showCenteredError('Selected ingredient was not found.');
    return;
  }

  const existing = currentRecipeIngredients.find(
    item => item.ingredientId === ingredientId
  );

  if (existing) {
    // ✅ FIX: replace quantity & unit instead of adding
    existing.quantity = qty;
    existing.unit = unit;
    existing.servingLabel = pantryIngredient.servingLabel || null;
  } else {
    currentRecipeIngredients.push({
      ingredientId: pantryIngredient.id,
      ingredientName: pantryIngredient.name,
      quantity: qty,
      unit,
      servingLabel: pantryIngredient.servingLabel || null
    });
  }


  recipeIngredientQty.value = '';
  renderRecipeIngredientPreview();
});


recipeIngredientPreview.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'remove-recipe-ingredient') {
    currentRecipeIngredients = currentRecipeIngredients.filter((item) => item.ingredientId !== id);
    renderRecipeIngredientPreview();
  }
});

recipeForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (currentRecipeIngredients.length === 0) {
    showCenteredError('Add at least one ingredient before saving the recipe.');
    return;
  }

  const payload = {
    id: recipeIdInput.value.trim(),
    name: recipeNameInput.value.trim(),
    notes: recipeNotesInput.value.trim(),
    ingredients: currentRecipeIngredients.map((item) => ({
      ingredientId: item.ingredientId,

      // ✅ math (store will convert to base units)
      quantity: item.quantity,
      unit: item.unit,

      // ✅ display (must round-trip for edit mode)
      displayQuantity: item.quantity,
      displayUnit: item.unit,
      servingLabel: item.servingLabel || null

    }))
  };

  try {
    let result;
    if (payload.id) {
      result = await window.pantryAPI.updateRecipe(payload);
      showMessage('Recipe updated.');
    } else {
      result = await window.pantryAPI.addRecipe(payload);
      showMessage('Recipe added.');
    }

    state = result.state;
    resetRecipeForm();
    showRecipeListView();
    renderAll();
  } catch (error) {
    showCenteredError(error.message);
  }
});

recipeCancelBtn.addEventListener('click', () => {
  resetRecipeForm();
});

recipeList.addEventListener('click', async (event) => {
  const card = event.target.closest('.card');
  if (!card) return;

  if (!event.target.closest('button')) {
    activateCard(card);
    return;
  }

  const button = event.target.closest('button');
  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'edit-recipe') {
    const recipe = state.recipes.find((r) => r.id === id);
    if (!recipe) return;

    currentRecipeIngredients = recipe.ingredients.map((ri) => ({
      ingredientId: ri.ingredientId,
      ingredientName: ri.ingredientName,
      // ✅ restore display values
      quantity: ri.displayQuantity,
      unit: ri.displayUnit,
      // ✅ restore semantic label for count
      servingLabel: ri.servingLabel || null
    }));

    if (currentRecipeIngredients.length > 0) {
      const first = currentRecipeIngredients[0];
      recipeIngredientSelect.value = first.ingredientId;
      const pantryIngredient =
        state.ingredients.find(i => i.id === first.ingredientId);

      if (pantryIngredient) {
        populateRecipeUnitOptions(pantryIngredient);
      }
    }

    recipeIdInput.value = recipe.id;
    recipeNameInput.value = recipe.name;
    recipeNotesInput.value = recipe.notes || '';

    showRecipeFormView('edit');
    renderRecipeIngredientPreview();
  }

  if (action === 'check-availability') {
    await window.pantryAPI.showRecipeAvailability(id);
  }

  if (action === 'delete-recipe') {
    const confirmed = await window.pantryAPI.confirmDelete();
    if (!confirmed) return;

    const result = await window.pantryAPI.deleteRecipe(id);
    state = result.state;
    renderAll();
    showMessage('Recipe deleted.');
  }

  if (action === 'cook-recipe') {
    const recipe = state.recipes.find(r => r.id === id);
    if (!recipe) return;

    // ✅ Check availability first
    const availability = await window.pantryAPI.checkRecipeAvailability(id);

    if (!availability.canCook) {
      await window.pantryAPI.showRecipeAvailability(id);
      return;
    }

    // ✅ Enter cooking mode instead of deducting immediately
    openCookingView(recipe);
  }
});

loadState();