let state = {
  ingredients: [],
  recipes: []
};

let currentRecipeIngredients = [];

const ingredientForm = document.getElementById('ingredient-form');
const ingredientIdInput = document.getElementById('ingredient-id');
const ingredientNameInput = document.getElementById('ingredient-name');
const ingredientQtyInput = document.getElementById('ingredient-qty');
const ingredientUnitInput = document.getElementById('ingredient-unit');
const ingredientCancelBtn = document.getElementById('ingredient-cancel');
const ingredientList = document.getElementById('ingredient-list');

const recipeForm = document.getElementById('recipe-form');
const recipeIdInput = document.getElementById('recipe-id');
const recipeNameInput = document.getElementById('recipe-name');
const recipeNotesInput = document.getElementById('recipe-notes');
const recipeIngredientSelect = document.getElementById('recipe-ingredient-select');
const recipeIngredientQty = document.getElementById('recipe-ingredient-qty');
const addRecipeIngredientBtn = document.getElementById('add-recipe-ingredient');
const recipeIngredientPreview = document.getElementById('recipe-ingredient-preview');
const recipeCancelBtn = document.getElementById('recipe-cancel');
const recipeList = document.getElementById('recipe-list');

const messageBox = document.getElementById('message');

function showMessage(text) {
  messageBox.textContent = text;
  messageBox.classList.add('show');
  setTimeout(() => messageBox.classList.remove('show'), 2500);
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
}

function renderAll() {
  renderIngredientOptions();
  renderIngredients();
  renderRecipeIngredientPreview();
  renderRecipes();
}

function resetIngredientForm() {
  ingredientIdInput.value = '';
  ingredientNameInput.value = '';
  ingredientQtyInput.value = '';
  ingredientUnitInput.value = '';
}

function resetRecipeForm() {
  recipeIdInput.value = '';
  recipeNameInput.value = '';
  recipeNotesInput.value = '';
  currentRecipeIngredients = [];
  recipeIngredientQty.value = '';
  renderRecipeIngredientPreview();
}

function renderIngredientOptions() {
  recipeIngredientSelect.innerHTML = '';

  if (state.ingredients.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'No pantry ingredients available';
    recipeIngredientSelect.appendChild(option);
    return;
  }

  for (const ingredient of state.ingredients) {
    const option = document.createElement('option');
    option.value = ingredient.id;
    option.textContent = `${ingredient.name} (${ingredient.quantity} ${ingredient.unit} in pantry)`;
    recipeIngredientSelect.appendChild(option);
  }
}

function renderIngredients() {
  ingredientList.innerHTML = '';

  if (state.ingredients.length === 0) {
    ingredientList.innerHTML = '<div class="card">No ingredients yet.</div>';
    return;
  }

  for (const ingredient of state.ingredients) {
    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
      <h3>${escapeHtml(ingredient.name)}</h3>
      <div class="meta">Quantity: ${ingredient.quantity} ${escapeHtml(ingredient.unit)}</div>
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

  for (const item of currentRecipeIngredients) {
    const div = document.createElement('div');
    div.className = 'recipe-item';
    div.innerHTML = `
      <div>
        <strong>${escapeHtml(item.ingredientName)}</strong><br />
        ${item.quantity} ${escapeHtml(item.unit)}
      </div>
      <div>
        <button class="danger" data-action="remove-recipe-ingredient" data-id="${item.ingredientId}">Remove</button>
      </div>
    `;
    recipeIngredientPreview.appendChild(div);
  }
}

function renderRecipes() {
  recipeList.innerHTML = '';

  if (state.recipes.length === 0) {
    recipeList.innerHTML = '<div class="card">No recipes yet.</div>';
    return;
  }

  for (const recipe of state.recipes) {
    const card = document.createElement('div');
    card.className = 'card';

    const ingredientsHtml = recipe.ingredients.length
      ? recipe.ingredients
          .map(
            (ri) =>
              `<li>${escapeHtml(ri.ingredientName)} - ${ri.quantity} ${escapeHtml(ri.unit)}</li>`
          )
          .join('')
      : '<li>No ingredients</li>';

    card.innerHTML = `
      <h3>${escapeHtml(recipe.name)}</h3>
      <div class="meta">${escapeHtml(recipe.notes || 'No notes')}</div>
      <div class="meta"><strong>Ingredients:</strong></div>
      <ul>${ingredientsHtml}</ul>
      <div class="item-actions">
        <button class="success" data-action="cook-recipe" data-id="${recipe.id}">Cook</button>
        <button class="secondary" data-action="edit-recipe" data-id="${recipe.id}">Edit</button>
        <button class="danger" data-action="delete-recipe" data-id="${recipe.id}">Delete</button>
      </div>
    `;

    recipeList.appendChild(card);
  }
}

ingredientForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    id: ingredientIdInput.value.trim(),
    name: ingredientNameInput.value.trim(),
    quantity: ingredientQtyInput.value,
    unit: ingredientUnitInput.value.trim()
  };

  try {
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
    renderAll();
  } catch (error) {
    alert(error.message);
  }
});

