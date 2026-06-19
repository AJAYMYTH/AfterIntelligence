import { clerkMiddleware, createRouteMatcher } from '@clerk/astro/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/login',
  '/signup',
  '/api/drive/callback',
  '/api/providers/models'
]);

export const onRequest = clerkMiddleware((auth, context) => {
  const { userId } = auth();
  const url = new URL(context.request.url);

  // If user is not signed in and requesting a protected route
  if (!userId && !isPublicRoute(context.request)) {
    if (url.pathname.startsWith('/api/')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return context.redirect('/login');
  }

  // If user is signed in and requesting login/signup, redirect to dashboard/chat
  if (userId && (url.pathname === '/login' || url.pathname === '/signup' || url.pathname === '/login/')) {
    return context.redirect('/dashboard/chat');
  }
});
