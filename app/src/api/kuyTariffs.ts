// Transcribed from concept_and_design/price reference and location/locations_and_price.jpg.
// Zone IDs only where the app has an unambiguous matching landmark.
export const kuyTariffs: { places: string; price: number; zone?: string }[] = [
  { places: 'Antarfakultas, atau asrama/apartemen/Student Center/Danau Unsri ke fakultas', price: 6000 },
  {
    places:
      'Lr. Cendrawasih, Griya Sejahtera, Gg. Lampung, Jl. Nusantara, Gg. Buntu, Jl. Jatimas, Terminal Timbangan',
    zone: 'griya-sejahtera',
    price: 6000,
  },
  {
    places:
      'Samsat, Kemenag, Mutiara Indah 2, Tamyiz, Lr. Sepakat, batas dealer Yamaha, RS Arrayan, BNN, Pemondokan Citra, Pasar Pagi',
    zone: 'pasar-pagi',
    price: 7000,
  },
  { places: 'Jl. Lingkar Citra, Jl. Pipa, Perum Segonang Jaya', price: 8000 },
  { places: 'Sarjana, Serai, GCU, Persada, Pagi Sore', price: 10000 },
  { places: 'Muhajirin, Bhakti Guna, SMP 1 Indralaya, Golden Premier', price: 12000 },
  { places: 'Mutiara Indah 1, BIP, TPI, Mr DIY, WAW Studio, Mandala', price: 15000 },
  { places: 'Stasiun Payakabung, Palem Raya, Pasar Indralaya', price: 20000 },
  { places: 'Perkantoran Senai', price: 22000 },
  { places: 'Masjid Bayumi, Sakatiga', price: 25000 },
]
