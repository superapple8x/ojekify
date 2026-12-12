import { useEffect, useRef, useState } from 'react'
import { FileUp, Trash2 } from 'lucide-react'
import { Button } from '../../../components'
import { selectedPages } from '../../../api/print'
import { formatSize } from '../../../lib/format'
import type { PrintUpload } from '../types'

interface Props {
  files: PrintUpload[]
  onSelect: (files: PrintUpload[]) => void
  onPending: (pending: boolean) => void
}

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const link = URL.createObjectURL(file)
    setUrl(link)
    return () => URL.revokeObjectURL(link)
  }, [file])
  return (
    <a className="min-w-0 break-all text-sm underline" target="_blank" rel="noreferrer" href={url}>
      Pratinjau {file.name}
    </a>
  )
}

export function UploadStep({ files, onSelect, onPending }: Props) {
  const [queue, setQueue] = useState<File[]>([])
  const [progress, setProgress] = useState<number>()
  const [error, setError] = useState('')
  const request = useRef<XMLHttpRequest | null>(null)
  const busy = progress !== undefined
  useEffect(
    () => () => {
      const xhr = request.current
      if (xhr) {
        xhr.onloadend = null
        xhr.abort()
      }
    },
    [],
  )

  function replaceQueue(next: File[]) {
    setQueue(next)
    onPending(next.length > 0)
    setError('')
  }
  function select(input: FileList | null) {
    if (!input?.length || busy) return
    const next = [...queue, ...Array.from(input)]
    if (next.length + files.length > 5) return setError('Maksimal lima PDF per pesanan.')
    if (next.some((f) => !/\.pdf$/i.test(f.name) || !f.size || f.size > 10 * 1024 * 1024))
      return setError('Pilih PDF hingga 10 MB per file.')
    replaceQueue(next)
  }
  // Sequential uploads keep document order stable and preserve successful files on retry.
  function upload(remaining: File[], done: PrintUpload[]) {
    const [file, ...rest] = remaining
    const xhr = new XMLHttpRequest()
    request.current = xhr
    xhr.open('POST', '/api/print')
    xhr.setRequestHeader('Content-Type', 'application/pdf')
    xhr.responseType = 'json'
    xhr.timeout = 60000
    xhr.upload.onprogress = (e) => setProgress(Math.round((e.loaded / file.size) * 100))
    xhr.onloadend = () => {
      request.current = null
      const result = xhr.response
      if (xhr.status !== 201 || !result?.path || !result.pageCount) {
        setProgress(undefined)
        setError(
          xhr.status === 422
            ? `${file.name}: PDF rusak, terkunci atau di luar batas halaman.`
            : 'Unggahan gagal. Periksa koneksi dan coba lagi.',
        )
        return
      }
      const uploaded = [
        ...done,
        {
          name: file.name,
          range: '',
          sizeBytes: file.size,
          pageCount: result.pageCount,
          expires: result.expires,
          link: new URL(result.path, location.origin).href,
        },
      ]
      onSelect(uploaded)
      replaceQueue(rest)
      if (rest.length) upload(rest, uploaded)
      else setProgress(undefined)
    }
    setError('')
    setProgress(0)
    xhr.send(file)
  }
  return (
    <div className="space-y-4">
      {files.map((file, i) => {
        const count = selectedPages(file.range, file.pageCount)
        return (
          <div
            key={file.link}
            className="space-y-2 rounded-xl bg-neutral-100 p-3 text-sm dark:bg-neutral-800"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="break-all font-bold">
                  {i + 1}. {file.name}
                </p>
                <p>
                  {file.pageCount} halaman · {formatSize(file.sizeBytes)}
                </p>
              </div>
              <button
                disabled={busy}
                className="p-3"
                aria-label={`Hapus ${file.name}`}
                onClick={() => onSelect(files.filter((f) => f !== file))}
              >
                <Trash2 size={17} />
              </button>
            </div>
            <label className="block">
              Halaman PDF {i + 1} · kosongkan untuk semua
              <input
                className="mt-1 block min-h-11 w-full rounded-lg border border-neutral-300 px-3"
                placeholder="Contoh: 1-3, 5, 8-10"
                maxLength={150}
                disabled={busy}
                value={file.range}
                aria-invalid={count === null}
                onChange={(e) =>
                  onSelect(files.map((f) => (f === file ? { ...f, range: e.target.value } : f)))
                }
              />
            </label>
            {count === null ? (
              <p role="alert">Gunakan nomor 1–{file.pageCount} berurutan tanpa pengulangan.</p>
            ) : (
              <p>{count} halaman dipilih</p>
            )}
          </div>
        )
      })}
      {files.length + queue.length < 5 && (
        <label
          className="flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-brand-500 p-5 text-center text-sm font-bold focus-within:ring-2"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            select(e.dataTransfer.files)
          }}
        >
          <FileUp /> Pilih atau tarik hingga 5 PDF · Maks. 10 MB dan 500 halaman per file
          <input
            multiple
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              select(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
      )}
      {queue.map((file, i) => (
        <div key={i} className="flex items-center justify-between gap-2">
          <Preview file={file} />
          <button
            className="p-3"
            disabled={busy}
            aria-label={`Hapus ${file.name}`}
            onClick={() => replaceQueue(queue.filter((_, j) => i !== j))}
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      {busy && <progress className="block w-full" aria-label="Progres unggah" value={progress} max={100} />}
      {!!queue.length && (
        <Button block loading={busy} onClick={() => upload(queue, files)}>
          {busy ? `PDF ${files.length + 1} · ${progress}%` : 'Unggah dan hitung halaman'}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
