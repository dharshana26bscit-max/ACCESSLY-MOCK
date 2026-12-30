/**
 * Accessly Frontend API Client
 * Connects the frontend screens to REST backend APIs with automatic
 * JWT auth headers and graceful localStorage fallback when offline.
 */
(function (global) {
  const DEFAULT_BASE_URL = localStorage.getItem('accessly_api_base') || 'http://localhost:3000/api';
  const TOKEN_KEY = 'accessly_auth_token';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  async function request(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${DEFAULT_BASE_URL}${path}`, {
      ...options,
      headers
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `API request failed (${res.status})`);
    }
    return res.json();
  }

  async function withFallback(apiFn, fallbackFn) {
    try {
      return await apiFn();
    } catch (err) {
      console.warn('[AccesslyAPI] Backend unreachable, using local fallback:', err.message);
      return fallbackFn();
    }
  }

  const AccesslyAPI = {
    baseUrl: DEFAULT_BASE_URL,
    setBaseUrl(url) {
      localStorage.setItem('accessly_api_base', url);
    },
    getToken,
    setToken,

    auth: {
      login: (email, password) =>
        withFallback(
          async () => {
            const data = await request('/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email, password })
            });
            if (data.token) setToken(data.token);
            return data;
          },
          () => {
            const users = JSON.parse(localStorage.getItem('accessly_users') || '[]');
            const found = users.find((u) => u.email === email.toLowerCase());
            return { user: found || { name: email.split('@')[0], email }, offline: true };
          }
        ),

      register: (payload) =>
        withFallback(
          async () => {
            const data = await request('/auth/register', {
              method: 'POST',
              body: JSON.stringify(payload)
            });
            if (data.token) setToken(data.token);
            return data;
          },
          () => ({ user: payload, offline: true })
        ),

      logout: () => {
        setToken(null);
        localStorage.removeItem('accessly_current_user');
      }
    },

    profile: {
      get: () =>
        withFallback(
          () => request('/profile'),
          () => JSON.parse(localStorage.getItem('accessly_profile') || '{}')
        ),
      update: (payload) =>
        withFallback(
          () => request('/profile', { method: 'PUT', body: JSON.stringify(payload) }),
          () => {
            localStorage.setItem('accessly_profile', JSON.stringify(payload));
            return payload;
          }
        )
    },

    feedback: {
      list: () =>
        withFallback(
          () => request('/feedback'),
          () => JSON.parse(localStorage.getItem('accessly_feedback_items') || '[]')
        ),
      create: (item) =>
        withFallback(
          () => request('/feedback', { method: 'POST', body: JSON.stringify(item) }),
          () => {
            const list = JSON.parse(localStorage.getItem('accessly_feedback_items') || '[]');
            list.unshift(item);
            localStorage.setItem('accessly_feedback_items', JSON.stringify(list));
            return item;
          }
        ),
      updateStatus: (id, trackStage) =>
        withFallback(
          () => request(`/feedback/${encodeURIComponent(id)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ trackStage })
          }),
          () => ({ id, trackStage, offline: true })
        )
    },

    announcements: {
      list: () =>
        withFallback(() => request('/announcements'), () => [])
    },

    community: {
      listPosts: () =>
        withFallback(
          () => request('/community/posts'),
          () => JSON.parse(localStorage.getItem('accessly_community_posts') || '[]')
        ),
      createPost: (post) =>
        withFallback(
          () => request('/community/posts', { method: 'POST', body: JSON.stringify(post) }),
          () => post
        ),
      addComment: (postId, comment) =>
        withFallback(
          () => request(`/community/posts/${encodeURIComponent(postId)}/comments`, {
            method: 'POST',
            body: JSON.stringify(comment)
          }),
          () => comment
        )
    },

    notifications: {
      list: () =>
        withFallback(
          () => request('/notifications'),
          () => JSON.parse(localStorage.getItem('accessly_notifications') || '[]')
        )
    }
  };

  global.AccesslyAPI = AccesslyAPI;
})(window);