ingredientCancelBtn.addEventListener('click', () => {
  resetIngredientForm();
});

ingredientList.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'edit-ingredient') {
    const ingredient = state.ingredients.find((i) => i.id === id);
    if (!ingredient) return;

    ingredientIdInput.value = ingredient.id;
    ingredientNameInput.value = ingredient.name;
    ingredientQtyInput.value = ingredient.quantity;
    ingredientUnitInput.value = ingredient.unit;
  }

  if (action === 'delete-ingredient') {
    if (!confirm('Delete this ingredient? It will also be removed from recipes.')) return;

    const result = await window.pantryAPI.deleteIngredient(id);
    state = result.state;
    renderAll();
    showMessage('Ingredient deleted.');
  }
});

addRecipeIngredientBtn.addEventListener('click', () => {
  const ingredientId = recipeIngredientSelect.value;
  const qty = Number(recipeIngredientQty.value);

  if (!ingredientId) {
    alert('Select an ingredient first.');
    return;
  }

  if (!Number.isFinite(qty) || qty <= 0) {
    alert('Enter a valid amount needed.');
    return;
  }

  const pantryIngredient = state.ingredients.find((i) => i.id === ingredientId);
  if (!pantryIngredient) {
    alert('Selected ingredient was not found.');
    return;
  }

  const existing = currentRecipeIngredients.find((item) => item.ingredientId === ingredientId);
  if (existing) {
    existing.quantity = Number((existing.quantity + qty).toFixed(3));
  } else {
    currentRecipeIngredients.push({
      ingredientId: pantryIngredient.id,
      ingredientName: pantryIngredient.name,
      quantity: qty,
      unit: pantryIngredient.unit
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

  const payload = {
    id: recipeIdInput.value.trim(),
    name: recipeNameInput.value.trim(),
    notes: recipeNotesInput.value.trim(),
    ingredients: currentRecipeIngredients.map((item) => ({
      ingredientId: item.ingredientId,
      quantity: item.quantity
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
    renderAll();
  } catch (error) {
    alert(error.message);
  }
});

recipeCancelBtn.addEventListener('click', () => {
  resetRecipeForm();
});

recipeList.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'edit-recipe') {
    const recipe = state.recipes.find((r) => r.id === id);
    if (!recipe) return;

    recipeIdInput.value = recipe.id;
    recipeNameInput.value = recipe.name;
    recipeNotesInput.value = recipe.notes || '';
    currentRecipeIngredients = recipe.ingredients.map((ri) => ({
      ingredientId: ri.ingredientId,
      ingredientName: ri.ingredientName,
      quantity: ri.quantity,
      unit: ri.unit
    }));

    renderRecipeIngredientPreview();
  }

  if (action === 'delete-recipe') {
    if (!confirm('Delete this recipe?')) return;

    const result = await window.pantryAPI.deleteRecipe(id);
    state = result.state;
    renderAll();
    showMessage('Recipe deleted.');
  }

  if (action === 'cook-recipe') {
    const result = await window.pantryAPI.cookRecipe(id);
    state = result.state;
    renderAll();

    if (result.success) {
      showMessage(result.message || 'Recipe cooked.');
    }
  }
});

loadState();