const createUserRateLimiter = ({ windowMs = 60000, max = 20 } = {}) => {
  const hits = new Map();

  // Periodically prune expired entries to prevent unbounded memory growth
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const valid = timestamps.filter((t) => now - t < windowMs);
      if (valid.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, valid);
      }
    }
  }, windowMs);
  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const userKey = req.user?._id?.toString() || req.ip;
    const now = Date.now();
    const existing = hits.get(userKey) || [];
    const recent = existing.filter((t) => now - t < windowMs);

    if (recent.length >= max) {
      return res.status(429).json({
        message: 'Rate limit exceeded. Maximum 20 assistant requests per minute allowed.',
        errors: [],
      });
    }

    recent.push(now);
    hits.set(userKey, recent);
    next();
  };
};

module.exports = { createUserRateLimiter };
