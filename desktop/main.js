const { app, BrowserWindow, shell, Menu, dialog, ipcMain, safeStorage } = require('electron');
const crypto = require('crypto');
const ADMIN_TOKEN = crypto.randomBytes(24).toString('hex');
const path = require('path');
const fs = require('fs');
const http = require('http');
const server = require('./src/server');

function dataDir() {
  const portable = process.env.PORTABLE_EXECUTABLE_DIR;
  const base = portable || path.dirname(app.getPath('exe'));
  const dir = path.join(base, 'GatewayData');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
function getJson(url, headers) {
  return new Promise((resolve, reject) => {
    http.get(url, { headers: headers || {} }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve({ status: res.statusCode, json: JSON.parse(d) }); } catch { resolve({ status: res.statusCode, json: null }); } }); }).on('error', reject);
  });
}
async function createWindow() {
  const dir = dataDir();
  ipcMain.handle('gateway:get-admin-token', () => ADMIN_TOKEN);
  let secretCrypto = null;
  try { const backend = typeof safeStorage.getSelectedStorageBackend === 'function' ? safeStorage.getSelectedStorageBackend() : ''; if (safeStorage.isEncryptionAvailable() && backend !== 'basic_text') secretCrypto = { encrypt: v => safeStorage.encryptString(v).toString('base64'), decrypt: v => safeStorage.decryptString(Buffer.from(v, 'base64')) }; } catch {}
  await server.start({ secretCrypto, dataDir: dir, port: 3427, appVersion: app.getVersion(), exePath: process.env.PORTABLE_EXECUTABLE_FILE || app.getPath('exe'), adminToken: ADMIN_TOKEN });
  setInterval(() => {
    const flag = path.join(dir, 'update-ready.json');
    if (!fs.existsSync(flag)) return;
    try {
      const u = JSON.parse(fs.readFileSync(flag, 'utf8'));
      fs.rmSync(flag, { force: true });
      const currentExe = process.env.PORTABLE_EXECUTABLE_FILE || app.getPath('exe');
      const updateDir = path.resolve(dir, 'update');
      const newExe = path.resolve(String(u.newExe || ''));
      const badChars = /[&|<>^%"\r\n]/;
      if (!fs.existsSync(newExe) || !newExe.toLowerCase().startsWith(updateDir.toLowerCase() + path.sep) || !newExe.toLowerCase().endsWith('.exe') || badChars.test(newExe) || badChars.test(currentExe)) return;
      const cmd = path.join(dir, 'apply-update.cmd');
      const targetExe = path.join(path.dirname(currentExe), 'Gateway-Portable.exe'); fs.writeFileSync(cmd, `@echo off\r\ntimeout /t 3 /nobreak >nul\r\ntaskkill /IM Gateway-Portable.exe /F /T >nul 2>&1\r\ntaskkill /IM Gateway.exe /F /T >nul 2>&1\r\nfor /L %%i in (1,1,15) do (copy /y "${newExe}" "${targetExe}" >nul 2>&1 && goto done & timeout /t 1 /nobreak >nul)\r\n:done\r\nif /I not "${currentExe}"=="${targetExe}" del "${currentExe}" >nul 2>&1\r\nstart "" "${targetExe}"\r\n`);
      require('child_process').spawn('cmd.exe', ['/c', cmd], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
      app.quit();
    } catch {}
  }, 1500);
  if (process.argv.includes('--smoke-test')) {
    const health = await getJson('http://127.0.0.1:3427/health');
    const state = await getJson('http://127.0.0.1:3427/api/state', { 'X-Admin-Token': ADMIN_TOKEN });
    fs.writeFileSync(path.join(dir, 'smoke.json'), JSON.stringify({ health: health.status, state: state.status, providers: state.json && state.json.providers && state.json.providers.length }, null, 2));
    app.quit();
    return;
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: '文件', submenu: [{ label: '退出', role: 'quit' }] },
    { label: '编辑', submenu: [{ label: '撤销', role: 'undo' }, { label: '重做', role: 'redo' }, { type: 'separator' }, { label: '剪切', role: 'cut' }, { label: '复制', role: 'copy' }, { label: '粘贴', role: 'paste' }, { label: '全选', role: 'selectAll' }] },
    { label: '查看', submenu: [{ label: '重新加载', role: 'reload' }, { label: '放大', role: 'zoomIn' }, { label: '缩小', role: 'zoomOut' }, { label: '实际大小', role: 'resetZoom' }, { type: 'separator' }, { label: '全屏', role: 'togglefullscreen' }] },
    { label: '窗口', submenu: [{ label: '最小化', role: 'minimize' }, { label: '关闭', role: 'close' }] },
    { label: '帮助', submenu: [{ label: '关于 Gateway', click: () => dialog.showMessageBox({ title: '关于 Gateway', message: 'Gateway ' + app.getVersion(), detail: '免费模型网关桌面版' }) }] }
  ]));
  const win = new BrowserWindow({ width: 1320, height: 860, minWidth: 980, minHeight: 680, title: 'Gateway', backgroundColor: '#eef3f8', webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') } });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') shell.openExternal(url); } catch {} return { action: 'deny' }; });
  win.webContents.on('will-navigate', (event, url) => { if (!url.startsWith('file://')) event.preventDefault(); });
}
app.whenReady().then(createWindow).catch(err => { console.error(err); app.quit(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
