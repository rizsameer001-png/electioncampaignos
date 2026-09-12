/**
 * Contact Form Messages & Newsletter Subscription Management Service
 * Provides robust CRUD operations with PostgreSQL API synchronization & localStorage cache fallback.
 */

const STORAGE_KEY_MESSAGES = 'campaign_os_contact_messages';
const STORAGE_KEY_SUBSCRIBERS = 'campaign_os_newsletter_subscribers';

export const INITIAL_CONTACT_MESSAGES = [
  {
    id: 'msg_101',
    name: 'Vikramaditya Singhania',
    email: 'vikram.singhania@parliamentwatch.org',
    phone: '+91 98201 12345',
    subject: 'Parliamentary War Room Setup Inquiry',
    message: 'We are preparing for the upcoming Lok Sabha election in Western UP and require a complete AI-driven Booth Level Electorate Management Suite. Please provide a formal demo and deployment timeline for 1,800 polling stations.',
    status: 'New',
    adminNotes: 'High priority prospect for UP Parliamentary seat.',
    responseSent: '',
    respondedAt: null,
    respondedBy: '',
    source: 'Website Contact Us Form',
    createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 3600000).toISOString()
  },
  {
    id: 'msg_102',
    name: 'Dr. Aradhana Deshmukh',
    email: 'aradhana.d@maharashtrapolitics.in',
    phone: '+91 94220 98765',
    subject: 'Assembly Constituency Cadre Training',
    message: 'Interested in the GPS field telemetry module for our 240 booth volunteers in Pune District. Can we schedule an onboarding session with your campaign engineering team this Thursday?',
    status: 'In Progress',
    adminNotes: 'Called coordinator, demo scheduled for Thursday 3 PM.',
    responseSent: 'Hello Dr. Aradhana, our tech team has reserved Thursday at 3:00 PM for the walk-through.',
    respondedAt: new Date(Date.now() - 18 * 3600000).toISOString(),
    respondedBy: 'Super Admin',
    source: 'Website Contact Us Form',
    createdAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 18 * 3600000).toISOString()
  },
  {
    id: 'msg_103',
    name: 'Captain R. K. Nair',
    email: 'rknair@keralacampaigns.com',
    phone: '+91 97455 33221',
    subject: 'Voter Turnout Heatmap Integration',
    message: 'Requesting pricing and cloud deployment documentation for live booth turnout predictions and sentiment analytics.',
    status: 'Responded',
    adminNotes: 'Sent full PDF whitepaper and proposal quote via email.',
    responseSent: 'Proposal and technical whitepaper sent to rknair@keralacampaigns.com.',
    respondedAt: new Date(Date.now() - 48 * 3600000).toISOString(),
    respondedBy: 'Super Admin',
    source: 'Website Contact Us Form',
    createdAt: new Date(Date.now() - 72 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 48 * 3600000).toISOString()
  },
  {
    id: 'msg_104',
    name: 'Meenakshi Sundaram',
    email: 'meenakshi.sundaram@chennaivote.org',
    phone: '+91 98400 55443',
    subject: 'AI Manifesto & Speech Generator Demo',
    message: 'Our candidate wants to test the speech drafting and local sentiment analyzer in Tamil and English before finalizing the agency contract.',
    status: 'New',
    adminNotes: 'Forwarded to multilingual AI solutions lead.',
    responseSent: '',
    respondedAt: null,
    respondedBy: '',
    source: 'Website Contact Us Form',
    createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 3600000).toISOString()
  }
];

