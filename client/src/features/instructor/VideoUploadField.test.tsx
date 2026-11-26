import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ fetchUploadSignature: vi.fn(), uploadVideoToCloudinary: vi.fn() }))

vi.mock('./videoUpload', () => ({
  MAX_VIDEO_MB: 100,
  fetchUploadSignature: mocks.fetchUploadSignature,
  uploadVideoToCloudinary: mocks.uploadVideoToCloudinary,
}))

import { VideoUploadField } from './VideoUploadField'

function pick(file: File) {
  fireEvent.change(screen.getByLabelText('Upload a video file'), { target: { files: [file] } })
}

describe('VideoUploadField', () => {
  beforeEach(() => Object.values(mocks).forEach((m) => m.mockReset()))
  afterEach(() => cleanup())

  it('lets the instructor paste a link', () => {
    const onChange = vi.fn()
    render(<VideoUploadField value="" onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Video (optional)'), { target: { value: 'https://youtu.be/abc' } })

    expect(onChange).toHaveBeenCalledWith('https://youtu.be/abc')
  })

  it('rejects a file that is not a video', async () => {
    render(<VideoUploadField value="" onChange={vi.fn()} />)

    pick(new File(['x'], 'notes.txt', { type: 'text/plain' }))

    expect((await screen.findByRole('alert')).textContent).toContain('choose a video file')
    expect(mocks.fetchUploadSignature).not.toHaveBeenCalled()
  })

  it('uploads a video and fills in the link and duration', async () => {
    const onChange = vi.fn()
    const onDuration = vi.fn()
    mocks.fetchUploadSignature.mockResolvedValue({ uploadUrl: 'x' })
    mocks.uploadVideoToCloudinary.mockResolvedValue({ url: 'https://res.cloudinary.com/demo/lesson.mp4', duration: 95 })
    render(<VideoUploadField value="" onChange={onChange} onDuration={onDuration} />)

    pick(new File(['x'], 'lesson.mp4', { type: 'video/mp4' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith('https://res.cloudinary.com/demo/lesson.mp4'))
    expect(onDuration).toHaveBeenCalledWith(95)
  })

  it('shows the server message when upload is not set up', async () => {
    mocks.fetchUploadSignature.mockRejectedValue(new Error('Video upload is not set up on the server yet.'))
    render(<VideoUploadField value="" onChange={vi.fn()} />)

    pick(new File(['x'], 'lesson.mp4', { type: 'video/mp4' }))

    expect((await screen.findByRole('alert')).textContent).toContain('not set up')
  })
})
