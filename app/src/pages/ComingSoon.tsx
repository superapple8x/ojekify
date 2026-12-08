import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'

export function ComingSoon() {
  return <EmptyState icon="🔎" title="Halaman tidak ditemukan"
    description="Alamat yang kamu cari tidak tersedia."
    action={<Link to="/" className="inline-flex min-h-11 items-center rounded-full bg-brand-700 px-5 font-semibold text-white">Kembali ke Beranda</Link>} />
}
