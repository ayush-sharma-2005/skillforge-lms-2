import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }))

import { api } from '@/lib/api'
import { fetchMyCertificates, issueCertificate, verifyCertificate } from './api'

const serverCert = {
  _id: 'c1',
  verificationId: 'SF-ABC123',
  course: { _id: 'course1', title: 'Python (populated)' },
  student: 's1',
  issuedAt: '2026-12-02T00:00:00.000Z',
  expiresAt: '2027-12-02T00:00:00.000Z',
  status: 'active' as const,
  metadata: { studentName: 'Ayush', courseTitle: 'Python Programming' },
}

afterEach(() => vi.clearAllMocks())

describe('certificate api', () => {
  it('turns the server array into the list the Certificates page shows', async () => {
    vi.mocked(api.get).mockResolvedValue([serverCert, { ...serverCert, _id: 'c2', status: 'renewed' }])
    const { certificates } = await fetchMyCertificates()

    expect(api.get).toHaveBeenCalledWith('/certificates/my-certificates')
    expect(certificates).toHaveLength(2)
    expect(certificates[0]).toMatchObject({
      _id: 'c1',
      courseId: 'course1',
      courseTitle: 'Python Programming',
      studentName: 'Ayush',
      verificationId: 'SF-ABC123',
      status: 'active',
    })
    expect(certificates[1]?.status).toBe('active') // "renewed" is still valid
  })

  it('returns an empty list when there are no certificates', async () => {
    vi.mocked(api.get).mockResolvedValue([])
    expect((await fetchMyCertificates()).certificates).toEqual([])
  })

  it('issues a certificate for a course', async () => {
    vi.mocked(api.post).mockResolvedValue(serverCert)
    const cert = await issueCertificate('course1')

    expect(api.post).toHaveBeenCalledWith('/certificates/issue', { courseId: 'course1' })
    expect(cert.courseTitle).toBe('Python Programming')
  })

  it('verify: a valid certificate (server puts it in data) is reported as valid', async () => {
    vi.mocked(api.get).mockResolvedValue(serverCert)
    const result = await verifyCertificate('SF-ABC123')

    expect(result.isValid).toBe(true)
    expect(result.certificate?.studentName).toBe('Ayush')
  })

  it('verify: revoked or expired certificates are reported as not valid', async () => {
    vi.mocked(api.get).mockResolvedValue({ success: true, isValid: false, status: 'revoked' })
    expect((await verifyCertificate('SF-ABC123')).isValid).toBe(false)
  })
})
