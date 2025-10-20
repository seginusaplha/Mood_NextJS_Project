
import { PATCH } from '@/app/api/entry/[id]/route'
import { analyzeEntry } from '@/util/ai'
import { getUserFromClerkID } from '@/util/auth'
import { prisma } from '@/util/db'
import { NextRequest } from 'next/server'
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/util/auth')
vi.mock('@/util/ai', () => ({
  analyzeEntry: vi.fn(),
}))
vi.mock('next/cache') // revalidatePath is in here
vi.mock('@/util/db', () => ({
  prisma: {
    journalEntry: {
      update: vi.fn(),
    },
    entryAnalysis: {
      upsert: vi.fn(),
    },
  },
}))

describe('PATCH /api/entry/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should not allow updating the userId', async () => {
    const mockUser = { id: 'user_123' }
    const mockEntry = { id: 'entry_456', userId: mockUser.id, content: 'test' }
    const updates = { content: 'updated content', userId: 'user_789' }

    vi.mocked(getUserFromClerkID).mockResolvedValue(mockUser)
    vi.mocked(prisma.journalEntry.update).mockResolvedValue({
      ...mockEntry,
      content: updates.content,
    })
    vi.mocked(analyzeEntry).mockResolvedValue({})
    vi.mocked(prisma.entryAnalysis.upsert).mockResolvedValue({})

    const req = new NextRequest('http://localhost', {
      method: 'PATCH',
      body: JSON.stringify({ updates }),
    })

    await PATCH(req, { params: { id: mockEntry.id } })

    expect(prisma.journalEntry.update).toHaveBeenCalledWith({
      where: {
        userId_id: {
          id: mockEntry.id,
          userId: mockUser.id,
        },
      },
      data: {
        content: updates.content,
      },
    })
  })
})
