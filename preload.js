const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pantryAPI', {
  getState: () => ipcRenderer.invoke('app:get-state'),

  addIngredient: (ingredient) => ipcRenderer.invoke('ingredient:add', ingredient),
  updateIngredient: (ingredient) => ipcRenderer.invoke('ingredient:update', ingredient),
  deleteIngredient: (id) => ipcRenderer.invoke('ingredient:delete', id),

  addRecipe: (recipe) => ipcRenderer.invoke('recipe:add', recipe),
  updateRecipe: (recipe) => ipcRenderer.invoke('recipe:update', recipe),
  deleteRecipe: (id) => ipcRenderer.invoke('recipe:delete', id),

  cookRecipe: (recipeId) => ipcRenderer.invoke('recipe:cook', recipeId)
});