export const INITIAL_SUBSCRIBERS = [
  {
    id: 'sub_101',
    email: 'strategy@indiapolls.in',
    name: 'Rajesh K. Verma',
    status: 'Active',
    source: 'Website Footer',
    tags: ['Weekly Intel', 'Electoral Trends'],
    subscribedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    unsubscribedAt: null,
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString()
  },
  {
    id: 'sub_102',
    email: 'ananya.sharma@delhipolicy.org',
    name: 'Ananya Sharma',
    status: 'Active',
    source: 'Website Newsletter Section',
    tags: ['AI Governance', 'Manifesto Tech'],
    subscribedAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    unsubscribedAt: null,
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString()
  },
  {
    id: 'sub_103',
    email: 'pradeep.joshi@varanasielection.com',
    name: 'Pradeep Joshi',
    status: 'Active',
    source: 'Website Footer',
    tags: ['Booth Operations'],
    subscribedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    unsubscribedAt: null,
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString()
  },
  {
    id: 'sub_104',
    email: 'contact@bengalwarroom.co',
    name: 'Debabrata Mukherjee',
    status: 'Active',
    source: 'Website Footer',
    tags: ['Voter Turnout', 'Campaign Tech'],
    subscribedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    unsubscribedAt: null,
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString()
  },
  {
    id: 'sub_105',
    email: 'neha.kulkarni@mumbaicivic.in',
    name: 'Neha Kulkarni',
    status: 'Active',
    source: 'Landing Hero Banner',
    tags: ['Weekly Intel'],
    subscribedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    unsubscribedAt: null,
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString()
  }
];

// Helper to get local cache
function getLocalMessages() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MESSAGES);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return [...INITIAL_CONTACT_MESSAGES];
}

function saveLocalMessages(messages) {
  try {
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
    window.dispatchEvent(new CustomEvent('campaign_os_messages_updated', { detail: messages }));
  } catch (e) {}
}

function getLocalSubscribers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SUBSCRIBERS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return [...INITIAL_SUBSCRIBERS];
}

function saveLocalSubscribers(subscribers) {
  try {
    localStorage.setItem(STORAGE_KEY_SUBSCRIBERS, JSON.stringify(subscribers));
    window.dispatchEvent(new CustomEvent('campaign_os_subscribers_updated', { detail: subscribers }));
  } catch (e) {}
}

/* ========================================================================== */
/* CONTACT MESSAGES OPERATIONS                                                */
/* ========================================================================== */

/**
 * Fetch all contact messages from API with local fallback
 */
export async function getContactMessages(params = {}) {
  try {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);

    const url = `/api/contact-messages${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        saveLocalMessages(json.data);
        return json.data;
      }
    }
  } catch (err) {
    console.warn('Could not fetch contact messages from server, using cache:', err);
  }

  let list = getLocalMessages();
  if (params.status && params.status !== 'all') {
    list = list.filter(m => m.status.toLowerCase() === params.status.toLowerCase());
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    list = list.filter(m =>
      (m.name && m.name.toLowerCase().includes(q)) ||
      (m.email && m.email.toLowerCase().includes(q)) ||
      (m.phone && m.phone.toLowerCase().includes(q)) ||
      (m.message && m.message.toLowerCase().includes(q)) ||
      (m.subject && m.subject.toLowerCase().includes(q))
    );
  }
  return list;
}

/**
 * Submit a new contact message from public form or admin
 */
export async function submitContactMessage(formData) {
  const payload = {
    id: formData.id || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    name: formData.name ? formData.name.trim() : '',
    email: formData.email ? formData.email.trim().toLowerCase() : '',
    phone: formData.phone ? formData.phone.trim() : '',
    subject: formData.subject || 'Constituency Campaign Inquiry',
    message: formData.message ? formData.message.trim() : '',
    status: formData.status || 'New',
    adminNotes: formData.adminNotes || '',
    responseSent: '',
    respondedAt: null,
    respondedBy: '',
    source: formData.source || 'Website Contact Us Form',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  try {
    const res = await fetch('/api/contact-messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const current = getLocalMessages();
        const updated = [json.data, ...current.filter(m => m.id !== json.data.id)];
        saveLocalMessages(updated);
        return { success: true, message: json.message || 'Message submitted successfully', data: json.data };
      }
    }
  } catch (err) {
    console.warn('API submission failed, caching message locally:', err);
  }

  // Local storage fallback
  const current = getLocalMessages();
  const updated = [payload, ...current.filter(m => m.id !== payload.id)];
  saveLocalMessages(updated);
  return { success: true, message: 'Message stored successfully!', data: payload };
}

/**
 * Update an existing contact message status or notes
 */
export async function updateContactMessage(id, updates) {
  try {
    const res = await fetch(`/api/contact-messages/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const current = getLocalMessages();
        const updated = current.map(m => m.id === id ? { ...m, ...json.data } : m);
        saveLocalMessages(updated);
        return { success: true, data: json.data };
      }
    }
  } catch (err) {
    console.warn('API update failed, updating local cache:', err);
  }

  const current = getLocalMessages();
  const updated = current.map(m => m.id === id ? { ...m, ...updates, updatedAt: new Date().toISOString() } : m);
  saveLocalMessages(updated);
  return { success: true, data: updated.find(m => m.id === id) };
}

