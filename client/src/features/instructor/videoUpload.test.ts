import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('@/lib/api', () => ({ api: { post: mocks.post } }))

import { fetchUploadSignature, uploadVideoToCloudinary, type UploadSignature } from './videoUpload'

const sig: UploadSignature = {
  cloudName: 'demo',
  apiKey: 'key',
  timestamp: 123,
  folder: 'skillforge/lesson-videos',
  signature: 'abc',
  uploadUrl: 'https://api.cloudinary.com/v1_1/demo/video/upload',
}

/** A tiny stand-in for XMLHttpRequest so no real network call happens. */
class FakeXHR {
  static last: FakeXHR
  status = 200
  responseText = ''
  upload: { onprogress: ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null }
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  onabort: (() => void) | null = null
  sent: FormData | null = null
  url = ''
  constructor() {
    FakeXHR.last = this
  }
  open(_method: string, url: string) {
    this.url = url
  }
  send(body: FormData) {
    this.sent = body
  }
  abort() {
    this.onabort?.()
  }
}

describe('fetchUploadSignature', () => {
  beforeEach(() => mocks.post.mockReset())

  it('asks our server for a signature', async () => {
    mocks.post.mockResolvedValue(sig)
    await expect(fetchUploadSignature()).resolves.toEqual(sig)
    expect(mocks.post).toHaveBeenCalledWith('/uploads/video-signature')
  })
})

describe('uploadVideoToCloudinary', () => {
  beforeEach(() => vi.stubGlobal('XMLHttpRequest', FakeXHR))
  afterEach(() => vi.unstubAllGlobals())

  const file = new File(['x'], 'lesson.mp4', { type: 'video/mp4' })

  it('sends the signed fields and returns the link and rounded duration', async () => {
    const progress = vi.fn()
    const promise = uploadVideoToCloudinary(file, sig, progress)
    const xhr = FakeXHR.last

    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 })
    xhr.responseText = JSON.stringify({ secure_url: 'https://res.cloudinary.com/demo/v1/lesson.mp4', duration: 61.6 })
    xhr.onload?.()

    await expect(promise).resolves.toEqual({ url: 'https://res.cloudinary.com/demo/v1/lesson.mp4', duration: 62 })
    expect(progress).toHaveBeenCalledWith(50)
    expect(xhr.url).toBe(sig.uploadUrl)
    expect(xhr.sent?.get('api_key')).toBe('key')
    expect(xhr.sent?.get('signature')).toBe('abc')
    expect(xhr.sent?.get('timestamp')).toBe('123')
    expect(xhr.sent?.get('folder')).toBe('skillforge/lesson-videos')
  })

  it('shows the error message Cloudinary sends back', async () => {
    const promise = uploadVideoToCloudinary(file, sig, vi.fn())
    const xhr = FakeXHR.last
    xhr.status = 400
    xhr.responseText = JSON.stringify({ error: { message: 'File size too large' } })
    xhr.onload?.()

    await expect(promise).rejects.toThrow('File size too large')
  })

  it('can be cancelled', async () => {
    const controller = new AbortController()
    const promise = uploadVideoToCloudinary(file, sig, vi.fn(), controller.signal)
    controller.abort()

    await expect(promise).rejects.toThrow('Upload cancelled')
  })
})
