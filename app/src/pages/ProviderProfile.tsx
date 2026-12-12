import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  Clock,
  Compass,
  MessageCircle,
  MessagesSquare,
  PenLine,
  SearchX,
  ShieldCheck,
  Tags,
  Zap,
} from 'lucide-react'
import { api, type IndividualReview, type Provider, type ProviderReview } from '../api'
import { useCountUp } from '../hooks/useCountUp'
import { ReviewForm } from '../flows/review/ReviewForm'
import { applyReviewFilters } from '../flows/review/applyReviewFilters'
import { ReviewFilters, type ReviewFilterState } from '../flows/review/ReviewFilters'
import { ReviewCard } from '../flows/review/ReviewCard'
import { ReportIssueCard } from '../flows/review/ReportIssueCard'
import { GhostWarningBanner } from '../flows/review/GhostWarningBanner'
import { buildWaLink } from '../lib/wa'
import { SERVICES } from '../api'
import { FavoriteButton } from '../components/FavoriteButton'
import { ProviderCalculator } from '../components/provider/ProviderCalculator'
import { kuyTariffs } from '../api/kuyTariffs'
import { formatIDR } from '../lib/format'
import {
  Button,
  Card,
  EmptyState,
  Modal,
  PillarBars,
  ProviderAvatar,
  RatingBreakdown,
  ScoreRing,
  Skeleton,
  SkeletonLines,
  Tag,
} from '../components'

const SLIDE_UP = 'animate-slide-up motion-reduce:animate-none'

const DEFAULT_FILTERS: ReviewFilterState = {
  serviceType: 'all',
  context: [],
  hasPhotos: false,
  sort: 'newest',
}

interface TagSummary {
  id: string
  label: string
  count: number
}

type VibeTagSize = 'sm' | 'md' | 'lg'

const VIBE_TAG_ICON_SIZES: Record<VibeTagSize, string> = {
  sm: 'size-3',
  md: 'size-3',
  lg: 'size-3.5',
}

function tagSizeForCount(count: number): VibeTagSize {
  if (count >= 100) return 'lg'
  if (count >= 10) return 'md'
  return 'sm'
}

