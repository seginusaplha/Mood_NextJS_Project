import { test, expect, vi } from 'vitest'
import { POST } from '@/app/api/entry/route'
import { prisma } from '@/util/db'
import { analyzeEntry } from '@/util/ai'

vi.mock('@/util/auth', () => ({
  getUserFromClerkID: vi.fn(() => ({ id: '123' })),
}))

vi.mock('@/util/actions', () => ({
  update: vi.fn(),
}))

vi.mock('@/util/ai', () => ({
  analyzeEntry: vi.fn(async (content) => {
    if (content === 'I had a great day!') {
      return {
        mood: 'Positive',
        subject: 'None',
        negative: false,
        summary: 'The user had a great day.',
        sentimentScore: 9,
        color: '#00ff00',
      }
    }
    return {
      mood: 'Neutral',
      subject: 'None',
      negative: false,
      summary: 'None',
      sentimentScore: 0,
      color: '#0101fe',
    }
  }),
}))

test('entry creation with sentiment analysis', async () => {
  const request = {
    json: async () => ({
      content: 'I had a great day!',
    }),
  } as Request

  const user = { id: '123' }
  const analysis = await analyzeEntry('I had a great day!')

  vi.spyOn(prisma.journalEntry, 'create').mockResolvedValueOnce({
    id: '456',
    content: 'I had a great day!',
    userId: user.id,
    analysisId: '789',
    createdAt: new Date(),
    updatedAt: new Date(),
    analysis: {
      id: '789',
      ...analysis,
      userId: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  })

  const response = await POST(request)
  const data = await response.json()

  expect(analyzeEntry).toHaveBeenCalledWith('I had a great day!')
  expect(data.data.analysis.mood).toBe('Positive')
  expect(data.data.analysis.sentimentScore).toBe(9)
  expect(prisma.journalEntry.create).toHaveBeenCalledTimes(1)
})
