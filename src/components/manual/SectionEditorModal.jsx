import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  AlertTriangle,
  Lightbulb,
  Info,
  CheckCircle2,
  Layers,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Save,
  HelpCircle
} from 'lucide-react';

const COMMON_ROLES = [
  { id: 'candidate', label: 'Candidate / Nominee' },
  { id: 'campaign_manager', label: 'Campaign Manager' },
  { id: 'volunteer', label: 'Field Volunteer / Canvasser' },
  { id: 'super_admin', label: 'Super Admin' },
  { id: 'party', label: 'Party Headquarters' },
  { id: 'survey_intel', label: 'Survey / Intelligence' }
];

const COMMON_CATEGORIES = [
  'Candidate Command & Delegation',
  'Campaign Manager Operations',
  'Volunteer Field Missions',
  'System Administration & Governance',
  'Party Central Headquarters',
  'Survey & Electoral Intelligence',
  'Financials & ECI Compliance',
  'Voter Rolls & Polling Booth GIS'
];

const AVAILABLE_MODULES = [
  { id: 'candidate-dashboard', label: 'Candidate Dashboard' },
  { id: 'candidate-tasks', label: 'Candidate Tasks' },
  { id: 'candidate-managers', label: 'Campaign Managers' },
  { id: 'candidate-team', label: 'My Campaign Team' },
  { id: 'constituency-intel', label: 'Constituency Intel' },
  { id: 'campaign-manager-hub', label: 'Campaign Manager Hub' },
  { id: 'tasks', label: 'Task Management Board' },
  { id: 'volunteers', label: 'Volunteer Directory' },
  { id: 'booth-canvassing', label: 'Booth Canvassing Map' },
  { id: 'volunteer-portal', label: 'Volunteer Portal' },
  { id: 'volunteer-tasks', label: 'My Assigned Tasks' },
  { id: 'volunteer-booth', label: 'My Polling Booth' },
  { id: 'admin-dashboard', label: 'Super Admin Dashboard' },
  { id: 'user-management', label: 'User & Role Management' },
  { id: 'candidate-approvals', label: 'Candidate Approvals Queue' },
  { id: 'electoral-hub', label: 'Electoral Data Hub' },
  { id: 'financial-dashboard', label: 'Statutory Expenditure Audit' },
  { id: 'voters', label: 'Voter Directory & Sentiment' },
  { id: 'ai-tools', label: 'AI Sentiment Analyzer' }
];

