import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Search,
  Filter,
  Mail,
  Phone,
  Clock,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  Reply,
  Download,
  Plus,
  RefreshCw,
  MoreVertical,
  Calendar,
  User,
  Shield,
  Send,
  X,
  FileText,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Inbox,
  ArrowUpDown,
  Tag,
  Check
} from 'lucide-react';
import {
  getContactMessages,
  submitContactMessage,
  updateContactMessage,
  replyToContactMessage,
  deleteContactMessage,
  batchDeleteContactMessages,
  exportMessagesToCSV
} from '../../services/contactAndSubscriptionService.js';

export function ContactMessagesManagement() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'name'

  // Selection & Batch
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals
  const [viewModalMessage, setViewModalMessage] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [isBatchDeleting, setIsBatchDeleting] = useState(false);

  // Quick Reply / Note in View Modal
  const [replyText, setReplyText] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Add Message Form State
  const [addForm, setAddForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Constituency Campaign Inquiry',
    message: '',
    status: 'New',
    adminNotes: '',
    source: 'Manual War Room Entry'
  });
  const [isAddingMessage, setIsAddingMessage] = useState(false);

  // Toast / Feedback
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Fetch messages
  const loadData = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    try {
      const data = await getContactMessages();
      setMessages(data);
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
    window.addEventListener('campaign_os_messages_updated', handleSync);
    return () => window.removeEventListener('campaign_os_messages_updated', handleSync);
  }, []);

  // Filtered & Sorted list
  const filteredMessages = useMemo(() => {
    return messages
      .filter((msg) => {
        // Status filter
        if (statusFilter !== 'all' && msg.status.toLowerCase() !== statusFilter.toLowerCase()) {
          return false;
        }
        // Source filter
        if (sourceFilter !== 'all' && msg.source !== sourceFilter) {
          return false;
        }
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = msg.name && msg.name.toLowerCase().includes(q);
          const matchEmail = msg.email && msg.email.toLowerCase().includes(q);
          const matchPhone = msg.phone && msg.phone.toLowerCase().includes(q);
          const matchMsg = msg.message && msg.message.toLowerCase().includes(q);
          const matchSub = msg.subject && msg.subject.toLowerCase().includes(q);
          if (!matchName && !matchEmail && !matchPhone && !matchMsg && !matchSub) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
        if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
        if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
        return 0;
      });
  }, [messages, statusFilter, sourceFilter, searchQuery, sortBy]);

  // Pagination calculation
  const totalItems = filteredMessages.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedMessages = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMessages.slice(start, start + pageSize);
  }, [filteredMessages, currentPage, pageSize]);

  // Adjust page if out of bounds
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Counts for KPI summary
  const totalCount = messages.length;
  const newCount = messages.filter((m) => m.status === 'New').length;
  const inProgressCount = messages.filter((m) => m.status === 'In Progress').length;
  const respondedCount = messages.filter((m) => m.status === 'Responded').length;
  const archivedCount = messages.filter((m) => m.status === 'Archived').length;

  // Status badge styling helper
  const getStatusBadge = (status) => {
    switch (status) {
      case 'New':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-blue-100 text-blue-800 rounded-full text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
            <span>New Inquiry</span>
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-purple-100 text-purple-800 rounded-full text-[11px] font-bold">
            <Clock className="w-3 h-3 text-purple-600" />
            <span>In Progress</span>
          </span>
        );
      case 'Responded':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-[11px] font-bold">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Responded</span>
          </span>
        );
      case 'Archived':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-[11px] font-bold">
            <span>Archived</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-800 rounded text-xs">
            {status}
          </span>
        );
    }
  };

  // Status change handler
  const handleStatusChange = async (msgId, newStatus) => {
    try {
      const res = await updateContactMessage(msgId, { status: newStatus });
      if (res.success) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, status: newStatus, updatedAt: new Date().toISOString() } : m))
        );
        if (viewModalMessage && viewModalMessage.id === msgId) {
          setViewModalMessage((prev) => ({ ...prev, status: newStatus }));
        }
        showToast(`Message marked as ${newStatus}`);
      }
    } catch (e) {
      showToast('Failed to update status', 'error');
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    try {
      const res = await deleteContactMessage(id);
      if (res.success) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
        setSelectedIds((prev) => prev.filter((i) => i !== id));
        if (viewModalMessage && viewModalMessage.id === id) {
          setViewModalMessage(null);
        }
        showToast('Message deleted successfully');
      }
    } catch (e) {
      showToast('Failed to delete message', 'error');
    } finally {
      setDeleteConfirmId(null);
    }
  };

  // Handle batch delete
  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsBatchDeleting(true);
    try {
      const res = await batchDeleteContactMessages(selectedIds);
      if (res.success) {
        setMessages((prev) => prev.filter((m) => !selectedIds.includes(m.id)));
        setSelectedIds([]);
        showToast(`${selectedIds.length} messages deleted`);
      }
    } catch (e) {
      showToast('Batch delete failed', 'error');
    } finally {
      setIsBatchDeleting(false);
    }
  };

  // Select all on current page
  const handleSelectAllPage = (e) => {
    if (e.target.checked) {
      const pageIds = paginatedMessages.map((m) => m.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      const pageIds = paginatedMessages.map((m) => m.id);
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    }
  };

  const isAllPageSelected =
    paginatedMessages.length > 0 && paginatedMessages.every((m) => selectedIds.includes(m.id));

  // Open view modal
  const handleOpenViewModal = (msg) => {
    setViewModalMessage(msg);
    setReplyText(msg.responseSent || '');
    setInternalNote(msg.adminNotes || '');
  };

  // Save reply
  const handleSendReply = async () => {
    if (!viewModalMessage || !replyText.trim()) return;
    setIsSendingReply(true);
    try {
      const res = await replyToContactMessage(viewModalMessage.id, replyText.trim(), 'Super Admin');
      if (res.success) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === viewModalMessage.id
              ? {
                  ...m,
                  status: 'Responded',
                  responseSent: replyText.trim(),
                  respondedAt: new Date().toISOString(),
                  respondedBy: 'Super Admin'
                }
              : m
          )
        );
        setViewModalMessage((prev) => ({
          ...prev,
          status: 'Responded',
          responseSent: replyText.trim(),
          respondedAt: new Date().toISOString(),
          respondedBy: 'Super Admin'
        }));
        showToast('Reply recorded and message marked as Responded!');
      }
    } catch (e) {
      showToast('Failed to record reply', 'error');
    } finally {
      setIsSendingReply(false);
    }
  };

  // Save internal admin note
  const handleSaveNote = async () => {
    if (!viewModalMessage) return;
    setIsSavingNote(true);
    try {
      const res = await updateContactMessage(viewModalMessage.id, { adminNotes: internalNote });
      if (res.success) {
        setMessages((prev) =>
          prev.map((m) => (m.id === viewModalMessage.id ? { ...m, adminNotes: internalNote } : m))
        );
        setViewModalMessage((prev) => ({ ...prev, adminNotes: internalNote }));
        showToast('Internal note saved.');
      }
    } catch (e) {
      showToast('Failed to save note', 'error');
    } finally {
      setIsSavingNote(false);
    }
  };

  // Handle add manual message
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.name || !addForm.email || !addForm.message) {
      showToast('Please fill in Name, Email, and Message.', 'error');
      return;
    }
    setIsAddingMessage(true);
    try {
      const res = await submitContactMessage(addForm);
      if (res.success) {
        setMessages((prev) => [res.data, ...prev]);
        setShowAddModal(false);
        setAddForm({
          name: '',
          email: '',
          phone: '',
          subject: 'Constituency Campaign Inquiry',
          message: '',
          status: 'New',
          adminNotes: '',
          source: 'Manual War Room Entry'
        });
        showToast('Contact message logged successfully!');
      }
    } catch (e) {
      showToast('Failed to log message', 'error');
    } finally {
      setIsAddingMessage(false);
    }
  };

  // Relative timestamp formatter
  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hr ago`;
    const days = Math.floor(diffSec / 86400);
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Toast Banner */}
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

      {/* HEADER & ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 flex items-center space-x-2">
                <span>Incoming Contact Messages</span>
                {newCount > 0 && (
                  <span className="px-2 py-0.5 bg-rose-500 text-white text-[10px] font-black rounded-full uppercase tracking-wider">
                    {newCount} New
                  </span>
                )}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time submissions from the public Contact Us form, citizen inquiries, and campaign strategy consultations.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
            title="Refresh from Database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span className="hidden sm:inline">Sync DB</span>
          </button>

          <button
            onClick={() => exportMessagesToCSV(filteredMessages)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
            title="Export to CSV Spreadsheet"
          >
            <Download className="w-3.5 h-3.5 text-blue-300" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Inquiry</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div
          onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-blue-50/70 border-blue-300 ring-2 ring-blue-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Received</span>
            <Inbox className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{totalCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">All incoming channels</div>
        </div>

        <div
          onClick={() => { setStatusFilter('New'); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'New'
              ? 'bg-blue-50/70 border-blue-400 ring-2 ring-blue-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">New Inquiries</span>
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping"></span>
          </div>
          <div className="text-2xl font-black text-blue-700 mt-2">{newCount}</div>
          <div className="text-[10px] text-blue-600 font-medium mt-0.5">Requires review / call</div>
        </div>

        <div
          onClick={() => { setStatusFilter('In Progress'); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'In Progress'
              ? 'bg-purple-50/70 border-purple-300 ring-2 ring-purple-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">In Progress</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700 mt-2">{inProgressCount}</div>
          <div className="text-[10px] text-purple-600 font-medium mt-0.5">Scheduled demo / follow-up</div>
        </div>

        <div
          onClick={() => { setStatusFilter('Responded'); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'Responded'
              ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Responded</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2">{respondedCount}</div>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">Resolved by War Room</div>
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
              placeholder="Search by name, email, phone, keyword, or subject..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden transition-all"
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

          {/* Filter Dropdowns */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            {/* Status Filter */}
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
                <option value="all">All Statuses ({totalCount})</option>
                <option value="New">New ({newCount})</option>
                <option value="In Progress">In Progress ({inProgressCount})</option>
                <option value="Responded">Responded ({respondedCount})</option>
                <option value="Archived">Archived ({archivedCount})</option>
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center space-x-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent font-bold text-slate-700 outline-hidden cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="name">Sender Name (A-Z)</option>
              </select>
            </div>

            {/* Page Size */}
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

        {/* Batch Action Bar if items selected */}
        {selectedIds.length > 0 && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-xs animate-in fade-in duration-150">
            <span className="font-bold text-blue-900">
              {selectedIds.length} message{selectedIds.length > 1 ? 's' : ''} selected
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => {
                  selectedIds.forEach((id) => handleStatusChange(id, 'Responded'));
                  setSelectedIds([]);
                }}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors cursor-pointer"
              >
                Mark as Responded
              </button>
              <button
                onClick={() => {
                  selectedIds.forEach((id) => handleStatusChange(id, 'Archived'));
                  setSelectedIds([]);
                }}
                className="px-2.5 py-1 bg-slate-600 hover:bg-slate-700 text-white font-bold rounded-lg transition-colors cursor-pointer"
              >
                Archive
              </button>
              <button
                onClick={handleBatchDelete}
                disabled={isBatchDeleting}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected</span>
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 text-slate-600 hover:text-slate-900 font-bold"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MESSAGES DATA TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
            <p className="text-xs font-bold">Loading contact messages from database...</p>
          </div>
        ) : paginatedMessages.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-800 text-sm">No Messages Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'all'
                ? 'No contact submissions match your current search or filter criteria.'
                : 'No contact submissions received yet. When visitors fill out the website Contact Us form, they will appear here automatically.'}
            </p>
            {(searchQuery || statusFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3.5 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={isAllPageSelected}
                      onChange={handleSelectAllPage}
                      className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4">Sender Details</th>
                  <th className="py-3.5 px-4">Subject & Message</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Submitted Date & Time</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedMessages.map((msg) => {
                  const isSelected = selectedIds.includes(msg.id);
                  return (
                    <tr
                      key={msg.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        msg.status === 'New' ? 'bg-blue-50/30 font-medium' : ''
                      } ${isSelected ? 'bg-blue-50/60' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIds((prev) => [...prev, msg.id]);
                            } else {
                              setSelectedIds((prev) => prev.filter((id) => id !== msg.id));
                            }
                          }}
                          className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>

                      {/* Sender Info */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                            <span>{msg.name}</span>
                            {msg.status === 'New' && (
                              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                            )}
                          </div>
                          <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                            <a
                              href={`mailto:${msg.email}`}
                              className="text-blue-600 hover:underline flex items-center space-x-1"
                              title="Send direct email"
                            >
                              <Mail className="w-3 h-3" />
                              <span>{msg.email}</span>
                            </a>
                          </div>
                          {msg.phone ? (
                            <div className="flex items-center space-x-1 text-[11px] text-slate-600">
                              <Phone className="w-3 h-3 text-emerald-600" />
                              <a href={`tel:${msg.phone}`} className="hover:underline">
                                {msg.phone}
                              </a>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">No phone provided</span>
                          )}
                        </div>
                      </td>

                      {/* Message preview */}
                      <td className="py-3.5 px-4 max-w-xs md:max-w-md">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 line-clamp-1">
                            {msg.subject || 'Campaign Inquiry'}
                          </div>
                          <p className="text-slate-600 text-[11px] line-clamp-2 leading-relaxed">
                            {msg.message}
                          </p>
                          <div className="flex items-center space-x-2 pt-0.5">
                            <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-semibold">
                              {msg.source || 'Website Form'}
                            </span>
                            {msg.adminNotes && (
                              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[9px] font-bold flex items-center space-x-0.5">
                                <FileText className="w-2.5 h-2.5" />
                                <span>Note Attached</span>
                              </span>
                            )}
                            {msg.responseSent && (
                              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[9px] font-bold flex items-center space-x-0.5">
                                <Reply className="w-2.5 h-2.5" />
                                <span>Replied</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Status with 1-click dropdown */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          <div>{getStatusBadge(msg.status)}</div>
                          <select
                            value={msg.status}
                            onChange={(e) => handleStatusChange(msg.id, e.target.value)}
                            className="text-[10px] font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 outline-hidden cursor-pointer"
                          >
                            <option value="New">Set: New</option>
                            <option value="In Progress">Set: In Progress</option>
                            <option value="Responded">Set: Responded</option>
                            <option value="Archived">Set: Archived</option>
                          </select>
                        </div>
                      </td>

                      {/* Timestamp */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-800 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{formatTimeAgo(msg.createdAt)}</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {msg.createdAt
                              ? new Date(msg.createdAt).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : '—'}
                          </div>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-1.5">
                          <button
                            onClick={() => handleOpenViewModal(msg)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-bold transition-colors flex items-center space-x-1 cursor-pointer"
                            title="View Full Message & Reply"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">View</span>
                          </button>

                          <button
                            onClick={() => setDeleteConfirmId(msg.id)}
                            className="p-1.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                            title="Delete Message"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
              <span className="font-bold text-slate-900">{totalItems}</span> submissions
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
                        ? 'bg-blue-600 text-white'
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
      {/* VIEW & REPLY MODAL                                                        */}
      {/* ========================================================================= */}
      {viewModalMessage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 space-y-0">
            {/* Modal Header */}
            <div className="p-6 bg-slate-900 text-white flex justify-between items-start">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 bg-blue-500/30 text-blue-300 border border-blue-400/30 rounded-full text-[10px] font-black uppercase">
                    Inquiry Details
                  </span>
                  <span className="text-xs text-slate-400">ID: {viewModalMessage.id}</span>
                </div>
                <h2 className="text-lg font-black text-white">{viewModalMessage.subject || 'Campaign Inquiry'}</h2>
              </div>
              <button
                onClick={() => setViewModalMessage(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs max-h-[75vh] overflow-y-auto">
              {/* Sender Details Card */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Full Name</span>
                  <div className="text-sm font-black text-slate-900 mt-0.5 flex items-center space-x-1.5">
                    <User className="w-4 h-4 text-blue-600" />
                    <span>{viewModalMessage.name}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</span>
                  <div className="text-xs font-bold text-blue-600 mt-0.5 flex items-center space-x-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <a href={`mailto:${viewModalMessage.email}`} className="hover:underline">
                      {viewModalMessage.email}
                    </a>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Phone Number</span>
                  <div className="text-xs font-bold text-slate-800 mt-0.5 flex items-center space-x-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    {viewModalMessage.phone ? (
                      <a href={`tel:${viewModalMessage.phone}`} className="hover:underline">
                        {viewModalMessage.phone}
                      </a>
                    ) : (
                      <span className="text-slate-400 font-normal">Optional (Not provided)</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Submitted Date & Time</span>
                  <div className="text-xs font-bold text-slate-800 mt-0.5 flex items-center space-x-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      {viewModalMessage.createdAt
                        ? new Date(viewModalMessage.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Selector in Modal */}
              <div className="flex items-center justify-between p-3 bg-blue-50/60 border border-blue-200 rounded-xl">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-700">Current Status:</span>
                  <div>{getStatusBadge(viewModalMessage.status)}</div>
                </div>
                <div className="flex items-center space-x-1.5">
                  {['New', 'In Progress', 'Responded', 'Archived'].map((st) => (
                    <button
                      key={st}
                      onClick={() => handleStatusChange(viewModalMessage.id, st)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                        viewModalMessage.status === st
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full Message Body */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                  Original Inquiry Message
                </label>
                <div className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-800 text-xs leading-relaxed whitespace-pre-wrap font-mono shadow-xs">
                  {viewModalMessage.message}
                </div>
              </div>

              {/* Super Admin Quick Reply Composer */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <Reply className="w-4 h-4 text-blue-600" />
                    <span>Send Response / War Room Reply</span>
                  </label>
                  {viewModalMessage.respondedAt && (
                    <span className="text-[10px] text-emerald-700 font-bold">
                      Last replied on {new Date(viewModalMessage.respondedAt).toLocaleDateString()} by{' '}
                      {viewModalMessage.respondedBy || 'Super Admin'}
                    </span>
                  )}
                </div>

                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type official response / dispatch notes to record for this inquiry..."
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                />

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <a
                      href={`mailto:${viewModalMessage.email}?subject=Re: ${encodeURIComponent(
                        viewModalMessage.subject || 'Campaign Inquiry'
                      )}&body=${encodeURIComponent(replyText)}`}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg transition-colors flex items-center space-x-1"
                      title="Open default email client"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Mail Client</span>
                    </a>
                  </div>

                  <button
                    onClick={handleSendReply}
                    disabled={isSendingReply || !replyText.trim()}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingReply ? 'Recording...' : 'Record Reply & Mark Responded'}</span>
                  </button>
                </div>
              </div>

              {/* Internal War Room Notes */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-700 flex items-center space-x-1.5">
                    <FileText className="w-4 h-4 text-amber-600" />
                    <span>Internal War Room Admin Notes</span>
                  </label>
                  <button
                    onClick={handleSaveNote}
                    disabled={isSavingNote}
                    className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg transition-colors"
                  >
                    {isSavingNote ? 'Saving...' : 'Save Note'}
                  </button>
                </div>
                <input
                  type="text"
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  placeholder="e.g. Assigned to West UP coordinator Rajesh, follow-up call booked."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <button
                onClick={() => {
                  setDeleteConfirmId(viewModalMessage.id);
                }}
                className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 font-bold rounded-lg transition-colors flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Message</span>
              </button>

              <button
                onClick={() => setViewModalMessage(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LOG INQUIRY MODAL (MANUAL SUPER ADMIN ADD)                                 */}
      {/* ========================================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-blue-400" />
                <h2 className="text-base font-black">Log Incoming Message / Lead</h2>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sunil Deshpande"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="sunil@example.com"
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Subject / Inquiry Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Constituency Campaign Inquiry"
                  value={addForm.subject}
                  onChange={(e) => setAddForm({ ...addForm, subject: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Message Content *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Details of the request or inquiry..."
                  value={addForm.message}
                  onChange={(e) => setAddForm({ ...addForm, message: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Status</label>
                  <select
                    value={addForm.status}
                    onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden"
                  >
                    <option value="New">New</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Responded">Responded</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Inquiry Source</label>
                  <select
                    value={addForm.source}
                    onChange={(e) => setAddForm({ ...addForm, source: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden"
                  >
                    <option value="Manual War Room Entry">Manual War Room Entry</option>
                    <option value="Phone Call Inquiry">Phone Call Inquiry</option>
                    <option value="In-Person Constituency Visit">In-Person Constituency Visit</option>
                    <option value="WhatsApp Channel">WhatsApp Channel</option>
                  </select>
                </div>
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
                  disabled={isAddingMessage}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  {isAddingMessage ? 'Saving...' : 'Save & Log Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION DIALOG                                                */}
      {/* ========================================================================= */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Delete Contact Message?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete this message record? This action cannot be undone.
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
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
