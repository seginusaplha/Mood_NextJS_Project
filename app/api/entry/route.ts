import { update } from '@/util/actions'
import { analyzeEntry } from '@/util/ai'
import { getUserFromClerkID } from '@/util/auth'
import { prisma } from '@/util/db'
import { NextResponse } from 'next/server'

export const POST = async (request: Request) => {
  const data = await request.json()
  const user = await getUserFromClerkID()
  const analysis = await analyzeEntry(data.content)
  const entry = await prisma.journalEntry.create({
    data: {
      content: data.content,
      user: {
        connect: {
          id: user.id,
        },
      },
      analysis: {
        create: {
          ...analysis,
          userId: user.id,
        },
      },
    },
  })

  update(['/journal'])

  return NextResponse.json({ data: entry })
}
