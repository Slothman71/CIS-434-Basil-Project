const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pantryAPI', {
  getState: () => ipcRenderer.invoke('app:get-state'),
  confirmDelete: () => ipcRenderer.invoke('dialog:confirm-delete'),
  confirmUnitChange: () => ipcRenderer.invoke('dialog:confirm-unit-change'),

  addIngredient: (ingredient) => ipcRenderer.invoke('ingredient:add', ingredient),
  updateIngredient: (ingredient) => ipcRenderer.invoke('ingredient:update', ingredient),
  deleteIngredient: (id) => ipcRenderer.invoke('ingredient:delete', id),

  addRecipe: (recipe) => ipcRenderer.invoke('recipe:add', recipe),
  updateRecipe: (recipe) => ipcRenderer.invoke('recipe:update', recipe),
  deleteRecipe: (id) => ipcRenderer.invoke('recipe:delete', id),
  checkRecipeAvailability: (recipeId) => ipcRenderer.invoke('recipe:check-availability', recipeId),
  showRecipeAvailability: (recipeId) => ipcRenderer.invoke('recipe:show-availability', recipeId),

  cookRecipe: (recipeId) => ipcRenderer.invoke('recipe:cook', recipeId)
});