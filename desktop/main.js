// Blackstrap on the desktop: one window showing ../game, which is served from app:// because JavaScript modules won't load from file://.
const { app, BrowserWindow, Menu, ipcMain, net, protocol, session } = require('electron')
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url')

const ROOT = app.isPackaged ? path.join(process.resourcesPath, 'game') : path.join(__dirname, '..', 'game')
const ORIGIN = 'app://blackstrap' // saves belong to this address, so changing it loses them
const HOME = `${ORIGIN}/blackstrap/index.html`
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'"

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }])

const notFound = () => new Response('Not found', { status: 404 })
async function serve(req) {
  let file
  try { const u = new URL(req.url); if (u.host !== 'blackstrap') return notFound(); file = path.join(ROOT, decodeURIComponent(u.pathname)) } catch { return notFound() }
  if (!file.startsWith(ROOT + path.sep)) return notFound()
  try {
    const res = await net.fetch(pathToFileURL(file).href), headers = new Headers(res.headers)
    headers.set('Content-Security-Policy', CSP)
    return new Response(res.body, { status: res.status, headers })
  } catch { return notFound() }
}

let win
const prefs = () => path.join(app.getPath('userData'), 'window.json')
const readPrefs = () => { try { return JSON.parse(fs.readFileSync(prefs(), 'utf8')) } catch { return {} } }
const writePrefs = o => { try { fs.writeFileSync(prefs(), JSON.stringify(o)) } catch { /* it opens in a window next time */ } }

function open() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 800, minHeight: 560, title: 'Blackstrap', backgroundColor: '#1c0e08', fullscreen: readPrefs().full === true, fullscreenable: true,
    ...(process.platform === 'linux' && !app.isPackaged ? { icon: path.join(__dirname, 'build', 'icon.png') } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  })
  win.on('enter-full-screen', () => writePrefs({ full: true }))
  win.on('leave-full-screen', () => writePrefs({ full: false }))
  win.on('closed', () => { win = null })
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11' && !k.isAutoRepeat) { e.preventDefault(); toggleFull() } })
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN + '/')) e.preventDefault() })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.loadURL(HOME)
}
const toggleFull = () => win?.setFullScreen(!win.isFullScreen())

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
  app.whenReady().then(() => {
    protocol.handle('app', serve)
    const ok = p => p === 'pointerLock' || p === 'fullscreen'
    session.defaultSession.setPermissionRequestHandler((_, p, done) => done(ok(p)))
    session.defaultSession.setPermissionCheckHandler((_, p) => ok(p))
    session.defaultSession.setSpellCheckerEnabled(false) // otherwise it goes online for dictionaries
    ipcMain.on('quit', () => app.quit())
    ipcMain.on('full', toggleFull)
    // A Mac needs a menu bar for Cmd+Q. Elsewhere there is none, so no stray shortcut can reload or close the game.
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { label: 'View', submenu: [{ role: 'togglefullscreen' }] }]) : null)
    open()
  })
  app.on('window-all-closed', () => app.quit())
}
