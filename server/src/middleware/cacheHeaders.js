/**
 * Sets Cache-Control headers for static asset responses.
 * - Hashed assets (Vite): 1 year immutable
 * - Other static files: 1 day
 * - API responses: no caching
 */
export function cacheHeaders(req, res, next) {
  if (req.path.startsWith('/api')) {
    res.set('Cache-Control', 'no-store');
    return next();
  }

  // Vite hashed assets (contain 8+ char hash in filename)
  if (/\.[a-f0-9]{8,}\.\w+$/i.test(req.path)) {
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (/\.(webp|png|jpg|jpeg|svg|ico|woff2?|ttf|css|js)$/i.test(req.path)) {
    res.set('Cache-Control', 'public, max-age=86400');
  }

  next();
}
