import { createClerkClient } from '@clerk/backend';

const clerkSecretKey = import.meta.env.CLERK_SECRET_KEY || process.env.CLERK_SECRET_KEY;

export const clerkClient = createClerkClient({
  secretKey: clerkSecretKey,
});

export async function getUser(userId: string) {
  return await clerkClient.users.getUser(userId);
}

export async function deleteUser(userId: string) {
  return await clerkClient.users.deleteUser(userId);
}

export async function updateUser(userId: string, params: { firstName?: string; lastName?: string }) {
  return await clerkClient.users.updateUser(userId, params);
}
