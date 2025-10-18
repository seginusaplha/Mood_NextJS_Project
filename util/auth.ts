import type { User } from '@clerk/nextjs/api'
import { prisma } from './db'
import { auth } from '@clerk/nextjs'
import { redirect } from 'next/navigation'

export const getUserFromClerkID = async (select = { id: true }) => {
  // auth() is asynchronous and internally reads request headers. Await it to
  // avoid Next.js "headers() should be awaited" errors in server components.
  const { userId } = await auth()

  // Try to find a local user record. If it doesn't exist yet, redirect the
  // user to the onboarding route which will create a local user record.
  const user = await prisma.user.findUnique({
    where: {
      clerkId: userId as string,
    },
    select,
  })

  if (!user) {
    // Server-side redirect to onboarding page.
    redirect('/new-user')
  }

  return user
}

export const syncNewUser = async (clerkUser: User) => {
  const existingUser = await prisma.user.findUnique({
    where: {
      clerkId: clerkUser.id,
    },
  })

  if (!existingUser) {
    const email = clerkUser.emailAddresses[0].emailAddress
    // const { subscriptionId, customerId } = await createAndSubNewCustomer(email)

    await prisma.user.create({
      data: {
        clerkId: clerkUser.id,
        email,
        account: {
          create: {
            // stripeCustomerId: customerId,
            // stripeSubscriptionId: subscriptionId,
          },
        },
      },
    })
  }
}
