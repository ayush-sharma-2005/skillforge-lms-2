import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/api', () => ({ api: { get: mocks.get } }))

import { fetchCourseAnalytics, fetchInstructorDashboard } from './api'

describe('fetchInstructorDashboard', () => {
  beforeEach(() => mocks.get.mockReset())

  it('maps the server response into the shape the pages expect', async () => {
    mocks.get.mockResolvedValue({
      summary: { totalCourses: 2, totalEnrolledStudents: 5 },
      courses: [
        { courseId: 'c1', title: 'React', price: 100, isPublished: true, totalStudents: 3 },
        { courseId: 'c2', title: 'Node', price: 0, isPublished: false, totalStudents: 2 },
      ],
    })

    const result = await fetchInstructorDashboard()

    expect(mocks.get).toHaveBeenCalledWith('/instructors/dashboard')
    expect(result.totalCourses).toBe(2)
    expect(result.totalStudents).toBe(5)
    expect(result.totalRevenue).toBe(300)
    expect(result.courses[0]).toMatchObject({ courseId: 'c1', totalEnrollments: 3, revenue: 300, isPublished: true })
    // Fields the endpoint does not send must be numbers, never undefined (this crashed the page before).
    expect(result.courses[0]?.completionRate).toBe(0)
    expect(result.courses[0]?.averageProgress).toBe(0)
  })

  it('does not crash when the server sends an empty response', async () => {
    mocks.get.mockResolvedValue({})
    const result = await fetchInstructorDashboard()
    expect(result).toEqual({ totalCourses: 0, totalStudents: 0, totalRevenue: 0, courses: [] })
  })
})

describe('fetchCourseAnalytics', () => {
  beforeEach(() => mocks.get.mockReset())

  it('maps funnel and progress data', async () => {
    mocks.get.mockResolvedValue({
      course: { id: 'c1', title: 'React', totalLessons: 2, totalEnrolled: 10 },
      progressDistribution: { notStarted: 4, inProgressLow: 2, inProgressMid: 2, nearCompletion: 1, completed: 1 },
      completionRate: 10,
      funnel: [
        { lessonId: 'l1', title: 'Intro', order: 1, completions: 8 },
        { lessonId: 'l2', title: 'Hooks', order: 2, completions: 2 },
      ],
    })

    const result = await fetchCourseAnalytics('c1')

    expect(mocks.get).toHaveBeenCalledWith('/instructors/analytics/courses/c1')
    expect(result.totalEnrollments).toBe(10)
    expect(result.activeStudents).toBe(6)
    expect(result.completionRate).toBe(10)
    expect(result.dropOffRate).toBe(90)
    expect(result.averageProgress).toBe(50)
    expect(result.lessonStats).toEqual([
      { lessonId: 'l1', title: 'Intro', order: 1, completionCount: 8, completionRate: 80 },
      { lessonId: 'l2', title: 'Hooks', order: 2, completionCount: 2, completionRate: 20 },
    ])
  })

  it('returns zeros instead of NaN when nobody is enrolled', async () => {
    mocks.get.mockResolvedValue({ course: { id: 'c1', title: 'Empty', totalEnrolled: 0 }, funnel: [] })

    const result = await fetchCourseAnalytics('c1')

    expect(result.dropOffRate).toBe(0)
    expect(result.averageProgress).toBe(0)
    expect(result.activeStudents).toBe(0)
    expect(result.lessonStats).toEqual([])
  })
})