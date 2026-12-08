import { Outlet } from 'react-router-dom'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { ToastStack } from '../ToastStack'
import { useAppToasts } from '../../hooks/useAppToasts'

export function AppShell() {
  const { toasts, dismiss } = useAppToasts()

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-white focus:p-3 focus:text-neutral-900">Lewati ke konten</a>
      <Navbar />
      <div className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-950">Mode demo — harga, penyedia, ulasan, dan status adalah simulasi.</div>
      <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-16 sm:px-6">
        <Outlet />
      </main>
      <Footer />
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </div>
  )
}