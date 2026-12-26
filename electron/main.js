'use strict';

const { app, BrowserWindow, Menu, ipcMain, session, shell } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const https = require('https');
const { pathToFileURL } = require('url');

const GITHUB_REPO = 'CrazyWaffleXD/ASU-helper';
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases`;
const ALLOWED_DOWNLOAD_HOSTS = ['github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com'];
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_EXE_BYTES = 300 * 1024 * 1024;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;
let updateInProgress = false;

function resolveIcon() {
  const candidates = process.platform === 'win32'
    ? [path.join(__dirname, '..', 'assets', 'icon.ico'), path.join(__dirname, '..', 'assets', 'icon.png')]
    : [path.join(__dirname, '..', 'assets', 'icon.png'), path.join(__dirname, '..', 'assets', 'icon.ico')];
  return candidates.find(p => fs.existsSync(p));
}

function getPortableExePath() {
  const p = process.env.PORTABLE_EXECUTABLE_FILE;
  return p && fs.existsSync(p) ? p : '';
}

function isAllowedGithubHost(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED_DOWNLOAD_HOSTS.some(allowed => host === allowed || host.endsWith('.' + allowed));
  } catch {
    return false;
  }
}

function isAllowedRepoPage(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.protocol === 'https:' &&
      u.hostname.toLowerCase() === 'github.com' &&
      u.pathname.startsWith(`/${GITHUB_REPO}/`);
  } catch {
    return false;
  }
}

function parseVersion(v) {
  const cleaned = String(v || '').trim().replace(/^v/i, '').split('-')[0];
  const parts = cleaned.split('.').map(n => parseInt(n, 10));
  if (parts.some(n => !Number.isFinite(n) || n < 0)) return null;
  while (parts.length < 3) parts.push(0);
  return parts;
}

function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return 0;
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va !== vb) return va > vb ? 1 : -1;
  }
  return 0;
}

function isAllowedApiHost(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.protocol === 'https:' && u.hostname.toLowerCase() === 'api.github.com';
  } catch {
    return false;
  }
}

function fetchJson(url, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, arg) => {
      if (settled) return;
      settled = true;
      fn(arg);
    };
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': `ASU-helper-Practika/${app.getVersion()}`,
          Accept: 'application/vnd.github+json'
        },
        timeout: 12000
      },
      res => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const next = new URL(res.headers.location, url).href;
          if (!isAllowedGithubHost(next) && !isAllowedApiHost(next)) {
            done(reject, new Error('Disallowed redirect host'));
            return;
          }
          fetchJson(next, redirectsLeft - 1).then(v => done(resolve, v), e => done(reject, e));
          return;
        }
        let data = '';
        res.setEncoding('utf8');
        res.on('data', chunk => {
          data += chunk;
          if (data.length > MAX_JSON_BYTES) {
            req.destroy(new Error('Response too large'));
          }
        });
        res.on('end', () => {
          if (settled) return;
          if (res.statusCode === 404) {
            done(resolve, { __notFound: true });
            return;
          }
          if (res.statusCode < 200 || res.statusCode >= 300) {
            done(reject, new Error(`HTTP ${res.statusCode}`));
            return;
          }
          try {
            done(resolve, JSON.parse(data));
          } catch (err) {
            done(reject, err);
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', err => done(reject, err));
  });
}

function fetchLatestTagFromRedirect() {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, arg) => {
      if (settled) return;
      settled = true;
      fn(arg);
    };
    const req = https.request(
      `${RELEASES_PAGE_URL}/latest`,
      {
        method: 'HEAD',
        headers: { 'User-Agent': `ASU-helper-Practika/${app.getVersion()}` },
        timeout: 12000
      },
      res => {
        res.resume();
        const status = res.statusCode || 0;
        const loc = res.headers.location || '';
        if ([301, 302, 303, 307, 308].includes(status) && loc) {
          const full = new URL(loc, RELEASES_PAGE_URL).href;
          const m = full.match(/\/releases\/tag\/([^/?#]+)/i);
          if (m && m[1]) {
            done(resolve, { tag: decodeURIComponent(m[1]), releaseUrl: isAllowedRepoPage(full) ? full : `${RELEASES_PAGE_URL}/latest` });
            return;
          }
          if (/\/releases\/?$/i.test(full)) {
            done(resolve, { __notFound: true });
            return;
          }
        }
        if (status === 404) {
          done(resolve, { __notFound: true });
          return;
        }
        done(reject, new Error(`HTTP ${status}`));
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', err => done(reject, err));
    req.end();
  });
}

function fetchText(url) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, arg) => {
      if (settled) return;
      settled = true;
      fn(arg);
    };
    if (!isAllowedRepoPage(url)) {
      done(reject, new Error('Disallowed host'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: { 'User-Agent': `ASU-helper-Practika/${app.getVersion()}`, Accept: 'text/html' },
        timeout: 12000
      },
      res => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', chunk => {
          data += chunk;
          if (data.length > MAX_JSON_BYTES) req.destroy(new Error('Response too large'));
        });
        res.on('end', () => {
          if (settled) return;
          if (res.statusCode < 200 || res.statusCode >= 300) {
            done(reject, new Error(`HTTP ${res.statusCode}`));
            return;
          }
          done(resolve, data);
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', err => done(reject, err));
  });
}

function parseExpandedAssetsHtml(html, tag) {
  const escapedTag = String(tag).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`/${GITHUB_REPO}/releases/download/${escapedTag}/([^"'\\s<>]+\\.exe)`, 'gi');
  const seen = new Set();
  const assets = [];
  let m;
  while ((m = re.exec(String(html || ''))) !== null) {
    const rawName = m[1];
    if (seen.has(rawName)) continue;
    seen.add(rawName);
    let name = rawName;
    try { name = decodeURIComponent(rawName); } catch {}
    assets.push({
      name,
      size: 0,
      browser_download_url: `https://github.com/${GITHUB_REPO}/releases/download/${encodeURIComponent(tag)}/${rawName}`
    });
  }
  return assets;
}

async function checkUpdateViaWeb(currentVersion, isPortable) {
  const info = await fetchLatestTagFromRedirect();
  if (!info || info.__notFound) {
    return {
      status: 'no-releases',
      currentVersion,
      isPortable,
      releaseUrl: RELEASES_PAGE_URL
    };
  }
  const latestTag = String(info.tag || '').trim();
  const latestVersion = latestTag.replace(/^v/i, '');
  const releaseUrl = info.releaseUrl || `${RELEASES_PAGE_URL}/tag/${encodeURIComponent(latestTag)}`;
  const hasUpdate = Boolean(latestVersion && compareVersions(latestVersion, currentVersion) > 0);
  let assets = [];
  try {
    const html = await fetchText(`${RELEASES_PAGE_URL}/expanded_assets/${encodeURIComponent(latestTag)}`);
    assets = parseExpandedAssetsHtml(html, latestTag);
  } catch {
    if (latestVersion) {
      const expected = isPortable ? `Practika-Portable-${latestVersion}.exe` : `Practika-Setup-${latestVersion}.exe`;
      assets = [{
        name: expected,
        size: 0,
        browser_download_url: `https://github.com/${GITHUB_REPO}/releases/download/${encodeURIComponent(latestTag)}/${expected}`
      }];
    }
  }
  const asset = pickExeAsset(assets, isPortable);
  return {
    status: hasUpdate ? 'update-available' : 'up-to-date',
    currentVersion,
    latestVersion: latestVersion || currentVersion,
    releaseName: `Документы практики ${latestTag}`,
    notes: '',
    releaseUrl,
    isPortable,
    asset: asset
      ? {
          name: asset.name,
          size: Number(asset.size) || 0,
          url: asset.browser_download_url
        }
      : null
  };
}

function formatUpdateError(err) {
  const msg = String((err && err.message) || err);
  if (/HTTP 403|HTTP 429/i.test(msg)) {
    return 'GitHub временно ограничил число запросов. Попробуйте позже или откройте релиз вручную.';
  }
  if (/timeout/i.test(msg)) {
    return 'Превышено время ожидания ответа от GitHub.';
  }
  return msg;
}

function pickExeAsset(assets, isPortable) {
  if (!Array.isArray(assets)) return null;
  const exes = assets.filter(a =>
    a &&
    typeof a.name === 'string' &&
    a.name.toLowerCase().endsWith('.exe') &&
    typeof a.browser_download_url === 'string' &&
    isAllowedGithubHost(a.browser_download_url)
  );
  if (!exes.length) return null;
  if (isPortable) {
    return exes.find(a => /portable/i.test(a.name)) || exes[0];
  }
  return exes.find(a => /setup/i.test(a.name)) || exes[0];
}

function downloadFileWithProgress(url, destPath, onProgress, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    if (!isAllowedGithubHost(url)) {
      reject(new Error('Недопустимый источник загрузки'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': `ASU-helper-Practika/${app.getVersion()}`,
          Accept: 'application/octet-stream'
        },
        timeout: 30000
      },
      res => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const next = new URL(res.headers.location, url).href;
          downloadFileWithProgress(next, destPath, onProgress, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const total = Number(res.headers['content-length']) || 0;
        let received = 0;
        const partPath = destPath + '.part';
        const file = fs.createWriteStream(partPath);
        let lastSent = 0;

        res.on('data', chunk => {
          received += chunk.length;
          if (received > MAX_EXE_BYTES) {
            req.destroy(new Error('Размер файла превышает допустимый лимит'));
            return;
          }
          const now = Date.now();
          if (now - lastSent > 120 || (total && received >= total)) {
            lastSent = now;
            onProgress({
              received,
              total,
              percent: total > 0 ? Math.min(100, Math.round((received / total) * 100)) : -1
            });
          }
        });

        res.pipe(file);

        file.on('finish', () => {
          file.close(err => {
            if (err || received < 1024) {
              try { fs.unlinkSync(partPath); } catch {}
              reject(err || new Error('Скачанный файл пуст'));
              return;
            }
            try {
              if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
              fs.renameSync(partPath, destPath);
              resolve(destPath);
            } catch (renameErr) {
              try { fs.unlinkSync(partPath); } catch {}
              reject(renameErr);
            }
          });
        });

        file.on('error', err => {
          res.destroy();
          try { fs.unlinkSync(partPath); } catch {}
          reject(err);
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('Таймаут загрузки')));
    req.on('error', reject);
  });
}

function escapeCmdArg(p) {
  return String(p).replace(/"/g, '""');
}

function launchPortableReplacer(newExePath, targetExePath) {
  const scriptPath = path.join(app.getPath('temp'), `practika-update-${Date.now()}.cmd`);
  const script = [
    '@echo off',
    'chcp 65001 >nul',
    'setlocal',
    `set "SRC=${escapeCmdArg(newExePath)}"`,
    `set "DST=${escapeCmdArg(targetExePath)}"`,
    'set /a TRIES=0',
    ':waitloop',
    'set /a TRIES+=1',
    'timeout /t 1 /nobreak >nul',
    'copy /y "%SRC%" "%DST%" >nul 2>nul',
    'if errorlevel 1 (',
    '  if %TRIES% LSS 30 goto waitloop',
    '  start "" "%SRC%"',
    '  goto done',
    ')',
    'del /f /q "%SRC%" >nul 2>nul',
    'start "" "%DST%"',
    ':done',
    '(goto) 2>nul & del "%~f0"',
    ''
  ].join('\r\n');
  fs.writeFileSync(scriptPath, script, 'utf8');
  const child = spawn('cmd.exe', ['/c', scriptPath], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  });
  child.unref();
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    {
      label: 'Файл',
      submenu: [
        {
          label: 'Печать текущего документа',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('practika:trigger-print', false);
            }
          }
        },
        {
          label: 'Печать всего комплекта',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('practika:trigger-print', true);
            }
          }
        },
        { type: 'separator' },
        isMac ? { role: 'close', label: 'Закрыть окно' } : { role: 'quit', label: 'Выход' }
      ]
    },
    {
      label: 'Правка',
      submenu: [
        { role: 'undo', label: 'Отменить' },
        { role: 'redo', label: 'Повторить' },
        { type: 'separator' },
        { role: 'cut', label: 'Вырезать' },
        { role: 'copy', label: 'Копировать' },
        { role: 'paste', label: 'Вставить' },
        { role: 'selectAll', label: 'Выделить всё' }
      ]
    },
    {
      label: 'Вид',
      submenu: [
        { role: 'reload', label: 'Перезагрузить' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Обычный масштаб' },
        { role: 'zoomIn', label: 'Увеличить' },
        { role: 'zoomOut', label: 'Уменьшить' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Полноэкранный режим' }
      ]
    },
    {
      label: 'Справка',
      submenu: [
        {
          label: 'Проверить обновления…',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('practika:trigger-update-check');
            }
          }
        },
        {
          label: 'Открыть страницу релизов на GitHub',
          click: () => shell.openExternal(RELEASES_PAGE_URL).catch(() => {})
        }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const icon = resolveIcon();
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 960,
    minHeight: 680,
    title: 'Документы практики',
    backgroundColor: '#e9edf1',
    show: false,
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  const indexHref = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const normalized = url.split('?')[0].split('#')[0];
    if (normalized !== indexHref) {
      event.preventDefault();
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('practika:get-info', () => ({
  version: app.getVersion(),
  isPortable: Boolean(getPortableExePath()),
  platform: process.platform,
  releasesUrl: RELEASES_PAGE_URL
}));

ipcMain.handle('practika:check-update', async () => {
  const currentVersion = app.getVersion();
  const isPortable = Boolean(getPortableExePath());
  try {
    const data = await fetchJson(RELEASES_API_URL);
    if (!data || data.__notFound) {
      return {
        status: 'no-releases',
        currentVersion,
        isPortable,
        releaseUrl: RELEASES_PAGE_URL
      };
    }
    const latestTag = String(data.tag_name || '').trim();
    const latestVersion = latestTag.replace(/^v/i, '');
    const releaseUrl = isAllowedRepoPage(data.html_url || '') ? data.html_url : RELEASES_PAGE_URL;
    const hasUpdate = Boolean(latestVersion && compareVersions(latestVersion, currentVersion) > 0);
    const asset = pickExeAsset(data.assets, isPortable);
    return {
      status: hasUpdate ? 'update-available' : 'up-to-date',
      currentVersion,
      latestVersion: latestVersion || currentVersion,
      releaseName: String(data.name || latestTag || ''),
      notes: String(data.body || '').slice(0, 2000),
      releaseUrl,
      isPortable,
      asset: asset
        ? {
            name: asset.name,
            size: Number(asset.size) || 0,
            url: asset.browser_download_url
          }
        : null
    };
  } catch (apiErr) {
    try {
      return await checkUpdateViaWeb(currentVersion, isPortable);
    } catch (webErr) {
      return {
        status: 'error',
        currentVersion,
        isPortable,
        releaseUrl: RELEASES_PAGE_URL,
        error: formatUpdateError(webErr || apiErr)
      };
    }
  }
});

ipcMain.handle('practika:download-update', async (event, assetUrl) => {
  if (updateInProgress) {
    return { success: false, error: 'Загрузка уже выполняется.' };
  }
  if (!assetUrl || !isAllowedGithubHost(assetUrl)) {
    return { success: false, error: 'Недопустимая ссылка для загрузки обновления.' };
  }
  updateInProgress = true;
  let quittingForUpdate = false;
  const sender = event.sender;
  try {
    const portableExe = getPortableExePath();
    const urlObj = new URL(assetUrl);
    const rawName = path.basename(urlObj.pathname).replace(/[^a-zA-Z0-9._-]/g, '_') || 'Practika-Update.exe';
    const fileName = rawName.toLowerCase().endsWith('.exe') ? rawName : `${rawName}.exe`;
    const destPath = path.join(app.getPath('temp'), fileName);

    await downloadFileWithProgress(assetUrl, destPath, progress => {
      if (sender && !sender.isDestroyed()) {
        sender.send('practika:update-progress', progress);
      }
    });

    if (process.platform === 'win32' && portableExe) {
      quittingForUpdate = true;
      launchPortableReplacer(destPath, portableExe);
      setTimeout(() => app.quit(), 400);
      return { success: true, mode: 'portable', path: destPath };
    }

    const openErr = await shell.openPath(destPath);
    if (openErr) {
      return { success: false, error: `Не удалось запустить файл обновления: ${openErr}` };
    }
    quittingForUpdate = true;
    setTimeout(() => app.quit(), 600);
    return { success: true, mode: 'installer', path: destPath };
  } catch (err) {
    return { success: false, error: String((err && err.message) || err) };
  } finally {
    if (!quittingForUpdate) updateInProgress = false;
  }
});

ipcMain.handle('practika:open-release', (_event, url) => {
  const target = url && isAllowedRepoPage(url) ? url : RELEASES_PAGE_URL;
  return shell.openExternal(target).then(() => true, () => false);
});

ipcMain.handle('practika:print', event => {
  const sender = event.sender;
  if (!sender || sender.isDestroyed()) {
    return { success: false, reason: 'destroyed' };
  }
  return new Promise(resolve => {
    try {
      sender.print(
        {
          silent: false,
          printBackground: true,
          pageSize: 'A4',
          margins: { marginType: 'none' }
        },
        (success, failureReason) => {
          resolve({ success: !!success, reason: failureReason || '' });
        }
      );
    } catch (err) {
      resolve({ success: false, reason: String((err && err.message) || err) });
    }
  });
});

app.on('second-instance', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('ru.practika.docs');
  }
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
