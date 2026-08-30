import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  Mail,
  Download,
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Send,
  Calendar,
  Sparkles,
  ArrowUpDown,
  Tag,
  Share2
} from 'lucide-react';
import {
  getSubscribers,
  subscribeToNewsletter,
  updateSubscriber,
  deleteSubscriber,
  exportSubscribersToCSV
} from '../../services/contactAndSubscriptionService.js';

export function SubscribersManagement() {
  const [subscribers, setSubscribers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'email'

  // Modals & Actions
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSubscriber, setEditingSubscriber] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Add Form State
  const [addForm, setAddForm] = useState({
    email: '',
    name: '',
    source: 'Super Admin Manual Entry',
    tags: 'Newsletter, Campaign Intel'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Load Data
  const loadData = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    try {
      const data = await getSubscribers();
      setSubscribers(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
      if (showRefreshIndicator) setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleSync = () => loadData();
    window.addEventListener('campaign_os_subscribers_updated', handleSync);
    return () => window.removeEventListener('campaign_os_subscribers_updated', handleSync);
  }, []);

  // Filtered & Sorted
  const filteredSubscribers = useMemo(() => {
    return subscribers
      .filter((sub) => {
        if (statusFilter !== 'all' && sub.status.toLowerCase() !== statusFilter.toLowerCase()) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchEmail = sub.email && sub.email.toLowerCase().includes(q);
          const matchName = sub.name && sub.name.toLowerCase().includes(q);
          const matchSource = sub.source && sub.source.toLowerCase().includes(q);
          if (!matchEmail && !matchName && !matchSource) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.subscribedAt || b.createdAt) - new Date(a.subscribedAt || a.createdAt);
        if (sortBy === 'oldest') return new Date(a.subscribedAt || a.createdAt) - new Date(b.subscribedAt || b.createdAt);
        if (sortBy === 'email') return (a.email || '').localeCompare(b.email || '');
        return 0;
      });
  }, [subscribers, statusFilter, searchQuery, sortBy]);

  // Pagination
  const totalItems = filteredSubscribers.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedSubscribers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSubscribers.slice(start, start + pageSize);
  }, [filteredSubscribers, currentPage, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Metric counts
  const totalCount = subscribers.length;
  const activeCount = subscribers.filter((s) => s.status === 'Active').length;
  const unsubscribedCount = subscribers.filter((s) => s.status === 'Unsubscribed').length;

  // Toggle status
  const handleToggleStatus = async (sub) => {
    const newStatus = sub.status === 'Active' ? 'Unsubscribed' : 'Active';
    try {
      const res = await updateSubscriber(sub.id, { status: newStatus });
      if (res.success) {
        setSubscribers((prev) =>
          prev.map((s) => (s.id === sub.id ? { ...s, status: newStatus } : s))
        );
        showToast(`Subscriber marked as ${newStatus}`);
      }
    } catch (e) {
      showToast('Failed to update subscriber status', 'error');
    }
  };

  // Delete
  const handleDelete = async (id) => {
    try {
      const res = await deleteSubscriber(id);
      if (res.success) {
        setSubscribers((prev) => prev.filter((s) => s.id !== id));
        showToast('Subscriber removed from list');
      }
    } catch (e) {
      showToast('Failed to delete subscriber', 'error');
    } finally {
      setDeleteConfirmId(null);
    }
  };

  // Add Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.email || !addForm.email.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      const tagsArray = addForm.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await subscribeToNewsletter({
        email: addForm.email,
        name: addForm.name,
        source: addForm.source,
        tags: tagsArray.length ? tagsArray : ['Newsletter']
      });

      if (res.success) {
        showToast(res.message || 'Subscriber added successfully!');
        setShowAddModal(false);
        setAddForm({
          email: '',
          name: '',
          source: 'Super Admin Manual Entry',
          tags: 'Newsletter, Campaign Intel'
        });
        loadData();
      } else {
        showToast(res.error || 'Failed to add subscriber', 'error');
      }
    } catch (e) {
      showToast('Failed to add subscriber', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingSubscriber) return;
    try {
      const res = await updateSubscriber(editingSubscriber.id, {
        name: editingSubscriber.name,
        status: editingSubscriber.status,
        tags: Array.isArray(editingSubscriber.tags)
          ? editingSubscriber.tags
          : editingSubscriber.tags.split(',').map((t) => t.trim())
      });
      if (res.success) {
        setSubscribers((prev) =>
          prev.map((s) => (s.id === editingSubscriber.id ? { ...s, ...res.data } : s))
        );
        showToast('Subscriber details updated.');
        setEditingSubscriber(null);
      }
    } catch (e) {
      showToast('Failed to update subscriber', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between shadow-md transition-all animate-in fade-in duration-200 ${
            toast.type === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-800'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            )}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl border border-purple-100">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 flex items-center space-x-2">
                <span>Newsletter & Email Subscribers</span>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full uppercase tracking-wider">
                  {activeCount} Active
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Subscribers captured via public landing page newsletter form, footer subscriptions, and campaign broadcast lists.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
            title="Refresh database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-purple-600' : ''}`} />
            <span className="hidden sm:inline">Sync DB</span>
          </button>

          <button
            onClick={() => exportSubscribersToCSV(filteredSubscribers)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
            title="Export CSV (Mailchimp / SendGrid compatible)"
          >
            <Download className="w-3.5 h-3.5 text-purple-300" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subscriber</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div
          onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-purple-50/70 border-purple-300 ring-2 ring-purple-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Subscriptions</span>
            <Users className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{totalCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">All time records</div>
        </div>

        <div
          onClick={() => { setStatusFilter('Active'); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'Active'
              ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Active Subscribers</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2">{activeCount}</div>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">Ready for campaign emails</div>
        </div>

        <div
          onClick={() => { setStatusFilter('Unsubscribed'); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'Unsubscribed'
              ? 'bg-slate-100 border-slate-400 ring-2 ring-slate-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Unsubscribed</span>
            <UserX className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl font-black text-slate-600 mt-2">{unsubscribedCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Opted out / Inactive</div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Deliverability</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {totalCount > 0 ? `${Math.round((activeCount / totalCount) * 100)}%` : '100%'}
          </div>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">High sender reputation</div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search subscribers by email, name, or channel source..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-purple-500 focus:bg-white outline-hidden transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            <div className="flex items-center space-x-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent font-bold text-slate-700 outline-hidden cursor-pointer"
              >
                <option value="all">All Subscribers ({totalCount})</option>
                <option value="Active">Active ({activeCount})</option>
                <option value="Unsubscribed">Unsubscribed ({unsubscribedCount})</option>
              </select>
            </div>

            <div className="flex items-center space-x-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent font-bold text-slate-700 outline-hidden cursor-pointer"
              >
                <option value="newest">Newest Subscribed</option>
                <option value="oldest">Oldest First</option>
                <option value="email">Email (A-Z)</option>
              </select>
            </div>

            <div className="flex items-center space-x-1 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold">Show:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-transparent font-bold text-slate-700 outline-hidden cursor-pointer"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* SUBSCRIBERS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-600" />
            <p className="text-xs font-bold">Loading subscribers list...</p>
          </div>
        ) : paginatedSubscribers.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <Mail className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-800 text-sm">No Subscribers Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'all'
                ? 'No subscriber records match your current filter.'
                : 'No subscribers captured yet. When visitors sign up using the website newsletter form, they will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3.5 px-4">Email Address</th>
                  <th className="py-3.5 px-4">Subscriber Name</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Interest Tags</th>
                  <th className="py-3.5 px-4">Source Channel</th>
                  <th className="py-3.5 px-4">Subscribed Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedSubscribers.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Email */}
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div className="flex items-center space-x-2">
                        <Mail className="w-3.5 h-3.5 text-purple-600" />
                        <a href={`mailto:${sub.email}`} className="hover:text-purple-600 hover:underline">
                          {sub.email}
                        </a>
                      </div>
                    </td>

                    {/* Name */}
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {sub.name || <span className="text-slate-400 italic">Not provided</span>}
                    </td>

                    {/* Status with 1-click Toggle */}
                    <td className="py-3.5 px-4">
                      {sub.status === 'Active' ? (
                        <button
                          onClick={() => handleToggleStatus(sub)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-full text-[11px] font-bold transition-colors cursor-pointer"
                          title="Click to unsubscribe"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                          <span>Active</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleStatus(sub)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-[11px] font-bold transition-colors cursor-pointer"
                          title="Click to reactivate"
                        >
                          <span>Unsubscribed</span>
                        </button>
                      )}
                    </td>

                    {/* Tags */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {Array.isArray(sub.tags) && sub.tags.length > 0 ? (
                          sub.tags.map((t, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-[10px] font-medium border border-purple-100"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </div>
                    </td>

                    {/* Source */}
                    <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                      <span className="px-2 py-0.5 bg-slate-100 rounded font-medium">
                        {sub.source || 'Website Footer'}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>
                          {sub.subscribedAt
                            ? new Date(sub.subscribedAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })
                            : '—'}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() =>
                            setEditingSubscriber({
                              ...sub,
                              tags: Array.isArray(sub.tags) ? sub.tags.join(', ') : sub.tags || ''
                            })
                          }
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                          title="Edit Subscriber"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => setDeleteConfirmId(sub.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Subscriber"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION CONTROLS */}
        {totalItems > 0 && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-900">{(currentPage - 1) * pageSize + 1}</span> to{' '}
              <span className="font-bold text-slate-900">{Math.min(currentPage * pageSize, totalItems)}</span> of{' '}
              <span className="font-bold text-slate-900">{totalItems}</span> subscribers
            </div>

            <div className="flex items-center space-x-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: Math.min(totalPages, 5) }).map((_, idx) => {
                let pageNum = idx + 1;
                if (totalPages > 5 && currentPage > 3) {
                  pageNum = currentPage - 3 + idx;
                  if (pageNum > totalPages) pageNum = totalPages - (4 - idx);
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                      currentPage === pageNum
                        ? 'bg-purple-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ADD SUBSCRIBER MODAL                                                      */}
      {/* ========================================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-purple-400" />
                <h2 className="text-base font-black">Add Email Subscriber</h2>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="subscriber@example.com"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-purple-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Subscriber Full Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Chandra"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-purple-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Source / Channel</label>
                <select
                  value={addForm.source}
                  onChange={(e) => setAddForm({ ...addForm, source: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden"
                >
                  <option value="Super Admin Manual Entry">Super Admin Manual Entry</option>
                  <option value="Website Footer">Website Footer</option>
                  <option value="Landing Hero Banner">Landing Hero Banner</option>
                  <option value="Campaign Event Signup">Campaign Event Signup</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Interest Tags (Comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Weekly Intel, Electoral Trends"
                  value={addForm.tags}
                  onChange={(e) => setAddForm({ ...addForm, tags: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-purple-500 outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : 'Add Subscriber'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT SUBSCRIBER MODAL                                                     */}
      {/* ========================================================================= */}
      {editingSubscriber && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-purple-400" />
                <h2 className="text-base font-black">Edit Subscriber</h2>
              </div>
              <button onClick={() => setEditingSubscriber(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={editingSubscriber.email}
                  className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-600 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Subscriber Full Name</label>
                <input
                  type="text"
                  value={editingSubscriber.name || ''}
                  onChange={(e) => setEditingSubscriber({ ...editingSubscriber, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-purple-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Subscription Status</label>
                <select
                  value={editingSubscriber.status}
                  onChange={(e) => setEditingSubscriber({ ...editingSubscriber, status: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden"
                >
                  <option value="Active">Active</option>
                  <option value="Unsubscribed">Unsubscribed</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Interest Tags (Comma-separated)</label>
                <input
                  type="text"
                  value={editingSubscriber.tags || ''}
                  onChange={(e) => setEditingSubscriber({ ...editingSubscriber, tags: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-purple-500 outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSubscriber(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION MODAL                                                 */}
      {/* ========================================================================= */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Remove Subscriber?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete this subscriber from your campaign mailing list?
              </p>
            </div>
            <div className="flex justify-center space-x-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
