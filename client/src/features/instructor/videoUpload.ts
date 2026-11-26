import { api } from '@/lib/api'

/** Largest video the form accepts. Cloudinary's free plan has its own limit, so change this to match your plan. */
export const MAX_VIDEO_MB = 100

export interface UploadSignature {
  cloudName: string
  apiKey: string
  timestamp: number
  folder: string
  signature: string
  uploadUrl: string
}

export interface UploadedVideo {
  url: string
  /** Length of the video in whole seconds (the lesson form stores seconds). */
  duration: number
}

/** Step 1: ask our own server for a short-lived, signed permission to upload. */
export function fetchUploadSignature(): Promise<UploadSignature> {
  return api.post<UploadSignature>('/uploads/video-signature')
}

/**
 * Step 2: send the file straight from the browser to Cloudinary.
 * XMLHttpRequest is used (not fetch) because it can report upload progress.
 */
export function uploadVideoToCloudinary(
  file: File,
  sig: UploadSignature,
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<UploadedVideo> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const form = new FormData()
    form.append('file', file)
    form.append('api_key', sig.apiKey)
    form.append('timestamp', String(sig.timestamp))
    form.append('folder', sig.folder)
    form.append('signature', sig.signature)

    xhr.open('POST', sig.uploadUrl)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
    }

    xhr.onload = () => {
      let body: { secure_url?: string; duration?: number; error?: { message?: string } } = {}
      try {
        body = JSON.parse(xhr.responseText) as typeof body
      } catch {
        /* not JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.secure_url) {
        resolve({ url: body.secure_url, duration: Math.round(body.duration ?? 0) })
      } else {
        reject(new Error(body.error?.message ?? `Upload failed (${xhr.status})`))
      }
    }

    xhr.onerror = () => reject(new Error('Upload failed. Check your internet connection and try again.'))
    xhr.onabort = () => reject(new Error('Upload cancelled'))

    signal?.addEventListener('abort', () => xhr.abort())

    xhr.send(form)
  })
}