const STAT_TONES = {
  neutral: {
    tile: 'bg-neutral-100 dark:bg-neutral-800',
    icon: 'bg-white text-brand-600 shadow-sm dark:bg-neutral-900 dark:text-brand-400',
  },
  success: {
    tile: 'bg-emerald-50 dark:bg-emerald-500/10',
    icon: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  warning: {
    tile: 'bg-amber-50 dark:bg-amber-500/10',
    icon: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
} as const

type StatTone = keyof typeof STAT_TONES

interface StatTileProps {
  icon: ReactNode
  label: string
  value: string
  tone?: StatTone
  valueClass?: string
}

function StatTile({ icon, label, value, tone = 'neutral', valueClass }: StatTileProps) {
  const t = STAT_TONES[tone]
  return (
    <div className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${t.tile}`}>
      <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-lg ${t.icon}`}>
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
          {label}
        </span>
        <span className={`text-sm font-extrabold tabular-nums ${valueClass ?? ''}`}>{value}</span>
      </span>
    </div>
  )
}

function VibeTagPill({ tag, kind }: { tag: TagSummary; kind: 'positive' | 'warning' }) {
  const size = tagSizeForCount(tag.count)
  const positive = kind === 'positive'
  const Icon = positive ? Check : AlertTriangle
  return (
    <Tag
      variant={positive ? 'success' : 'danger'}
      size={size}
      icon={<Icon className={VIBE_TAG_ICON_SIZES[size]} aria-hidden />}
    >
      {tag.label} · {tag.count}
    </Tag>
  )
}

export default function ProviderProfile() {
  const { id } = useParams<{ id: string }>()
  const [tab, setTab] = useState('Ringkasan')
  const [provider, setProvider] = useState<Provider | null>(null)
  const [review, setReview] = useState<ProviderReview | null>(null)
  const [individualReviews, setIndividualReviews] = useState<IndividualReview[]>([])
  const [filters, setFilters] = useState<ReviewFilterState>(DEFAULT_FILTERS)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    let alive = true
    setTab('Ringkasan')
    setLoading(true)
    setProvider(null)
    setReview(null)
    setIndividualReviews([])
    setFilters(DEFAULT_FILTERS)
    Promise.all([api.getProvider(id), api.getReview(id), api.getIndividualReviews(id)]).then(
      ([found, foundReview, foundIndividual]) => {
        if (!alive) return
        setProvider(found ?? null)
        setReview(foundReview ?? null)
        setIndividualReviews(foundIndividual)
        setLoading(false)
      },
    )
    return () => {
      alive = false
    }
  }, [id])

  const filteredReviews = useMemo(
    () => applyReviewFilters(individualReviews, filters),
    [individualReviews, filters],
  )

  const score = review?.score ?? provider?.rating ?? 0
  const animatedScore = useCountUp(score)

  if (loading) {
    return (
      <div
        className="animate-fade-in mx-auto max-w-5xl space-y-5"
        role="status"
        aria-label="Memuat profil provider"
      >
        <Skeleton className="h-3.5 w-44" />
        <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          <aside className="space-y-5">
            <Card padding="none" className="overflow-hidden">
              <Skeleton className="h-24 rounded-none" />
              <div className="-mt-10 flex flex-col items-center gap-3 px-6 pb-6 sm:px-7">
                <Skeleton variant="circle" className="size-20" />
                <Skeleton className="mt-1.5 h-4 w-36" />
                <Skeleton className="h-3 w-48" />
              </div>
            </Card>
            <Card padding="lg">
              <div className="flex flex-col items-center gap-3">
                <Skeleton variant="circle" className="size-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </Card>
            <div className="space-y-2" aria-hidden>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          </aside>
          <div className="min-w-0 space-y-5">
            <Card padding="lg">
              <SkeletonLines lines={6} />
            </Card>
            <Card padding="lg">
              <SkeletonLines lines={4} />
            </Card>
            <Card padding="lg">
              <SkeletonLines lines={8} />
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (!provider) {
    return (
      <div className="animate-fade-in">
        <EmptyState
          icon={<SearchX className="size-7" />}
          title="Provider tidak ditemukan"
          description="Profil provider yang kamu cari tidak ada (atau sudah dihapus). Coba bandingkan harga dulu untuk pilih provider lain."
          action={
            <Link to="/bandingkan">
              <Button variant="outline" size="sm">
                Kembali ke bandingkan
              </Button>
            </Link>
          }
        />
      </div>
    )
  }

  const totalRatings = review?.totalRatings ?? provider.reviews

  const waLink = buildWaLink(
    provider.phone,
    `Halo ${provider.name}, apakah tersedia untuk pesanan di Indralaya?`,
  )
  const isKuy = provider.id === 'kuy-jek'
  const services = SERVICES.filter((s) => provider.fares[s.id]?.length)
  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-6">
      <Link to="/bandingkan" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold">
        <ChevronLeft size={18} />
        Kembali ke hasil banding
      </Link>
      <div className="flex items-center gap-4 rounded-card bg-brand-900 p-5 text-white">
        <ProviderAvatar name={provider.name} emoji={provider.emoji} seed={provider.id} size="lg" />
        <div className="min-w-0 grow">
          <h1 className="text-xl font-extrabold">{provider.name}</h1>
          <p className="mt-1 text-sm text-brand-100">
            {isKuy ? 'Tarif dari poster · Belum diverifikasi ulang' : 'Penyedia simulasi'}
          </p>
        </div>
        <FavoriteButton provider={provider} />
      </div>
      <nav
        className="sticky top-16 z-20 grid grid-cols-4 rounded-xl bg-white p-1 shadow-card dark:bg-neutral-900"
        aria-label="Bagian profil"
      >
        {['Ringkasan', 'Tarif', 'Ulasan', 'Informasi'].map((label) => (
          <button
            key={label}
            aria-pressed={label === tab}
            className="min-h-11 rounded-lg text-xs font-bold aria-pressed:bg-brand-700 aria-pressed:text-white sm:text-sm"
            onClick={() => {
              setTab(label)
              window.scrollTo({ top: 0, behavior: 'instant' })
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === 'Ringkasan' && (
        <>
          <GhostWarningBanner provider={provider} review={review} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Card padding="sm">
              <div className="flex h-full items-center justify-center gap-4 sm:flex-col">
                <ScoreRing value={score} size={94} strokeWidth={8}>
                  <span className="text-3xl font-extrabold tracking-tight tabular-nums">
                    {animatedScore.toFixed(1)}
                  </span>
                </ScoreRing>
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {(totalRatings ?? 0).toLocaleString('id-ID')} penilaian simulasi
                </p>
              </div>
            </Card>

            <div className="grid gap-2">
              <StatTile
                icon={<Zap className="size-4" />}
                label="Respon"
                value={`±${provider.responseTimeMinutes} mnt`}
              />
              <StatTile
                icon={<Clock className="size-4" />}
                label="Jam operasional"
                value={provider.openHours}
              />
              {provider.noHiddenFees ? (
                <StatTile
                  icon={<ShieldCheck className="size-4" />}
                  label="Biaya"
                  tone="success"
                  value="Tanpa tersembunyi"
                  valueClass="text-emerald-700 dark:text-emerald-300"
                />
              ) : (
                <StatTile
                  icon={<AlertTriangle className="size-4" />}
                  label="Biaya"
                  tone="warning"
                  value="Bisa ada tambahan"
                  valueClass="text-amber-700 dark:text-amber-300"
                />
              )}
            </div>
          </div>
          {review && (
            <Card padding="lg" className={SLIDE_UP}>
              <h2 className="flex items-center gap-2 text-sm font-extrabold">
                <Compass className="size-4" aria-hidden /> Rating per pilar
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Tiga ukuran yang paling menentukan di kehidupan kampus — nilai dari ulasan mahasiswa.
              </p>
              <PillarBars pillars={review.pillars} className="mt-4" />
            </Card>
          )}
        </>
      )}
      {tab === 'Tarif' && (
        <>
          <ProviderCalculator provider={provider} />
          {provider.id === 'kuy-jek' && (
            <Card padding="sm">
              <details open>
                <summary className="text-sm font-bold">Daftar tarif Kuy Jek</summary>
                <p className="my-3 text-xs leading-relaxed">
                  Poster @kuyjek_unsri_indralaya · Ojek, makanan, barang dan antar cetak. Dari asrama,
                  apartemen, Student Center atau Danau Unsri ke luar kampus, tambah Rp1.000. Konfirmasi tarif
                  terbaru sebelum memesan.
                </p>
                <dl className="divide-y divide-neutral-200 text-xs dark:divide-neutral-700">
                  {kuyTariffs.map((rate) => (
                    <div key={rate.places} className="flex gap-2 py-2">
                      <dt className="grow leading-relaxed">{rate.places}</dt>
                      <dd className="shrink-0 font-bold">{formatIDR(rate.price)}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs">
                  Non-tunai +Rp1.000 · Malam 22.00–06.00 WIB +Rp2.000 · Hujan selain ojek +Rp1.000–2.000.
                </p>
              </details>
            </Card>
          )}

          <Card className="space-y-2 text-sm">
            <h2 className="font-extrabold">Biaya tambahan</h2>
            <p>Non-tunai · {formatIDR(provider.cas.cashless)}</p>
            <p>Hujan · {isKuy ? 'Rp1.000–2.000, kecuali ojek' : formatIDR(provider.cas.rain)}</p>
            <p>
              Malam ({provider.cas.night.from}.00–06.00 WIB) · {formatIDR(provider.cas.night.fee)}
            </p>
            <p>Per toko tambahan · {formatIDR(provider.cas.perStore)}</p>
            {provider.cas.itemFee && (
              <p>
                Mulai {provider.cas.itemFee.startAt} item · {formatIDR(provider.cas.itemFee.fee)} per{' '}
                {provider.cas.itemFee.step} item tambahan
              </p>
            )}
            {isKuy && (
              <p>
                Konfirmasi biaya untuk tepat 8 item dan top-up Rp100.000 karena rentang pada poster tumpang
                tindih.
              </p>
            )}
          </Card>
        </>
      )}
      {tab === 'Ulasan' && (
        <>
          <Card padding="lg" className={SLIDE_UP} style={{ animationDelay: '180ms' }}>
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <PenLine className="size-4" aria-hidden /> Tulis ulasan kamu
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Nilai tiga pilar utama dan bagikan vibe tag pengalamanmu dengan {provider.name}.
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => setReviewOpen(true)}>
              <PenLine className="size-3.5" aria-hidden /> Tulis ulasan
            </Button>
          </Card>

          <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title="Tulis ulasan" size="lg">
            <ReviewForm
              provider={provider}
              onSubmitted={() => {
                setReviewOpen(false)
                void api.getIndividualReviews(provider.id).then(setIndividualReviews)
              }}
            />
          </Modal>

          <Card padding="lg" className={SLIDE_UP} style={{ animationDelay: '240ms' }}>
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <MessagesSquare className="size-4" aria-hidden /> Ulasan Mahasiswa
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {individualReviews.length} ulasan contoh ditampilkan dari {totalRatings.toLocaleString('id-ID')}{' '}
              penilaian simulasi.
            </p>

            {individualReviews.length > 0 && (
              <div className="mt-4">
                <RatingBreakdown reviews={individualReviews} />
              </div>
            )}

            <div className="mt-4">
              <ReviewFilters filters={filters} onFiltersChange={setFilters} />
            </div>

            <div className="mt-4 space-y-3">
              {filteredReviews.length > 0 ? (
                filteredReviews.map((r) => <ReviewCard key={r.id} review={r} providerTags={provider.tags} />)
              ) : (
                <EmptyState
                  icon={<SearchX className="size-7" />}
                  title="Tidak ada ulasan"
                  description="Tidak ada ulasan yang cocok dengan filter yang dipilih."
                />
              )}
            </div>
          </Card>
          <Card padding="lg" className={SLIDE_UP} style={{ animationDelay: '120ms' }}>
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <Tags className="size-4" aria-hidden /> Vibe tags
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Label singkat dari sesama mahasiswa soal pengalaman pakai {provider.name}.
            </p>

            <div className="mt-4 space-y-4">
              <section aria-label="Tag positif">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <span aria-hidden className="size-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />{' '}
                  Positive Tags
                </h3>
                {review && review.positiveTags.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {review.positiveTags.map((t) => (
                      <VibeTagPill key={t.id} tag={t} kind="positive" />
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs italic text-neutral-400 dark:text-neutral-500">
                    Belum ada tag positif untuk provider ini.
                  </p>
                )}
              </section>

              <section aria-label="Tag peringatan">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400">
                  <span aria-hidden className="size-2 rounded-full bg-red-500 dark:bg-red-400" /> Warning Tags
                  (Red Flags)
                </h3>
                {review && review.warningTags.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {review.warningTags.map((t) => (
                      <VibeTagPill key={t.id} tag={t} kind="warning" />
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs italic text-neutral-400 dark:text-neutral-500">
                    Bersih — belum ada laporan peringatan untuk {provider.name}.
                  </p>
                )}
              </section>
            </div>
          </Card>
        </>
      )}
      {tab === 'Informasi' && (
        <>
          <Card className="space-y-3 text-sm">
            <h2 className="text-lg font-bold">Layanan dan kontak</h2>
            <p>{services.map((s) => s.label).join(' · ')}</p>
            <p>Area: UNSRI Indralaya dan sekitarnya. Konfirmasi jangkauan dan ketersediaan dengan admin.</p>
            <p>Jam operasional: {provider.openHours}</p>
            <p>Pembayaran: tunai atau transfer. Periksa biaya tambahan pada tab Tarif.</p>
            <p>{provider.phone ? `WhatsApp: +${provider.phone}` : 'Nomor WhatsApp belum tersedia.'}</p>
            {isKuy && <p>Sumber: @kuyjek_unsri_indralaya · Tanggal verifikasi belum tersedia.</p>}
          </Card>
          <div className={SLIDE_UP} style={{ animationDelay: '300ms' }}>
            <ReportIssueCard provider={provider} review={review} />
          </div>
        </>
      )}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 rounded-card bg-white p-2 shadow-pop lg:bottom-4 dark:bg-neutral-900">
        <Button block onClick={() => window.open(waLink, '_blank', 'noopener,noreferrer')}>
          <MessageCircle size={18} />
          {provider.phone ? 'Tanya ketersediaan' : 'Pilih kontak WhatsApp'}
        </Button>
      </div>
    </div>
  )
}
