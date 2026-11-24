import React, { useState } from 'react';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  Award,
  Landmark,
  Building2,
  TreePine,
  ShieldCheck,
  Check
} from 'lucide-react';
import {
  createCandidateCandidacyApi,
  updateCandidateCandidacyApi,
  deleteCandidateCandidacyApi
} from '../../services/candidateDashboardService.js';

export const SuperAdminCandidacyScopeModal = ({
  isOpen,
  onClose,
  candidacies = [],
  activeCandidacyId,
  candidateId,
  candidateEmail,
  candidateName,
  onCandidacyUpdated
}) => {
  const [editingItem, setEditingItem] = useState(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingDeleteCandId, setPendingDeleteCandId] = useState(null);

  const defaultFormState = {
    electionType: 'assembly',
    title: '',
    state: '',
    districtName: '',
    pcId: '',
    pcName: '',
    acId: '',
    acName: '',
    municipalBodyId: '',
    municipalBodyName: '',
    wardId: '',
    wardName: '',
    blockName: '',
    gramPanchayatName: '',
    panchayatWard: '',
    partyName: '',
    status: 'active',
    isPrimary: false
  };

  const [formData, setFormData] = useState(defaultFormState);

  if (!isOpen) return null;

  const handleStartAdd = () => {
    setEditingItem(null);
    setFormData({
      ...defaultFormState,
      title: `${candidateName || 'Candidate'} Assembly Campaign`
    });
    setIsAddingNew(true);
    setError(null);
  };

  const handleStartEdit = (cand) => {
    setIsAddingNew(false);
    setEditingItem(cand);
    setFormData({
      electionType: cand.election_type || 'assembly',
      title: cand.title || '',
      state: cand.state || 'Delhi (NCT)',
      districtName: cand.district_name || '',
      pcId: cand.pc_id || '',
      pcName: cand.pc_name || '',
      acId: cand.ac_id || '',
      acName: cand.ac_name || '',
      municipalBodyId: cand.municipal_body_id || '',
      municipalBodyName: cand.municipal_body_name || '',
      wardId: cand.ward_id || '',
      wardName: cand.ward_name || '',
      blockName: cand.block_name || '',
      gramPanchayatName: cand.gram_panchayat_name || '',
      panchayatWard: cand.panchayat_ward || '',
      partyName: cand.party_name || 'Independent',
      status: cand.status || 'active',
      isPrimary: Boolean(cand.is_primary)
    });
    setError(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isAddingNew) {
        await createCandidateCandidacyApi({
          candidateId,
          candidateEmail,
          candidateName,
          ...formData
        });
      } else if (editingItem) {
        await updateCandidateCandidacyApi(editingItem.id, {
          candidateId,
          ...formData
        });
      }

      setEditingItem(null);
      setIsAddingNew(false);
      if (onCandidacyUpdated) onCandidacyUpdated();
    } catch (err) {
      setError(err.message || 'Failed to save candidacy');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (candId) => {
    setPendingDeleteCandId(candId);
  };

  const confirmDelete = async () => {
    const candId = pendingDeleteCandId;
    setPendingDeleteCandId(null);
    if (!candId) return;
    setLoading(true);
    try {
      await deleteCandidateCandidacyApi(candId, candidateId);
      if (onCandidacyUpdated) onCandidacyUpdated();
    } catch (err) {
      setError(err.message || 'Failed to delete candidacy');
    } finally {
      setLoading(false);
    }
  };

  const getElectionIcon = (type) => {
    switch (type) {
      case 'parliamentary': return <Landmark className="w-4 h-4 text-purple-600" />;
      case 'assembly': return <Building2 className="w-4 h-4 text-blue-600" />;
      case 'municipal': return <Award className="w-4 h-4 text-emerald-600" />;
      case 'panchayat': return <TreePine className="w-4 h-4 text-amber-600" />;
      default: return <ShieldCheck className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <div>
              <h2 className="text-lg font-black tracking-tight">Super Admin Candidacy Scope Manager</h2>
              <p className="text-xs text-slate-400 font-medium">
                Manage Multi-Candidacies for {candidateName} ({candidateEmail || candidateId})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Existing Candidacies List */}
          {!isAddingNew && !editingItem && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                  Active Contest Candidacies ({candidacies.length})
                </h3>
                <button
                  onClick={handleStartAdd}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Candidacy</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {candidacies.map((c) => {
                  const isActive = String(c.id) === String(activeCandidacyId);
                  return (
                    <div
                      key={c.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-400/30'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs shrink-0 mt-0.5">
                          {getElectionIcon(c.election_type)}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                            <span className="font-black text-slate-900 text-sm">{c.title}</span>
                            <span className={`px-2 py-0.5 text-[10px] font-black uppercase rounded-full ${
                              c.election_type === 'parliamentary' ? 'bg-purple-100 text-purple-800' :
                              c.election_type === 'assembly' ? 'bg-blue-100 text-blue-800' :
                              c.election_type === 'municipal' ? 'bg-emerald-100 text-emerald-800' :
                              'bg-amber-100 text-amber-800'
                            }`}>
                              {c.election_type}
                            </span>
                            {c.is_primary && (
                              <span className="px-2 py-0.5 bg-emerald-600 text-white font-black text-[10px] rounded-full uppercase">
                                Primary Scope
                              </span>
                            )}
                            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md ${
                              c.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {c.status}
                            </span>
                          </div>

                          <p className="text-xs text-slate-600 font-medium mt-1">
                            {c.election_type === 'parliamentary' && `PC: ${c.pc_name || c.pc_id}`}
                            {c.election_type === 'assembly' && `AC: ${c.ac_name || c.ac_id} • PC: ${c.pc_name}`}
                            {c.election_type === 'municipal' && `Municipal: ${c.municipal_body_name} • Ward: ${c.ward_name}`}
                            {c.election_type === 'panchayat' && `Panchayat: ${c.gram_panchayat_name} • Ward: ${c.panchayat_ward} • Block: ${c.block_name}`}
                          </p>
                          <p className="text-[11px] text-slate-400 font-medium">
                            Party: {c.party_name || 'Independent'} • State: {c.state}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
                        <button
                          onClick={() => handleStartEdit(c)}
                          className="px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold flex items-center space-x-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg border border-red-200"
                          title="Delete Candidacy"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add / Edit Form */}
          {(isAddingNew || editingItem) && (
            <form onSubmit={handleSave} className="space-y-4 border border-slate-200 rounded-2xl p-5 bg-slate-50/50">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="text-sm font-black text-slate-900">
                  {isAddingNew ? 'Add New Candidacy Scope' : `Edit Candidacy: ${editingItem?.title}`}
                </h3>
                <button
                  type="button"
                  onClick={() => { setIsAddingNew(false); setEditingItem(null); }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Election Type *
                  </label>
                  <select
                    value={formData.electionType}
                    onChange={(e) => {
                      const type = e.target.value;
                      let title = formData.title;
                      if (type === 'parliamentary') title = `${candidateName} MP Parliamentary Campaign`;
                      else if (type === 'assembly') title = `${candidateName} MLA Assembly Campaign`;
                      else if (type === 'municipal') title = `${candidateName} Municipal Ward Campaign`;
                      else if (type === 'panchayat') title = `${candidateName} Gram Panchayat Campaign`;
                      setFormData(p => ({ ...p, electionType: type, title }));
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="parliamentary">Parliamentary (Lok Sabha MP)</option>
                    <option value="assembly">Assembly (Vidhan Sabha MLA)</option>
                    <option value="municipal">Municipal (MC Body / Ward Councillor)</option>
                    <option value="panchayat">Panchayat (Gram Panchayat / Samiti)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Campaign / Contest Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    placeholder="e.g. South Delhi Lok Sabha Campaign 2026"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={formData.state}
                    onChange={(e) => setFormData(p => ({ ...p, state: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">District Name</label>
                  <input
                    type="text"
                    value={formData.districtName}
                    onChange={(e) => setFormData(p => ({ ...p, districtName: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                  />
                </div>

                {/* Scope specifics based on election type */}
                {(formData.electionType === 'parliamentary' || formData.electionType === 'assembly') && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Parliamentary Constituency (PC Name)
                      </label>
                      <input
                        type="text"
                        value={formData.pcName}
                        onChange={(e) => setFormData(p => ({ ...p, pcName: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="Parliamentary Constituency Name"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">PC Code / ID</label>
                      <input
                        type="text"
                        value={formData.pcId}
                        onChange={(e) => setFormData(p => ({ ...p, pcId: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="PC ID"
                      />
                    </div>
                  </>
                )}

                {(formData.electionType === 'assembly' || formData.electionType === 'municipal') && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Assembly Constituency (AC Name)
                      </label>
                      <input
                        type="text"
                        value={formData.acName}
                        onChange={(e) => setFormData(p => ({ ...p, acName: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="Assembly Constituency Name"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">AC Code / ID</label>
                      <input
                        type="text"
                        value={formData.acId}
                        onChange={(e) => setFormData(p => ({ ...p, acId: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="AC ID"
                      />
                    </div>
                  </>
                )}

                {formData.electionType === 'municipal' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Municipal Body Name</label>
                      <input
                        type="text"
                        value={formData.municipalBodyName}
                        onChange={(e) => setFormData(p => ({ ...p, municipalBodyName: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="Municipal Corporation / Council"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Municipal Ward Name & Number</label>
                      <input
                        type="text"
                        value={formData.wardName}
                        onChange={(e) => setFormData(p => ({ ...p, wardName: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="Ward Name & Number"
                      />
                    </div>
                  </>
                )}

                {formData.electionType === 'panchayat' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Panchayat Samiti Block</label>
                      <input
                        type="text"
                        value={formData.blockName}
                        onChange={(e) => setFormData(p => ({ ...p, blockName: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="Panchayat Samiti Block"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Gram Panchayat Name</label>
                      <input
                        type="text"
                        value={formData.gramPanchayatName}
                        onChange={(e) => setFormData(p => ({ ...p, gramPanchayatName: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="Gram Panchayat Name"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Panchayat Ward</label>
                      <input
                        type="text"
                        value={formData.panchayatWard}
                        onChange={(e) => setFormData(p => ({ ...p, panchayatWard: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                        placeholder="Panchayat Ward"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Party Name</label>
                  <input
                    type="text"
                    value={formData.partyName}
                    onChange={(e) => setFormData(p => ({ ...p, partyName: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                    placeholder="Party Name / Independent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Approval / Active Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData(p => ({ ...p, status: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
                  >
                    <option value="active">Active (Approved)</option>
                    <option value="pending">Pending Approval</option>
                    <option value="inactive">Inactive</option>
                    <option value="revoked">Revoked / Suspended</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="isPrimaryCheckbox"
                  checked={formData.isPrimary}
                  onChange={(e) => setFormData(p => ({ ...p, isPrimary: e.target.checked }))}
                  className="w-4 h-4 text-emerald-600 rounded-xs border-slate-300"
                />
                <label htmlFor="isPrimaryCheckbox" className="text-xs font-bold text-slate-800">
                  Set as Primary Default Candidacy for Candidate
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => { setIsAddingNew(false); setEditingItem(null); }}
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md flex items-center space-x-2"
                >
                  {loading ? (
                    <span>Saving to PostgreSQL...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{isAddingNew ? 'Create Candidacy' : 'Save Changes'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 text-right shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            Close Manager
          </button>
        </div>

      </div>

      {pendingDeleteCandId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <h4 className="text-sm font-black text-slate-900">Remove Candidacy Contest Scope?</h4>
            <p className="text-xs text-slate-600">
              Are you sure you want to remove this candidacy contest scope from PostgreSQL?
            </p>
            <div className="flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setPendingDeleteCandId(null)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Remove Scope
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
