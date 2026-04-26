const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const Store = require('./store');

const store = new Store();

let mainWindow;
let splash;

function createSplash() {
  splash = new BrowserWindow({
    width: 600,
    height: 400,
    frame: false,
    transparent: false,
    resizable: false,
    alwaysOnTop: true,
    show: false
  });

  splash.loadFile('splash.html');

  splash.once('ready-to-show', () => {
    splash.show();
  });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    setTimeout(() => {
      if (splash) splash.close();
      mainWindow.show();
    }, 2000); // ✅ 1 second splash
  });
}

/* ---------- App Lifecycle ---------- */
app.whenReady().then(() => {
  createSplash();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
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

ipcMain.handle('recipe:check-availability', async (_event, recipeId) => {
  return store.checkRecipeAvailability(recipeId);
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

ipcMain.handle('dialog:confirm-delete', async () => {
  const result = await dialog.showMessageBox({
    type: 'warning',
    title: 'Confirm Delete',
    message: 'Are you sure you want to delete this item?',
    buttons: ['Cancel', 'Delete'],
    defaultId: 1,
    cancelId: 0,
    noLink: true
  });

  // result.response is the index of the clicked button
  return result.response === 1;
});

ipcMain.handle('dialog:confirm-unit-change', async () => {
  const result = await dialog.showMessageBox({
    type: 'warning',
    title: 'Change Unit Type?',
    message:
      'You are changing the type of unit (e.g., weight to count).\n\n' +
      'This may change the meaning of the ingredient quantity.\n\n' +
      'Do you want to continue?',
    buttons: ['Cancel', 'Continue'],
    defaultId: 1,
    cancelId: 0,
    noLink: true
  });

  return result.response === 1;
});

ipcMain.handle('recipe:show-availability', async (_event, recipeId) => {
  const result = store.checkRecipeAvailability(recipeId);

  let message;

  if (result.canCook) {
    message = 'All required ingredients are available.\n\nYou can cook this recipe.';
  } else {
    message =
      'Missing or insufficient ingredients:\n\n' +
      result.missing.map(item => `• ${item}`).join('\n');
  }

  await dialog.showMessageBox({
    type: result.canCook ? 'info' : 'warning',
    title: 'Recipe Availability',
    message,
    buttons: ['OK'],   // ✅ stays open until clicked
    defaultId: 0,
    noLink: true
  });

  // Nothing needed by renderer after display
  return true;
});