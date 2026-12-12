import { NavLink, Outlet } from 'react-router-dom'
import { House, Compass, ReceiptText, UserRound } from 'lucide-react'
import { Navbar } from './Navbar'
import { AppStatus } from './AppStatus'
import { Footer } from './Footer'
import { ToastStack } from '../ToastStack'
import { useAppToasts } from '../../hooks/useAppToasts'

export function AppShell() {
  const { toasts, dismiss } = useAppToasts()

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-white focus:p-3 focus:text-neutral-900"
      >
        Lewati ke konten
      </a>
      <Navbar />
      <AppStatus />
      <div className="bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950">
        Uji coba · Tarif belum diverifikasi. Rating, respons dan penyedia selain Kuy Jek adalah simulasi.
      </div>
      <main
        id="konten"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:pb-16"
      >
        <Outlet />
      </main>
      <div className="hidden lg:block">
        <Footer />
      </div>
      <nav
        aria-label="Akses cepat"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden dark:border-neutral-800 dark:bg-neutral-950"
      >
        {(
          [
            ['/', House, 'Beranda'],
            ['/provider', Compass, 'Jelajah'],
            ['/pesanan', ReceiptText, 'Pesanan'],
            ['/profil', UserRound, 'Saya'],
          ] as const
        ).map(([to, Icon, label]) => (
          <NavLink
            key={to}
            to={to}
            className="flex flex-col items-center gap-1 py-3 text-xs font-semibold text-neutral-500 aria-[current=page]:text-brand-700 dark:aria-[current=page]:text-brand-300"
          >
            <Icon size={21} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </div>
  )
}
