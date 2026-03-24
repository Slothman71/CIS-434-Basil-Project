const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const Store = require('./store');

const store = new Store();

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---------- IPC helpers ----------
function getAppState() {
  return store.getState();
}

// ---------- IPC handlers ----------
ipcMain.handle('app:get-state', async () => {
  return getAppState();
});

ipcMain.handle('ingredient:add', async (_event, ingredient) => {
  return store.addIngredient(ingredient);
});

ipcMain.handle('ingredient:update', async (_event, ingredient) => {
  return store.updateIngredient(ingredient);
});

ipcMain.handle('ingredient:delete', async (_event, id) => {
  return store.deleteIngredient(id);
});

ipcMain.handle('recipe:add', async (_event, recipe) => {
  return store.addRecipe(recipe);
});

ipcMain.handle('recipe:update', async (_event, recipe) => {
  return store.updateRecipe(recipe);
});

ipcMain.handle('recipe:delete', async (_event, id) => {
  return store.deleteRecipe(id);
});

ipcMain.handle('recipe:cook', async (_event, recipeId) => {
  try {
    return store.cookRecipe(recipeId);
  } catch (error) {
    await dialog.showMessageBox({
      type: 'error',
      title: 'Cannot Cook Recipe',
      message: error.message
    });

    return {
      success: false,
      error: error.message,
      state: store.getState()
    };
  }
});