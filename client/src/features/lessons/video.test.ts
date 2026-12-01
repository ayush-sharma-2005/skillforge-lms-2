import { describe, expect, it } from 'vitest'
import { toEmbedUrl, withAutoplay } from './video'

describe('withAutoplay', () => {
  it('adds autoplay=1 to a YouTube embed', () => {
    const embed = toEmbedUrl('https://www.youtube.com/watch?v=c9Wg6Cb_YIU') as string
    expect(withAutoplay(embed)).toBe('https://www.youtube-nocookie.com/embed/c9Wg6Cb_YIU?autoplay=1')
  })

  it('adds autoplay=1 to a Vimeo embed', () => {
    const embed = toEmbedUrl('https://vimeo.com/123456') as string
    expect(withAutoplay(embed)).toBe('https://player.vimeo.com/video/123456?autoplay=1')
  })
})