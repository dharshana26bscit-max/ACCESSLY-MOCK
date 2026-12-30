/**
 * Accessly Supabase Database Client
 * Drop in your SUPABASE_URL and SUPABASE_ANON_KEY to enable live
 * Postgres persistence & Auth. Falls back gracefully if unconfigured.
 */
(function (global) {
  const SUPABASE_URL = localStorage.getItem('accessly_supabase_url') || 'https://YOUR_PROJECT_ID.supabase.co';
  const SUPABASE_ANON_KEY = localStorage.getItem('accessly_supabase_key') || 'YOUR_SUPABASE_ANON_KEY';

  const isConfigured =
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY');

  async function supaFetch(table, query = '', options = {}) {
    if (!isConfigured) {
      throw new Error('Supabase credentials not configured yet.');
    }
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {})
    };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, {
      ...options,
      headers
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Supabase error (${res.status}): ${msg}`);
    }
    return res.json();
  }

  global.AccesslyDB = {
    isConfigured,
    configure(url, anonKey) {
      localStorage.setItem('accessly_supabase_url', url);
      localStorage.setItem('accessly_supabase_key', anonKey);
    },
    feedback: {
      list: () => supaFetch('feedback_items', '?select=*&order=created_at.desc'),
      create: (row) => supaFetch('feedback_items', '', { method: 'POST', body: JSON.stringify(row) }),
      updateStage: (id, track_stage) =>
        supaFetch('feedback_items', `?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ track_stage })
        })
    },
    profiles: {
      get: (id) => supaFetch('profiles', `?id=eq.${encodeURIComponent(id)}&select=*`),
      upsert: (profile) =>
        supaFetch('profiles', '', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(profile)
        })
    },
    community: {
      listPosts: () => supaFetch('community_posts', '?select=*,community_comments(*)&order=created_at.desc'),
      createPost: (post) => supaFetch('community_posts', '', { method: 'POST', body: JSON.stringify(post) }),
      addComment: (comment) => supaFetch('community_comments', '', { method: 'POST', body: JSON.stringify(comment) })
    },
    announcements: {
      list: () => supaFetch('announcements', '?select=*&order=created_at.desc')
    }
  };
})(window);
