const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

// Veri dosyası yolu
const dataFilePath = path.join(app.getPath('userData'), 'contacts.json');

// Veri dosyasını yükle
function loadContacts() {
  try {
    if (fs.existsSync(dataFilePath)) {
      const data = fs.readFileSync(dataFilePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Veri yükleme hatası:', error);
  }
  return [];
}

// Veri dosyasına kaydet
function saveContacts(contacts) {
  try {
    fs.writeFileSync(dataFilePath, JSON.stringify(contacts, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Veri kaydetme hatası:', error);
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    icon: path.join(__dirname, 'icon.png')
  });

  mainWindow.loadFile('index.html');

  // Geliştirme için DevTools'u aç (isteğe bağlı)
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('load-contacts', () => {
  return loadContacts();
});

ipcMain.handle('save-contacts', (event, contacts) => {
  return saveContacts(contacts);
});

ipcMain.handle('get-data-path', () => {
  return dataFilePath;
});

ipcMain.handle('open-data-folder', () => {
  const { shell } = require('electron');
  shell.showItemInFolder(dataFilePath);
});

ipcMain.handle('import-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Tüm Rehber Formatları', extensions: ['csv', 'vcf', 'vcard', 'json'] },
      { name: 'CSV Dosyaları', extensions: ['csv'] },
      { name: 'VCF/vCard Dosyaları', extensions: ['vcf', 'vcard'] },
      { name: 'JSON Dosyaları', extensions: ['json'] },
      { name: 'Tüm Dosyalar', extensions: ['*'] }
    ]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    try {
      const filePath = result.filePaths[0];
      const fileContent = fs.readFileSync(filePath, 'utf8');
      return { success: true, content: fileContent, path: filePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
  return { success: false, canceled: true };
});

ipcMain.handle('export-file', async (event, options) => {
  const { dialog } = require('electron');
  const fs = require('fs');
  
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: options.defaultPath,
    filters: options.filters || [
      { name: 'Tüm Dosyalar', extensions: ['*'] }
    ]
  });
  
  if (!result.canceled && result.filePath) {
    try {
      fs.writeFileSync(result.filePath, options.content, 'utf8');
      return { success: true, path: result.filePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
  return { success: false, canceled: true };
});
