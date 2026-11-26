import { useRef, useState } from 'react'
import { UploadCloud, X } from 'lucide-react'
import { Progress } from '@/components/ui/Feedback'
import { getErrorMessage } from '@/lib/api'
import { fetchUploadSignature, MAX_VIDEO_MB, uploadVideoToCloudinary } from './videoUpload'

interface Props {
  /** The current video link (pasted or uploaded). */
  value: string
  onChange: (url: string) => void
  /** Called with the video length in seconds after a successful upload. */
  onDuration?: (seconds: number) => void
}

/** A lesson video field: paste a link OR upload a file. */
export function VideoUploadField({ value, onChange, onDuration }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const uploading = progress !== null

  const handleFile = async (file: File) => {
    setError('')
    setDone('')

    if (!file.type.startsWith('video/')) {
      setError('Please choose a video file (for example .mp4).')
      return
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setError(`This video is larger than ${MAX_VIDEO_MB} MB. Paste a link instead, or compress the video.`)
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setProgress(0)

    try {
      const signature = await fetchUploadSignature()
      const video = await uploadVideoToCloudinary(file, signature, setProgress, controller.signal)
      onChange(video.url)
      if (video.duration > 0) onDuration?.(video.duration)
      setDone(`Uploaded: ${file.name}`)
    } catch (err) {
      const message = getErrorMessage(err)
      if (message !== 'Upload cancelled') setError(message)
    } finally {
      setProgress(null)
      abortRef.current = null
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <label htmlFor="lesson-video-url" className="mb-1 block text-sm font-medium text-foreground">
        Video (optional)
      </label>
      <input
        id="lesson-video-url"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={uploading}
        placeholder="Paste a video link, or upload a file below"
        className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:border-border-strong focus:outline-none disabled:opacity-60"
      />

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          id="lesson-video-file"
          type="file"
          accept="video/*"
          className="sr-only"
          disabled={uploading}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />
        <label
          htmlFor="lesson-video-file"
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted focus-within:ring-4 focus-within:ring-ring/20"
        >
          <UploadCloud className="size-4" aria-hidden="true" />
          Upload a video file
        </label>
        {uploading && (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="inline-flex items-center gap-1 text-sm font-medium text-danger hover:underline"
          >
            <X className="size-4" aria-hidden="true" /> Cancel
          </button>
        )}
        <span className="text-xs text-muted">Up to {MAX_VIDEO_MB} MB</span>
      </div>

      {uploading && (
        <div className="mt-3" aria-live="polite">
          <p className="mb-1 text-sm text-muted">Uploading… {progress}%</p>
          <Progress value={progress} label="Video upload progress" />
        </div>
      )}
      {done && <p className="mt-2 text-sm text-success">{done}. The video length was filled in for you.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