/**
 * Reply to a contact message and mark as Responded
 */
export async function replyToContactMessage(id, responseText, respondedBy = 'Super Admin') {
  try {
    const res = await fetch(`/api/contact-messages/${id}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseText, respondedBy })
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        const current = getLocalMessages();
        const updated = current.map(m => m.id === id ? {
          ...m,
          status: 'Responded',
          responseSent: responseText,
          respondedAt: new Date().toISOString(),
          respondedBy
        } : m);
        saveLocalMessages(updated);
        return { success: true, message: 'Reply sent and recorded!' };
      }
    }
  } catch (err) {
    console.warn('API reply failed, saving locally:', err);
  }

  const current = getLocalMessages();
  const updated = current.map(m => m.id === id ? {
    ...m,
    status: 'Responded',
    responseSent: responseText,
    respondedAt: new Date().toISOString(),
    respondedBy
  } : m);
  saveLocalMessages(updated);
  return { success: true, message: 'Reply recorded successfully!' };
}

/**
 * Delete a single contact message
 */
export async function deleteContactMessage(id) {
  try {
    const res = await fetch(`/api/contact-messages/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const current = getLocalMessages();
      const updated = current.filter(m => m.id !== id);
      saveLocalMessages(updated);
      return { success: true };
    }
  } catch (err) {
    console.warn('API delete failed, removing locally:', err);
  }

  const current = getLocalMessages();
  const updated = current.filter(m => m.id !== id);
  saveLocalMessages(updated);
  return { success: true };
}

/**
 * Batch delete multiple contact messages
 */
export async function batchDeleteContactMessages(ids) {
  try {
    const res = await fetch('/api/contact-messages/batch-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids })
    });
    if (res.ok) {
      const current = getLocalMessages();
      const updated = current.filter(m => !ids.includes(m.id));
      saveLocalMessages(updated);
      return { success: true };
    }
  } catch (err) {
    console.warn('Batch delete API failed, removing locally:', err);
  }

  const current = getLocalMessages();
  const updated = current.filter(m => !ids.includes(m.id));
  saveLocalMessages(updated);
  return { success: true };
}

/* ========================================================================== */
/* NEWSLETTER SUBSCRIBERS OPERATIONS                                          */
/* ========================================================================== */

/**
 * Fetch all subscribers with optional filtering
 */
