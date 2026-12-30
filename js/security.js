/**
 * Accessly Security & Data Protection Module
 * Uses native Web Crypto API (SHA-256 salted hashing, CSPRNG tokens),
 * XSS HTML escaping, and expiring session validation.
 */
(function (global) {
  const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function randomHex(bytes = 16) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return toHex(arr.buffer);
  }

  async function hashPassword(password, salt = randomHex(16)) {
    const enc = new TextEncoder();
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${salt}:${password}`));
    return { salt, hash: toHex(digest) };
  }

  async function verifyPassword(password, salt, expectedHash) {
    const { hash } = await hashPassword(password, salt);
    if (hash.length !== expectedHash.length) return false;
    let diff = 0;
    for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
    return diff === 0;
  }

  function escapeHTML(str = '') {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[ch]);
  }

  function redactEmail(email = '') {
    const [name, domain] = String(email).split('@');
    if (!name || !domain) return email;
    const masked = name.length <= 2 ? name[0] + '*' : name.slice(0, 2) + '*'.repeat(Math.min(name.length - 2, 5));
    return `${masked}@${domain}`;
  }

  const secureSession = {
    create(key, payload, ttlMs = SESSION_TTL_MS) {
      const record = {
        data: payload,
        csrf: randomHex(16),
        issuedAt: Date.now(),
        expiresAt: Date.now() + ttlMs
      };
      localStorage.setItem(key, JSON.stringify(record));
      return record;
    },
    get(key) {
      try {
        const record = JSON.parse(localStorage.getItem(key) || 'null');
        if (!record || !record.expiresAt || Date.now() > record.expiresAt) {
          localStorage.removeItem(key);
          return null;
        }
        return record;
      } catch {
        return null;
      }
    },
    isValid(key) {
      return Boolean(secureSession.get(key));
    },
    clear(key) {
      localStorage.removeItem(key);
    }
  };

  global.AccesslySecurity = {
    hashPassword,
    verifyPassword,
    escapeHTML,
    redactEmail,
    generateCsrfToken: () => randomHex(16),
    secureSession
  };
})(window);
