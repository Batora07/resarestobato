const windowMs = 15 * 60_000;
const maxKeys = 20_000;
type Bucket = { failures: number[]; pending: number };

export function createLoginLimiter() {
  const buckets = new Map<string, Bucket>();
  let nextCleanup = 0;

  function prune(bucket: Bucket, now: number) {
    bucket.failures = bucket.failures.filter((time) => time > now - windowMs);
  }

  return function begin(ip: string, email: string) {
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [key, bucket] of buckets) {
        prune(bucket, now);
        if (!bucket.pending && !bucket.failures.length) buckets.delete(key);
      }
      nextCleanup = now + 60_000;
    }

    const keys = ["ip:" + ip, "email:" + email];
    const [network, account] = keys.map<Bucket>(
      (key) => buckets.get(key) ?? { failures: [], pending: 0 },
    );
    let retryAt = now;
    function check(bucket: Bucket, limit: number) {
      prune(bucket, now);
      const { failures, pending } = bucket;
      if (failures.length >= limit)
        retryAt = Math.max(retryAt, failures[0] + windowMs);
      else if (failures.length + pending >= limit)
        retryAt = Math.max(retryAt, now + 1000);
    }
    check(network, 30);
    check(account, 10);
    const count = account.failures.length;
    if (count >= 3) {
      const delay = Math.min(60, 2 ** (count - 3));
      retryAt = Math.max(retryAt, account.failures[count - 1] + delay * 1000);
    }
    if (retryAt > now) return Math.ceil((retryAt - now) / 1000);
    if (buckets.size + keys.filter((key) => !buckets.has(key)).length > maxKeys)
      return 60;

    // Reserve both slots synchronously before any database or Argon2 work.
    const pair = [network, account];
    pair.forEach((bucket, index) => {
      bucket.pending++;
      buckets.set(keys[index], bucket);
    });
    return function finish(outcome: "success" | "failure" | "error") {
      if (outcome === "success") account.failures = [];
      pair.forEach((bucket, index) => {
        bucket.pending--;
        if (outcome === "failure") bucket.failures.push(Date.now());
        if (!bucket.pending && !bucket.failures.length)
          buckets.delete(keys[index]);
      });
    };
  };
}