export async function getSubscribers(params = {}) {
  try {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);

    const url = `/api/subscribers${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        saveLocalSubscribers(json.data);
        return json.data;
      }
    }
  } catch (err) {
    console.warn('Could not fetch subscribers from server, using cache:', err);
  }

  let list = getLocalSubscribers();
  if (params.status && params.status !== 'all') {
    list = list.filter(s => s.status.toLowerCase() === params.status.toLowerCase());
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    list = list.filter(s =>
      (s.email && s.email.toLowerCase().includes(q)) ||
      (s.name && s.name.toLowerCase().includes(q)) ||
      (s.source && s.source.toLowerCase().includes(q))
    );
  }
  return list;
}

/**
 * Subscribe an email to newsletter
 */
export async function subscribeToNewsletter(data) {
  const email = (typeof data === 'string' ? data : data.email || '').trim().toLowerCase();
  const name = typeof data === 'object' && data.name ? data.name.trim() : '';
  const source = typeof data === 'object' && data.source ? data.source : 'Website Footer';
  const tags = typeof data === 'object' && Array.isArray(data.tags) ? data.tags : ['Newsletter', 'Campaign Broadcasts'];

  if (!email || !email.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  const payload = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    email,
    name,
    status: 'Active',
    source,
    tags,
    subscribedAt: new Date().toISOString()
  };

  try {
    const res = await fetch('/api/subscribers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        const current = getLocalSubscribers();
        const existingIdx = current.findIndex(s => s.email.toLowerCase() === email);
        let updated;
        if (existingIdx >= 0) {
          updated = current.map((s, idx) => idx === existingIdx ? { ...s, status: 'Active', subscribedAt: new Date().toISOString() } : s);
        } else {
          updated = [json.data || payload, ...current];
        }
        saveLocalSubscribers(updated);
        return {
          success: true,
          alreadySubscribed: json.alreadySubscribed,
          reactivated: json.reactivated,
          message: json.message || 'Subscribed successfully!',
          data: json.data || payload
        };
      }
    }
  } catch (err) {
    console.warn('API subscription failed, handling locally:', err);
  }

  const current = getLocalSubscribers();
  const existing = current.find(s => s.email.toLowerCase() === email);
  if (existing) {
    if (existing.status === 'Active') {
      return { success: true, alreadySubscribed: true, message: 'You are already subscribed to our updates!' };
    } else {
      const updated = current.map(s => s.email.toLowerCase() === email ? { ...s, status: 'Active', subscribedAt: new Date().toISOString() } : s);
      saveLocalSubscribers(updated);
      return { success: true, reactivated: true, message: 'Welcome back! Your subscription has been reactivated.' };
    }
  }

  const updated = [payload, ...current];
  saveLocalSubscribers(updated);
  return { success: true, message: 'Thank you for subscribing to our campaign intelligence newsletter!', data: payload };
}

/**
 * Update subscriber
 */
export async function updateSubscriber(id, updates) {
  try {
    const res = await fetch(`/api/subscribers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const current = getLocalSubscribers();
        const updated = current.map(s => s.id === id ? { ...s, ...json.data } : s);
        saveLocalSubscribers(updated);
        return { success: true, data: json.data };
      }
    }
  } catch (err) {
    console.warn('API subscriber update failed, updating locally:', err);
  }

  const current = getLocalSubscribers();
  const updated = current.map(s => s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s);
  saveLocalSubscribers(updated);
  return { success: true, data: updated.find(s => s.id === id) };
}

/**
 * Delete subscriber
 */
export async function deleteSubscriber(id) {
  try {
    const res = await fetch(`/api/subscribers/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const current = getLocalSubscribers();
      const updated = current.filter(s => s.id !== id);
      saveLocalSubscribers(updated);
      return { success: true };
    }
  } catch (err) {
    console.warn('API subscriber delete failed, removing locally:', err);
  }

  const current = getLocalSubscribers();
  const updated = current.filter(s => s.id !== id);
  saveLocalSubscribers(updated);
  return { success: true };
}

/* ========================================================================== */
/* CSV EXPORT UTILITIES                                                       */
/* ========================================================================== */

export function exportMessagesToCSV(messages) {
  const headers = ['ID', 'Full Name', 'Email Address', 'Phone Number', 'Subject', 'Status', 'Submitted Date & Time', 'Source', 'Message Content', 'Admin Notes', 'Response Sent'];
  const rows = messages.map(m => [
    `"${m.id || ''}"`,
    `"${(m.name || '').replace(/"/g, '""')}"`,
    `"${(m.email || '').replace(/"/g, '""')}"`,
    `"${(m.phone || '').replace(/"/g, '""')}"`,
    `"${(m.subject || '').replace(/"/g, '""')}"`,
    `"${m.status || 'New'}"`,
    `"${m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}"`,
    `"${(m.source || '').replace(/"/g, '""')}"`,
    `"${(m.message || '').replace(/"/g, '""')}"`,
    `"${(m.adminNotes || '').replace(/"/g, '""')}"`,
    `"${(m.responseSent || '').replace(/"/g, '""')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `Contact_Messages_Export_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportSubscribersToCSV(subscribers) {
  const headers = ['ID', 'Email Address', 'Subscriber Name', 'Status', 'Source', 'Tags', 'Subscribed Date & Time'];
  const rows = subscribers.map(s => [
    `"${s.id || ''}"`,
    `"${(s.email || '').replace(/"/g, '""')}"`,
    `"${(s.name || '').replace(/"/g, '""')}"`,
    `"${s.status || 'Active'}"`,
    `"${(s.source || '').replace(/"/g, '""')}"`,
    `"${(Array.isArray(s.tags) ? s.tags.join('; ') : '').replace(/"/g, '""')}"`,
    `"${s.subscribedAt ? new Date(s.subscribedAt).toLocaleString() : ''}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `Newsletter_Subscribers_Export_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
