import React, { useState, useEffect } from 'react';
import {
  Newspaper,
  Plus,
  Search,
  Edit3,
  Trash2,
  Check,
  X,
  ExternalLink,
  Sparkles,
  RefreshCw,
  AlertCircle,
  ArrowUpDown
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { CloudinaryImageUploader } from '../../common/CloudinaryImageUploader.jsx';

export function MediaPartnersCMS() {
  const { user } = useAuth();
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);

  // Form State for Media Partner (includes description field)
  const [formData, setFormData] = useState({
    id: '',
    partnerName: '',
    logoUrl: '',
    cloudinaryPublicId: '',
    websiteUrl: '',
    description: '',
    displayOrder: 1,
    status: 'active'
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const getAuthToken = () => {
    return localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
  };

  const fetchMediaPartners = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      const res = await fetch('/api/admin/media-partners', {
        headers: {
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setPartners(json.data);
        } else {
          setError(json.error || 'Failed to load media partners');
        }
      } else {
        setError(`Server error (${res.status}) loading media partners`);
      }
    } catch (err) {
      console.error('Error fetching media partners:', err);
      setError('Network error connecting to PostgreSQL server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMediaPartners();
  }, []);

  const handleOpenAdd = () => {
    setEditingItem(null);
    const maxOrder = partners.reduce((max, item) => Math.max(max, item.displayOrder || 0), 0);
    setFormData({
      id: '',
      partnerName: '',
      logoUrl: '',
      cloudinaryPublicId: '',
      websiteUrl: '',
      description: '',
      displayOrder: maxOrder + 1,
      status: 'active'
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      id: item.id,
      partnerName: item.partnerName || item.name || '',
      logoUrl: item.logoUrl || '',
      cloudinaryPublicId: item.cloudinaryPublicId || '',
      websiteUrl: item.websiteUrl || '',
      description: item.description || '',
      displayOrder: item.displayOrder || 1,
      status: item.status === 'active' || item.isActive ? 'active' : 'inactive'
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = formData.partnerName.trim();
    const cleanLogo = formData.logoUrl.trim();

    if (!cleanName) {
      setFormError('Partner Name is required.');
      return;
    }
    if (!cleanLogo) {
      setFormError('Partner Logo image is required.');
      return;
    }

    setSaving(true);
    try {
      const token = getAuthToken();
      const payload = {
        id: formData.id || undefined,
        partnerName: cleanName,
        logoUrl: cleanLogo,
        cloudinaryPublicId: formData.cloudinaryPublicId || null,
        websiteUrl: formData.websiteUrl.trim(),
        description: formData.description.trim(),
        displayOrder: parseInt(formData.displayOrder || 1, 10),
        status: formData.status
      };

      const url = editingItem ? `/api/admin/media-partners/${formData.id}` : '/api/admin/media-partners';
      const method = editingItem ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const json = await res.json();
      if (res.ok && json.success) {
        triggerToast(editingItem ? 'Media Partner updated successfully.' : 'New Media Partner added to PostgreSQL database.');
        setIsModalOpen(false);
        fetchMediaPartners();
        window.dispatchEvent(new CustomEvent('campaign_os_media_partners_updated'));
      } else {
        setFormError(json.error || 'Failed to save media partner.');
      }
    } catch (err) {
      console.error('Save media partner error:', err);
      setFormError('Network failure saving media partner.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    const currentActive = item.status === 'active' || item.isActive;
    const newStatus = currentActive ? 'inactive' : 'active';

    try {
      const token = getAuthToken();
      const res = await fetch(`/api/admin/media-partners/${item.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status: newStatus })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        triggerToast(`Media Partner status changed to ${newStatus}`);
        fetchMediaPartners();
        window.dispatchEvent(new CustomEvent('campaign_os_media_partners_updated'));
      } else {
        triggerToast(json.error || 'Failed to update status.');
      }
    } catch (err) {
      triggerToast('Error updating status');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmItem) return;
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/admin/media-partners/${deleteConfirmItem.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        }
      });
      const json = await res.json();
      if (res.ok && json.success) {
        triggerToast('Media partner deleted from database.');
        setDeleteConfirmItem(null);
        fetchMediaPartners();
        window.dispatchEvent(new CustomEvent('campaign_os_media_partners_updated'));
      } else {
        triggerToast(json.error || 'Failed to delete partner.');
      }
    } catch (err) {
      triggerToast('Network error deleting media partner.');
    }
  };

  // Filtered List
  const filteredPartners = partners.filter(item => {
    const pName = (item.partnerName || item.name || '').toLowerCase();
    const desc = (item.description || '').toLowerCase();
    const matchesSearch = pName.includes(searchQuery.toLowerCase()) || desc.includes(searchQuery.toLowerCase());
    const isAct = item.status === 'active' || item.isActive;
    let matchesStatus = true;
    if (statusFilter === 'Active') matchesStatus = isAct;
    if (statusFilter === 'Inactive') matchesStatus = !isAct;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 text-xs font-bold flex items-center space-x-2 animate-in fade-in slide-in-from-bottom-5">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Section Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200/60 rounded-full text-[10px] font-black uppercase tracking-wider">
            <Newspaper className="w-3.5 h-3.5" />
            <span>Media Partners CMS • Press Coverage & Publications</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Media Partners Management</span>
          </h2>
          <p className="text-xs text-slate-500 font-medium max-w-xl">
            Manage news outlets, election bureaus, and press coverage cards displayed in the Media Coverage & Press Partners section.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Media Partner</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by partner name or description..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-hidden"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            {['All', 'Active', 'Inactive'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  statusFilter === st ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <button
            onClick={fetchMediaPartners}
            title="Refresh database records"
            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer border border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={fetchMediaPartners} className="underline text-rose-700 font-bold cursor-pointer">Retry</button>
        </div>
      )}

      {/* List / Grid */}
      {loading && partners.length === 0 ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 text-xs font-medium">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
          <span>Loading media partners from PostgreSQL database...</span>
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
          <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">No Media Partners Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'All'
              ? 'No media partners match your search filter.'
              : 'Add media partner publications and news desks.'}
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-blue-700 transition-all cursor-pointer inline-flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Media Partner</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((item) => {
            const partnerName = item.partnerName || item.name || 'Unnamed Partner';
            const isActive = item.status === 'active' || item.isActive;
            return (
              <div
                key={item.id}
                className={`bg-white rounded-3xl border p-5 transition-all duration-200 flex flex-col justify-between space-y-4 ${
                  isActive ? 'border-slate-200 shadow-xs hover:shadow-md' : 'border-slate-200 bg-slate-50/70 opacity-75'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 p-1 flex items-center justify-center">
                        <img
                          src={item.logoUrl}
                          alt={partnerName}
                          referrerPolicy="no-referrer"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div>
                        <h4 className="font-black text-slate-900 text-sm">{partnerName}</h4>
                        {item.websiteUrl && (
                          <a
                            href={item.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline flex items-center space-x-1 font-bold mt-0.5"
                          >
                            <span>Visit Publication</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                      isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 font-medium">
                    {item.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500">
                  <span className="flex items-center space-x-1 text-slate-400">
                    <ArrowUpDown className="w-3 h-3" />
                    <span>Order:</span>
                    <span className="text-slate-800 font-black">#{item.displayOrder || 1}</span>
                  </span>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleToggleStatus(item)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        isActive ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleOpenEdit(item)}
                      className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                      title="Edit Partner"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmItem(item)}
                      className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                      title="Delete Partner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Newspaper className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-black">
                  {editingItem ? 'Edit Media Partner' : 'Add New Media Partner'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Partner Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Partner Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.partnerName}
                  onChange={(e) => setFormData({ ...formData, partnerName: e.target.value })}
                  placeholder="e.g. Times of India Press Bureau"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden"
                />
              </div>

              {/* Cloudinary Logo Uploader in voterise/media-partners/ */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Publication Logo Image (Cloudinary CDN) <span className="text-rose-500">*</span>
                </label>
                <CloudinaryImageUploader
                  value={formData.logoUrl}
                  folder="voterise/media-partners"
                  aspectRatio="logo"
                  label="Upload Media Partner Logo"
                  helpText="PNG, JPG, SVG or WEBP uploaded to voterise/media-partners namespace."
                  onChange={(url, result) => {
                    setFormData(prev => ({
                      ...prev,
                      logoUrl: url,
                      cloudinaryPublicId: result?.cloudinaryPublicId || result?.public_id || prev.cloudinaryPublicId
                    }));
                  }}
                />
              </div>

              {/* Website URL */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Website URL
                </label>
                <input
                  type="url"
                  value={formData.websiteUrl}
                  onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                  placeholder="https://timesofindia.example.com"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden"
                />
              </div>

              {/* Coverage Description */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Coverage Summary / Press Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief summary of political reporting desk or election analysis partnership..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden resize-none"
                />
              </div>

              {/* Grid: Display Order & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value || 1, 10) })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Publication Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:bg-white outline-hidden"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-4 flex items-center justify-end space-x-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving to PostgreSQL...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{editingItem ? 'Save Changes' : 'Add Partner'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-3 bg-rose-100 rounded-2xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Delete Media Partner</h3>
                <p className="text-xs text-slate-500 font-medium">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium bg-slate-50 p-3 rounded-xl border border-slate-200">
              Are you sure you want to delete <strong className="text-slate-900">{deleteConfirmItem.partnerName || deleteConfirmItem.name}</strong> from the database? It will be removed from the Media Coverage & Press Partners section.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                onClick={() => setDeleteConfirmItem(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center space-x-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
