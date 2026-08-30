import React, { useState } from 'react';
import {
  UserPlus,
  X,
  Shield,
  Layers,
  MapPin,
  Building,
  Landmark,
  Building2,
  TreePine,
  SearchCheck,
  CheckCircle2,
  AlertCircle,
  Lock,
  Sparkles
} from 'lucide-react';
import {
  ELECTION_TYPES,
  OPERATIONAL_SCOPES,
  MANAGER_DESIGNATIONS,
  STANDARD_PERMISSIONS
} from '../../data/campaignManagerData.js';

export const CandidateAssignmentModal = ({
  isOpen,
  onClose,
  existingManagers = [],
  onSaveAssignment
}) => {
  const [managerMode, setManagerMode] = useState('existing'); // 'existing' or 'new'
  const [selectedManagerId, setSelectedManagerId] = useState(existingManagers[0]?.id || '');

  // New Manager Form Fields
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');

  // Assignment Parameters
  const [electionType, setElectionType] = useState('assembly');
  const [candidateOption, setCandidateOption] = useState('assigned'); // 'assigned' or 'none_internal'
  const [candidateName, setCandidateName] = useState('Dr. Ananya Verma (Candidate)');
  const [constituencyName, setConstituencyName] = useState('New Delhi Assembly Constituency');
  const [operationalScope, setOperationalScope] = useState('zone_cluster');
  const [operationalScopeLabel, setOperationalScopeLabel] = useState('Zone 3: Sarojini Nagar & Laxmibai Nagar');
  const [operationalScopeDetails, setOperationalScopeDetails] = useState('Wards 12-14, Booths 45 to 80');
  const [designation, setDesignation] = useState(MANAGER_DESIGNATIONS[0]);
  const [purpose, setPurpose] = useState('Ground Mobilization, Door-to-Door Voter Outreach & Issue Mapping');
  const [boothsCount, setBoothsCount] = useState(35);
  const [wardsCount, setWardsCount] = useState(3);

  // Selected Permissions
  const [selectedPermissions, setSelectedPermissions] = useState([
    'view_team',
    'assign_tasks',
    'review_tasks',
    'monitor_performance',
    'view_team_activity'
  ]);

  if (!isOpen) return null;

  const togglePermission = (permId, delegable) => {
    if (!delegable) return; // Super admin restricted
    if (selectedPermissions.includes(permId)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== permId));
    } else {
      setSelectedPermissions([...selectedPermissions, permId]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const isNew = managerMode === 'new';
    if (isNew && !newName.trim()) return;

    onSaveAssignment({
      managerId: selectedManagerId,
      isNewManager: isNew,
      newManagerData: isNew
        ? {
            name: newName.trim(),
            email: newEmail.trim() || `${newName.toLowerCase().replace(/\s+/g, '.')}@campaign.in`,
            phone: newPhone.trim() || '+91 98110 00000',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80'
          }
        : null,
      electionType,
      candidateId: candidateOption === 'none_internal' || electionType === 'internal' ? null : 'cand-custom-01',
      candidateName: candidateOption === 'none_internal' || electionType === 'internal' ? null : candidateName,
      constituencyId: 'const-custom',
      constituencyName,
      operationalScope,
      operationalScopeLabel,
      operationalScopeDetails,
      designation,
      purpose,
      permissions: selectedPermissions,
      boothsCount,
      wardsCount
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600/30 rounded-xl border border-blue-400/30">
              <UserPlus className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                Candidate → Campaign Manager Assignment Flow
              </h2>
              <p className="text-xs text-blue-200 mt-0.5">
                Election-Type Independent Assignment with Granular Delegated Scopes
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Step 1: Manager Target (Existing vs New) */}
          <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">1</span>
                <span>Select Campaign Manager Target</span>
              </label>

              <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setManagerMode('existing')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    managerMode === 'existing' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Existing Manager
                </button>
                <button
                  type="button"
                  onClick={() => setManagerMode('new')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    managerMode === 'new' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Create New Manager
                </button>
              </div>
            </div>

            {managerMode === 'existing' ? (
              <div>
                <label className="font-bold text-slate-700 block mb-1">Choose Registered Manager:</label>
                <select
                  value={selectedManagerId}
                  onChange={(e) => setSelectedManagerId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {existingManagers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.primaryDesignation} ({m.assignments?.length || 0} active assignments)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Full Name:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ankit Sharma"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Email Address:</label>
                  <input
                    type="email"
                    placeholder="e.g. ankit@campaign.in"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone Number:</label>
                  <input
                    type="tel"
                    placeholder="e.g. +91 98110 12345"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Election Type & Candidate Mode */}
          <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <label className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">2</span>
              <span>Election Architecture & Candidate Linkage</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Election Framework:</label>
                <select
                  value={electionType}
                  onChange={(e) => setElectionType(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {ELECTION_TYPES.map((et) => (
                    <option key={et.id} value={et.id}>
                      {et.label} — Scopes: {et.scopeUnit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Candidate Association:</label>
                <select
                  value={candidateOption}
                  onChange={(e) => setCandidateOption(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  <option value="assigned">Assigned to Candidate (e.g. MP / MLA / Councillor)</option>
                  <option value="none_internal">No Candidate (Internal Campaign / Ground Survey / Research)</option>
                </select>
              </div>
            </div>

            {candidateOption === 'assigned' && electionType !== 'internal' && (
              <div>
                <label className="font-bold text-slate-700 block mb-1">Candidate Name / Title:</label>
                <input
                  type="text"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            )}
          </div>

          {/* Step 3: Operational Scope & Territory */}
          <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <label className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">3</span>
              <span>Territory & Operational Scope (Anti-Leakage Boundaries)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Constituency Name:</label>
                <input
                  type="text"
                  value={constituencyName}
                  onChange={(e) => setConstituencyName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Operational Scope Level:</label>
                <select
                  value={operationalScope}
                  onChange={(e) => setOperationalScope(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {OPERATIONAL_SCOPES.map((os) => (
                    <option key={os.id} value={os.id}>
                      {os.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Scope Label (Territory Title):</label>
                <input
                  type="text"
                  value={operationalScopeLabel}
                  onChange={(e) => setOperationalScopeLabel(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Designation:</label>
                <select
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {MANAGER_DESIGNATIONS.map((des) => (
                    <option key={des} value={des}>
                      {des}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Assigned Booth Count:</label>
                <input
                  type="number"
                  min="1"
                  value={boothsCount}
                  onChange={(e) => setBoothsCount(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Assigned Ward Count:</label>
                <input
                  type="number"
                  min="1"
                  value={wardsCount}
                  onChange={(e) => setWardsCount(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Step 4: Granular Delegated Permissions Matrix */}
          <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">4</span>
                <span>Granular Delegated Permissions Matrix</span>
              </label>
              <span className="text-[10px] text-slate-500 font-bold">
                Super Admin governance controls active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {STANDARD_PERMISSIONS.map((perm) => {
                const isSelected = selectedPermissions.includes(perm.id);
                return (
                  <div
                    key={perm.id}
                    onClick={() => togglePermission(perm.id, perm.delegable)}
                    className={`p-3 rounded-xl border transition-all ${
                      !perm.delegable
                        ? 'bg-slate-100/80 border-slate-300 opacity-60 cursor-not-allowed'
                        : isSelected
                        ? 'bg-blue-50 border-blue-300 cursor-pointer shadow-2xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                          <span>{perm.label}</span>
                          {!perm.delegable && <Lock className="w-3 h-3 text-slate-500" />}
                        </div>
                        <div className="text-[10px] text-slate-500 font-medium">
                          {perm.restrictedNote || `Category: ${perm.category}`}
                        </div>
                      </div>

                      <input
                        type="checkbox"
                        disabled={!perm.delegable}
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer mt-0.5"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form Submit Footer */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Instantiate Campaign Manager Assignment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
