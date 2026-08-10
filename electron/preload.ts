import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('friday', {
  startCapture: (intervalMs?: number) =>
    ipcRenderer.invoke('start-capture', intervalMs),

  stopCapture: () =>
    ipcRenderer.invoke('stop-capture'),

  onScreenshot: (cb: (data: { dataUrl: string; timestamp: number }) => void) => {
    const handler = (_: Electron.IpcRendererEvent, data: { dataUrl: string; timestamp: number }) =>
      cb(data)
    ipcRenderer.on('screenshot', handler)
    return () => ipcRenderer.removeListener('screenshot', handler)
  },
})
