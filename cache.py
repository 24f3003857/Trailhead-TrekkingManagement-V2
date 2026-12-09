import json

import redis

from config import Config

r = redis.Redis.from_url(Config.REDIS_URL, decode_responses=True)


def get_or_set(key, ttl, fn):
    """Return the cached value for key, or run fn(), cache it for ttl seconds and return it."""
    try:
        hit = r.get(key)
        if hit is not None:
            return json.loads(hit)
    except redis.RedisError:
        return fn()  # Redis down: just skip the cache
    value = fn()
    try:
        r.setex(key, ttl, json.dumps(value))
    except redis.RedisError:
        pass
    return value


def clear(prefix):
    """Delete every key that starts with prefix."""
    try:
        keys = list(r.scan_iter(f'{prefix}*'))
        if keys:
            r.delete(*keys)
    except redis.RedisError:
        pass
