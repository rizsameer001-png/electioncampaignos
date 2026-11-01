import React, { useState, useEffect } from 'react';
import {
  Globe,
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
  ImageIcon,
  ArrowUpDown
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { CloudinaryImageUploader } from '../../common/CloudinaryImageUploader.jsx';

export function MediaLogoCMS() {
  const { user } = useAuth();
  const [logos, setLogos] = useState([]);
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

  // Form State
  const [formData, setFormData] = useState({
    id: '',
    partnerName: '',
    partnerLogoUrl: '',
    partnerLogoPublicId: '',
    websiteUrl: '',
    displayOrder: 0,
    isActive: true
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

  const fetchMediaLogos = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      const res = await fetch('/api/admin/media-logos', {
        headers: {
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setLogos(json.data);
        } else {
          setError(json.error || 'Failed to load media logos');
        }
      } else {
        setError(`Server error (${res.status}) while loading media logos`);
      }
    } catch (err) {
      console.error('Error fetching media logos:', err);
      setError('Network error while connecting to PostgreSQL server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMediaLogos();
  }, []);

  const handleOpenAdd = () => {
    setEditingItem(null);
    const maxOrder = logos.reduce((max, item) => Math.max(max, item.displayOrder || 0), 0);
    setFormData({
      id: '',
      partnerName: '',
      partnerLogoUrl: '',
      partnerLogoPublicId: '',
      websiteUrl: '',
      displayOrder: maxOrder + 1,
      isActive: true
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      id: item.id,
      partnerName: item.partnerName || '',
      partnerLogoUrl: item.partnerLogoUrl || item.logoUrl || '',
      partnerLogoPublicId: item.partnerLogoPublicId || item.cloudinaryPublicId || '',
      websiteUrl: item.websiteUrl || '',
      displayOrder: item.displayOrder || 0,
      isActive: item.isActive !== false
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = formData.partnerName.trim();
    const cleanLogoUrl = formData.partnerLogoUrl.trim();

    if (!cleanName) {
      setFormError('Partner Name is required.');
      return;
    }
    if (!cleanLogoUrl) {
      setFormError('Partner Logo image (Cloudinary CDN) is required.');
      return;
    }

    if (formData.websiteUrl && formData.websiteUrl.trim()) {
      const trimmedUrl = formData.websiteUrl.trim();
      if (!/^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/.*)?$/i.test(trimmedUrl)) {
        setFormError('Please enter a valid website URL (e.g. https://example.com).');
        return;
      }
    }

    setSaving(true);
    try {
      const token = getAuthToken();
      const payload = {
        id: formData.id || undefined,
        partnerName: cleanName,
        partnerLogoUrl: cleanLogoUrl,
        partnerLogoPublicId: formData.partnerLogoPublicId || `voterise/media-logos/logo-${Date.now()}`,
        websiteUrl: formData.websiteUrl.trim(),
        displayOrder: parseInt(formData.displayOrder || 0, 10),
        isActive: formData.isActive
      };

      const method = editingItem ? 'PUT' : 'POST';
      const endpoint = editingItem ? `/api/admin/media-logos/${editingItem.id}` : '/api/admin/media-logos';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const json = await res.json();
      if (res.ok && json.success) {
        triggerToast(editingItem ? 'Media Logo updated successfully.' : 'New Media Logo saved to PostgreSQL.');
        setIsModalOpen(false);
        fetchMediaLogos();
        window.dispatchEvent(new CustomEvent('campaign_os_media_logos_updated'));
      } else {
        setFormError(json.error || 'Failed to save media logo to database.');
      }
    } catch (err) {
      console.error('Save media logo error:', err);
      setFormError('Network failure saving media logo.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    const currentActive = item.isActive !== false;
    const newActive = !currentActive;

    try {
      const token = getAuthToken();
      const res = await fetch(`/api/admin/media-logos/${item.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ isActive: newActive })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        triggerToast(`Status updated to ${newActive ? 'Active' : 'Inactive'}`);
        fetchMediaLogos();
        window.dispatchEvent(new CustomEvent('campaign_os_media_logos_updated'));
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
      const res = await fetch(`/api/admin/media-logos/${deleteConfirmItem.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        }
      });
      const json = await res.json();
      if (res.ok && json.success) {
        triggerToast('Media logo deleted from database.');
        setDeleteConfirmItem(null);
        fetchMediaLogos();
        window.dispatchEvent(new CustomEvent('campaign_os_media_logos_updated'));
      } else {
        triggerToast(json.error || 'Failed to delete partner logo.');
      }
    } catch (err) {
      triggerToast('Network error deleting media logo.');
    }
  };

  // Filtered List
  const filteredLogos = logos.filter(item => {
    const pName = (item.partnerName || '').toLowerCase();
    const matchesSearch = pName.includes(searchQuery.toLowerCase());
    const isAct = item.isActive !== false;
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
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200/60 rounded-full text-[10px] font-black uppercase tracking-wider">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Media Logo CMS • Independent PostgreSQL Engine</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Media Logo Management</span>
          </h2>
          <p className="text-xs text-slate-500 font-medium max-w-xl">
            Upload and manage official partner logos and names displayed in the public Home Page scrolling strip (`voterise/media-logos/`).
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Media Logo</span>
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
            placeholder="Search by partner name..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all outline-hidden"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            {['All', 'Active', 'Inactive'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  statusFilter === st ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <button
            onClick={fetchMediaLogos}
            title="Refresh database records"
            className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all cursor-pointer border border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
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
          <button onClick={fetchMediaLogos} className="underline text-rose-700 font-bold cursor-pointer">Retry</button>
        </div>
      )}

      {/* List / Grid */}
      {loading && logos.length === 0 ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 text-xs font-medium">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
          <span>Loading media logos from PostgreSQL database...</span>
        </div>
      ) : filteredLogos.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
          <ImageIcon className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">No Media Logos Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'All'
              ? 'No media logos match your search filter.'
              : 'Get started by adding partner logos to display in the Home Page scrolling strip.'}
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-indigo-700 transition-all cursor-pointer inline-flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Media Logo</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredLogos.map((item) => {
            const partnerName = item.partnerName || 'Unnamed Partner';
            const isActive = item.isActive !== false;
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-4 transition-all duration-200 flex flex-col justify-between space-y-3 ${
                  isActive ? 'border-slate-200 shadow-2xs hover:shadow-md' : 'border-slate-200 bg-slate-50/70 opacity-75'
                }`}
              >
                <div className="space-y-3">
                  {/* Header badges: Display Order + Active Toggle */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md flex items-center space-x-1">
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      <span>Order #{item.displayOrder || 0}</span>
                    </span>

                    <button
                      onClick={() => handleToggleStatus(item)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        isActive ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  {/* Logo Preview Frame */}
                  <div className="h-20 w-full bg-slate-50 border border-slate-100 rounded-xl p-2 flex items-center justify-center">
                    {item.partnerLogoUrl ? (
                      <img
                        src={item.partnerLogoUrl}
                        alt={partnerName}
                        referrerPolicy="no-referrer"
                        className="max-h-16 max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-slate-400 text-xs font-bold flex items-center space-x-1">
                        <Globe className="w-4 h-4" />
                        <span>No Image</span>
                      </div>
                    )}
                  </div>

                  {/* Partner Name & Optional Website */}
                  <div>
                    <h4 className="font-black text-slate-900 text-sm truncate" title={partnerName}>
                      {partnerName}
                    </h4>
                    {item.websiteUrl ? (
                      <a
                        href={item.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-indigo-600 hover:underline flex items-center space-x-1 font-semibold truncate mt-0.5"
                      >
                        <span className="truncate">{item.websiteUrl.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium">No website attached</span>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end space-x-1">
                  <button
                    onClick={() => handleOpenEdit(item)}
                    className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all cursor-pointer"
                    title="Edit Partner Logo"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirmItem(item)}
                    className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                    title="Delete Partner Logo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
                <ImageIcon className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-black">
                  {editingItem ? 'Edit Media Logo' : 'Add New Media Logo'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form - Exactly 3 user-facing fields per Phase 3 requirements */}
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Field 1: Partner Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Partner Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.partnerName}
                  onChange={(e) => setFormData({ ...formData, partnerName: e.target.value })}
                  placeholder="e.g. Times of India, NDTV, Election Bureau"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-hidden"
                />
              </div>

              {/* Field 2: Partner Logo Image (Cloudinary CDN) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Partner Logo Image (Cloudinary CDN) <span className="text-rose-500">*</span>
                </label>
                <CloudinaryImageUploader
                  value={formData.partnerLogoUrl}
                  folder="voterise/media-logos"
                  presetFolder="media_logos"
                  aspectRatio="logo"
                  label="Upload Partner Logo via Cloudinary"
                  helpText="PNG, JPG, SVG or WEBP recommended. Uploads to voterise/media-logos/."
                  onChange={(url, result) => {
                    setFormData(prev => ({
                      ...prev,
                      partnerLogoUrl: url,
                      partnerLogoPublicId: result?.cloudinaryPublicId || result?.public_id || prev.partnerLogoPublicId
                    }));
                  }}
                />
              </div>

              {/* Field 3: Website URL (Optional) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Website URL <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="url"
                  value={formData.websiteUrl}
                  onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                  placeholder="https://example.com"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-hidden"
                />
              </div>

              {/* Display Order & Active State */}
              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value || 0, 10) })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Status
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))}
                    className={`w-full py-2 px-3.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                      formData.isActive
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {formData.isActive ? 'Active (Visible)' : 'Inactive (Hidden)'}
                  </button>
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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving to PostgreSQL...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{editingItem ? 'Save Changes' : 'Add Logo'}</span>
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
                <h3 className="text-base font-black text-slate-900">Delete Media Logo</h3>
                <p className="text-xs text-slate-500 font-medium">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium bg-slate-50 p-3 rounded-xl border border-slate-200">
              Are you sure you want to delete <strong className="text-slate-900">{deleteConfirmItem.partnerName}</strong> from the database? It will be immediately removed from the public Home Page scrolling strip.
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
