import { app, BrowserWindow, ipcMain, desktopCapturer } from 'electron'
import path from 'path'

const isDev = process.env.NODE_ENV === 'development'
let mainWindow: BrowserWindow | null = null
let captureInterval: ReturnType<typeof setInterval> | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 700,
    minWidth: 360,
    minHeight: 500,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => { mainWindow = null })
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

ipcMain.handle('start-capture', async (_, intervalMs: number = 20000) => {
  if (captureInterval) return { ok: false, error: 'Already capturing' }

  captureInterval = setInterval(async () => {
    if (!mainWindow) return
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 1280, height: 720 },
      })
      if (sources.length > 0) {
        mainWindow.webContents.send('screenshot', {
          dataUrl: sources[0].thumbnail.toDataURL(),
          timestamp: Date.now(),
        })
      }
    } catch (e) {
      console.error('Capture error:', e)
    }
  }, intervalMs)

  return { ok: true }
})

ipcMain.handle('stop-capture', async () => {
  if (captureInterval) {
    clearInterval(captureInterval)
    captureInterval = null
  }
  return { ok: true }
})