export const SectionEditorModal = ({
  isOpen,
  onClose,
  sectionToEdit = null,
  onSave
}) => {
  const [formData, setFormData] = useState({
    title: '',
    category: COMMON_CATEGORIES[0],
    short_description: '',
    roles: ['candidate', 'campaign_manager', 'volunteer'],
    image_url: '',
    order_index: 10,
    is_published: true,
    steps: [],
    tips: [],
    important_notes: [],
    warnings: [],
    related_modules: []
  });

  const [newTip, setNewTip] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newWarning, setNewWarning] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (sectionToEdit) {
      setFormData({
        id: sectionToEdit.id,
        slug: sectionToEdit.slug,
        title: sectionToEdit.title || '',
        category: sectionToEdit.category || COMMON_CATEGORIES[0],
        short_description: sectionToEdit.short_description || '',
        roles: Array.isArray(sectionToEdit.roles) ? sectionToEdit.roles : ['candidate'],
        image_url: sectionToEdit.image_url || '',
        order_index: typeof sectionToEdit.order_index === 'number' ? sectionToEdit.order_index : 10,
        is_published: sectionToEdit.is_published !== undefined ? sectionToEdit.is_published : true,
        steps: Array.isArray(sectionToEdit.steps) ? JSON.parse(JSON.stringify(sectionToEdit.steps)) : [],
        tips: Array.isArray(sectionToEdit.tips) ? [...sectionToEdit.tips] : [],
        important_notes: Array.isArray(sectionToEdit.important_notes) ? [...sectionToEdit.important_notes] : [],
        warnings: Array.isArray(sectionToEdit.warnings) ? [...sectionToEdit.warnings] : [],
        related_modules: Array.isArray(sectionToEdit.related_modules) ? [...sectionToEdit.related_modules] : []
      });
    } else {
      setFormData({
        title: '',
        category: COMMON_CATEGORIES[0],
        short_description: '',
        roles: ['candidate', 'campaign_manager', 'volunteer'],
        image_url: '',
        order_index: 50,
        is_published: true,
        steps: [
          {
            stepNumber: 1,
            title: 'Initial Workflow Step',
            action: 'Describe the primary user action to perform.',
            detail: 'Detailed instruction explaining inputs, outputs, and operational purpose.',
            subSteps: ['First sub-task', 'Second sub-task'],
            tips: []
          }
        ],
        tips: [],
        important_notes: [],
        warnings: [],
        related_modules: []
      });
    }
    setError(null);
  }, [sectionToEdit, isOpen]);

  if (!isOpen) return null;

  // Toggle role selection
  const handleToggleRole = (roleId) => {
    setFormData(prev => {
      const exists = prev.roles.includes(roleId);
      const nextRoles = exists
        ? prev.roles.filter(r => r !== roleId)
        : [...prev.roles, roleId];
      return { ...prev, roles: nextRoles };
    });
  };

  // Toggle related module selection
  const handleToggleModule = (mod) => {
    setFormData(prev => {
      const exists = prev.related_modules.some(m => (typeof m === 'string' ? m : m.id) === mod.id);
      let nextModules;
      if (exists) {
        nextModules = prev.related_modules.filter(m => (typeof m === 'string' ? m : m.id) !== mod.id);
      } else {
        nextModules = [...prev.related_modules, { id: mod.id, label: mod.label }];
      }
      return { ...prev, related_modules: nextModules };
    });
  };

  // Steps handling
  const handleAddStep = () => {
    setFormData(prev => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          stepNumber: prev.steps.length + 1,
          title: `Step ${prev.steps.length + 1}`,
          action: 'Describe the required operational action',
          detail: 'Detailed guidance for executing this step cleanly.',
          subSteps: [],
          tips: []
        }
      ]
    }));
  };

  const handleUpdateStep = (index, field, value) => {
    setFormData(prev => {
      const updatedSteps = [...prev.steps];
      updatedSteps[index] = { ...updatedSteps[index], [field]: value };
      return { ...prev, steps: updatedSteps };
    });
  };

  const handleRemoveStep = (index) => {
    setFormData(prev => {
      const updatedSteps = prev.steps.filter((_, i) => i !== index).map((s, i) => ({
        ...s,
        stepNumber: i + 1
      }));
      return { ...prev, steps: updatedSteps };
    });
  };

  const handleAddSubStep = (stepIndex, subStepText) => {
    if (!subStepText.trim()) return;
    setFormData(prev => {
      const updatedSteps = [...prev.steps];
      const currentSub = updatedSteps[stepIndex].subSteps || [];
      updatedSteps[stepIndex] = {
        ...updatedSteps[stepIndex],
        subSteps: [...currentSub, subStepText.trim()]
      };
      return { ...prev, steps: updatedSteps };
    });
  };

  const handleRemoveSubStep = (stepIndex, subStepIndex) => {
    setFormData(prev => {
      const updatedSteps = [...prev.steps];
      const currentSub = updatedSteps[stepIndex].subSteps || [];
      updatedSteps[stepIndex] = {
        ...updatedSteps[stepIndex],
        subSteps: currentSub.filter((_, i) => i !== subStepIndex)
      };
      return { ...prev, steps: updatedSteps };
    });
  };

  // Tips, Notes, Warnings
  const handleAddTip = () => {
    if (!newTip.trim()) return;
    setFormData(prev => ({ ...prev, tips: [...prev.tips, newTip.trim()] }));
    setNewTip('');
  };

  const handleRemoveTip = (i) => {
    setFormData(prev => ({ ...prev, tips: prev.tips.filter((_, idx) => idx !== i) }));
  };

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    setFormData(prev => ({ ...prev, important_notes: [...prev.important_notes, newNote.trim()] }));
    setNewNote('');
  };

  const handleRemoveNote = (i) => {
    setFormData(prev => ({ ...prev, important_notes: prev.important_notes.filter((_, idx) => idx !== i) }));
  };

  const handleAddWarning = () => {
    if (!newWarning.trim()) return;
    setFormData(prev => ({ ...prev, warnings: [...prev.warnings, newWarning.trim()] }));
    setNewWarning('');
  };

  const handleRemoveWarning = (i) => {
    setFormData(prev => ({ ...prev, warnings: prev.warnings.filter((_, idx) => idx !== i) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError('Section title is required.');
      return;
    }
    if (formData.roles.length === 0) {
      setError('Please assign visibility to at least one role.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave(formData);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save section');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600/30 border border-blue-400/40 rounded-xl text-blue-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {sectionToEdit ? 'Edit Operational Guide Section' : 'Create New Operational Guide Section'}
              </h3>
              <p className="text-xs text-slate-400">
                PostgreSQL/Neon Managed Help System • Live multi-role synchronized
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 text-slate-800">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-700 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Core Section Meta */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Section Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Candidate Setup, Onboarding & Constituency Command"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                {COMMON_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Order Index & Priority
              </label>
              <input
                type="number"
                value={formData.order_index}
                onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Short Description
              </label>
              <textarea
                value={formData.short_description}
                onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                rows={2}
                placeholder="Brief summary of what this operational workflow accomplishes..."
                className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Header Image / Screenshot URL
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="flex-1 px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <label className="flex items-center space-x-2 px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.is_published}
                    onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                  <span>Published</span>
                </label>
              </div>
            </div>
          </div>

          {/* 2. Role Visibility Matrix */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-2">
                <span>Role Visibility Filter</span>
                <span className="text-[10px] lowercase text-slate-500">(who can view this section)</span>
              </label>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, roles: COMMON_ROLES.map(r => r.id) })}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Select All
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMMON_ROLES.map(role => {
                const checked = formData.roles.includes(role.id);
                return (
                  <label
                    key={role.id}
                    className={`flex items-center space-x-2.5 p-2.5 rounded-xl border cursor-pointer transition-all text-xs font-semibold ${
                      checked
                        ? 'bg-blue-50 border-blue-300 text-blue-900 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleRole(role.id)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-0"
                    />
                    <span>{role.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Related Modules */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Related Platform Modules (Quick Jump Links)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
              {AVAILABLE_MODULES.map(mod => {
                const isSelected = formData.related_modules.some(m => (typeof m === 'string' ? m : m.id) === mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleToggleModule(mod)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {mod.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Step-by-Step Instructions Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Step-by-Step Operational Instructions ({formData.steps.length})
                </h4>
                <p className="text-xs text-slate-500">
                  Detailed operational sequence for this role
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddStep}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </button>
            </div>

            <div className="space-y-3">
              {formData.steps.map((step, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                        {step.stepNumber || idx + 1}
                      </span>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => handleUpdateStep(idx, 'title', e.target.value)}
                        placeholder={`Step ${idx + 1} Title`}
                        className="px-3 py-1 bg-white rounded-lg border border-slate-200 text-xs font-bold w-64 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(idx)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Remove Step"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Immediate Action
                      </label>
                      <input
                        type="text"
                        value={step.action}
                        onChange={(e) => handleUpdateStep(idx, 'action', e.target.value)}
                        placeholder="Action to take..."
                        className="w-full px-3 py-1.5 bg-white rounded-lg border border-slate-200 text-xs focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Operational Detail
                      </label>
                      <input
                        type="text"
                        value={step.detail}
                        onChange={(e) => handleUpdateStep(idx, 'detail', e.target.value)}
                        placeholder="Context or criteria..."
                        className="w-full px-3 py-1.5 bg-white rounded-lg border border-slate-200 text-xs focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Sub-steps */}
                  <div className="space-y-1.5 pt-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Sub-steps ({step.subSteps?.length || 0})
                    </label>
                    <div className="space-y-1">
                      {(step.subSteps || []).map((sub, sIdx) => (
                        <div key={sIdx} className="flex items-center space-x-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                          <span className="text-slate-400">•</span>
                          <span className="flex-1 text-slate-700">{sub}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSubStep(idx, sIdx)}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center space-x-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add a sub-step..."
                        id={`new-substep-${idx}`}
                        className="flex-1 px-3 py-1 bg-white rounded-lg border border-slate-200 text-xs focus:outline-hidden"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSubStep(idx, e.target.value);
                            e.target.value = '';
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.getElementById(`new-substep-${idx}`);
                          if (input) {
                            handleAddSubStep(idx, input.value);
                            input.value = '';
                          }
                        }}
                        className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Tips, Important Notes & Warnings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Tips */}
            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2">
              <div className="flex items-center space-x-2 text-amber-800 font-bold text-xs">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>Pro Tips ({formData.tips.length})</span>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {formData.tips.map((tip, i) => (
                  <div key={i} className="flex items-start justify-between bg-white/90 p-2 rounded-lg border border-amber-200 text-xs text-amber-900">
                    <span className="flex-1 pr-2">{tip}</span>
                    <button type="button" onClick={() => handleRemoveTip(i)} className="text-amber-400 hover:text-amber-700">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center space-x-1 pt-1">
                <input
                  type="text"
                  value={newTip}
                  onChange={(e) => setNewTip(e.target.value)}
                  placeholder="New tip..."
                  className="flex-1 px-2.5 py-1 bg-white rounded-lg border border-amber-200 text-xs focus:outline-hidden"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTip(); } }}
                />
                <button type="button" onClick={handleAddTip} className="px-2 py-1 bg-amber-600 text-white rounded-lg text-xs font-bold">
                  Add
                </button>
              </div>
            </div>

            {/* Notes */}
            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
              <div className="flex items-center space-x-2 text-blue-800 font-bold text-xs">
                <Info className="w-4 h-4 text-blue-600" />
                <span>Important Notes ({formData.important_notes.length})</span>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {formData.important_notes.map((note, i) => (
                  <div key={i} className="flex items-start justify-between bg-white/90 p-2 rounded-lg border border-blue-200 text-xs text-blue-900">
                    <span className="flex-1 pr-2">{note}</span>
                    <button type="button" onClick={() => handleRemoveNote(i)} className="text-blue-400 hover:text-blue-700">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center space-x-1 pt-1">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="New note..."
                  className="flex-1 px-2.5 py-1 bg-white rounded-lg border border-blue-200 text-xs focus:outline-hidden"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddNote(); } }}
                />
                <button type="button" onClick={handleAddNote} className="px-2 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold">
                  Add
                </button>
              </div>
            </div>

            {/* Warnings */}
            <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-2xl space-y-2">
              <div className="flex items-center space-x-2 text-rose-800 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Warnings ({formData.warnings.length})</span>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {formData.warnings.map((warn, i) => (
                  <div key={i} className="flex items-start justify-between bg-white/90 p-2 rounded-lg border border-rose-200 text-xs text-rose-900">
                    <span className="flex-1 pr-2">{warn}</span>
                    <button type="button" onClick={() => handleRemoveWarning(i)} className="text-rose-400 hover:text-rose-700">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center space-x-1 pt-1">
                <input
                  type="text"
                  value={newWarning}
                  onChange={(e) => setNewWarning(e.target.value)}
                  placeholder="New warning..."
                  className="flex-1 px-2.5 py-1 bg-white rounded-lg border border-rose-200 text-xs focus:outline-hidden"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddWarning(); } }}
                />
                <button type="button" onClick={handleAddWarning} className="px-2 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold">
                  Add
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500">
            {formData.is_published ? (
              <span className="inline-flex items-center text-emerald-600 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Will be immediately visible to assigned roles
              </span>
            ) : (
              <span className="inline-flex items-center text-amber-600 font-semibold">
                <Info className="w-3.5 h-3.5 mr-1" />
                Will be saved as unpublished draft
              </span>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center space-x-2 shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving to Database...' : 'Save Manual Section'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SectionEditorModal;
