#!/usr/bin/env node
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding dev database...')

  const user = await prisma.user.upsert({
    where: { clerkId: 'dev-test-clerk-id' },
    update: {},
    create: {
      clerkId: 'dev-test-clerk-id',
      email: 'devtest@example.com',
      name: 'Dev Test User',
      account: { create: {} },
    },
  })

  const entry1 = await prisma.journalEntry.create({
    data: {
      userId: user.id,
      content: 'Today I shipped a small feature and felt productive.',
      status: 'DRAFT',
      analysis: {
        create: {
          userId: user.id,
          mood: 'Positive',
          subject: 'Work',
          negative: false,
          summary: 'Shipped feature, felt good',
          color: '#0f0',
          sentimentScore: 6.5,
        },
      },
    },
  })

  const entry2 = await prisma.journalEntry.create({
    data: {
      userId: user.id,
      content: 'I had a long meeting that drained me a bit.',
      status: 'DRAFT',
      analysis: {
        create: {
          userId: user.id,
          mood: 'Tired',
          subject: 'Meetings',
          negative: true,
          summary: 'Long meeting, felt drained',
          color: '#f00',
          sentimentScore: -2.0,
        },
      },
    },
  })

  console.log('Seed complete:', { userId: user.id, entry1: entry1.id, entry2: entry2.id })
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
