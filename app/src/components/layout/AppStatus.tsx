import { useEffect, useState } from 'react'

interface InstallEvent extends Event {
  prompt: () => Promise<void>
}

export function AppStatus() {
  const [offline, setOffline] = useState(!navigator.onLine)
  const [install, setInstall] = useState<InstallEvent>()
  useEffect(() => {
    function update() {
      setOffline(!navigator.onLine)
    }
    function offer(event: Event) {
      event.preventDefault()
      setInstall(event as InstallEvent)
    }
    function installed() {
      setInstall(undefined)
    }
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    window.addEventListener('beforeinstallprompt', offer)
    window.addEventListener('appinstalled', installed)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
      window.removeEventListener('beforeinstallprompt', offer)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])
  if (offline)
    return (
      <p role="status" className="bg-brand-900 p-2 text-center text-xs text-white">
        Luring · Zona, tarif dan riwayat lokal tersedia. Peta, cuaca, unggahan dan pengiriman pesan perlu
        internet.
      </p>
    )
  return install ? (
    <button
      className="min-h-11 bg-brand-900 text-sm font-bold text-white"
      onClick={() => {
        void install.prompt()
        setInstall(undefined)
      }}
    >
      Pasang PilihJek di perangkat ini
    </button>
  ) : null
}
