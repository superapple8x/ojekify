import { useEffect, useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import { Button } from '../../../components'
import { formatSize } from '../../../lib/format'
import type { PrintUpload } from '../types'

interface Props {
  file: PrintUpload | null
  onSelect: (upload: PrintUpload) => void
  onRemove: () => void
}

export function UploadStep({ file, onSelect, onRemove }: Props) {
  const [candidate, setCandidate] = useState<File>()
  const [preview, setPreview] = useState('')
  const [progress, setProgress] = useState<number>()
  const [error, setError] = useState('')
  const request = useRef<XMLHttpRequest | null>(null)
  const busy = progress !== undefined
  useEffect(() => {
    if (!candidate) return
    const url = URL.createObjectURL(candidate)
    setPreview(url)
    return () => {
      URL.revokeObjectURL(url)
      request.current?.abort()
    }
  }, [candidate])

  function select(next?: File) {
    if (!next || busy) return
    const invalid = !/\.pdf$/i.test(next.name) || !next.size || next.size > 10 * 1024 * 1024
    setCandidate(invalid ? undefined : next)
    setError(invalid ? 'Pilih PDF hingga 10 MB.' : '')
  }

  function upload() {
    if (!candidate || busy) return
    const xhr = new XMLHttpRequest()
    request.current = xhr
    xhr.open('POST', '/api/print')
    xhr.setRequestHeader('Content-Type', 'application/pdf')
    xhr.responseType = 'json'
    xhr.timeout = 60000
    xhr.upload.onprogress = (e) => setProgress(Math.round((e.loaded / candidate.size) * 100))
    xhr.onloadend = () => {
      setProgress(undefined)
      const result = xhr.response
      if (xhr.status === 201 && result?.path && result.pageCount) {
        onSelect({
          name: candidate.name,
          sizeBytes: candidate.size,
          pageCount: result.pageCount,
          link: new URL(result.path, window.location.origin).href,
          expires: result.expires,
        })
        setCandidate(undefined)
      } else {
        setError(
          xhr.status === 422
            ? 'PDF rusak, terkunci, atau di luar batas 1–500 halaman.'
            : 'Unggahan gagal. Periksa koneksi dan coba lagi.',
        )
      }
    }
    setError('')
    setProgress(0)
    xhr.send(candidate)
  }

  if (file)
    return (
      <div className="space-y-3">
        <p className="break-all font-bold">{file.name}</p>
        <p>
          {file.pageCount} halaman · {formatSize(file.sizeBytes)}
        </p>
        <Button variant="outline" onClick={onRemove}>
          Ganti dokumen
        </Button>
      </div>
    )
  return (
    <div className="space-y-4">
      <label
        className="flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-brand-500 p-5 text-center text-sm font-bold focus-within:ring-2"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          select(e.dataTransfer.files[0])
        }}
      >
        <FileUp /> Pilih atau tarik PDF · Maks. 10 MB, 500 halaman
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            select(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {candidate && (
        <>
          <p className="break-all text-sm">
            {candidate.name} · {formatSize(candidate.size)}
          </p>
          {preview && (
            <a className="text-sm font-bold underline" href={preview} target="_blank" rel="noreferrer">
              Pratinjau PDF
            </a>
          )}
          {busy && (
            <progress className="block w-full" aria-label="Progres unggah" value={progress} max={100} />
          )}
          <Button block loading={busy} onClick={upload}>
            {busy ? `${progress}% · Memeriksa PDF` : 'Unggah dan hitung halaman'}
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
