// src/components/volunteers/VolunteerTaskModal.jsx

import React, { useState } from 'react';
import {
  CheckSquare,
  Clock,
  MapPin,
  AlertCircle,
  X,
  Camera,
  CheckCircle2,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export const VolunteerTaskModal = ({
  task,
  isOpen,
  onClose,
  onUpdateTaskStatus
}) => {
  if (!isOpen || !task) return null;

  const [status, setStatus] = useState(task.status);
  const [notes, setNotes] = useState(task.notes || '');
  const [householdsCovered, setHouseholdsCovered] = useState(task.completedHouseholds || 0);
  const [photoProof, setPhotoProof] = useState(task.photoProof || '');

  const priorityColors = {
    High: 'bg-rose-100 text-rose-800 border-rose-200',
    Medium: 'bg-amber-100 text-amber-800 border-amber-200',
    Normal: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  };

  const handleSave = () => {
    onUpdateTaskStatus(task.id, status, {
      notes,
      completedHouseholds: Number(householdsCovered),
      photoProof: photoProof || (status === 'Completed' ? 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=400&auto=format&fit=crop&q=80' : null)
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-100 text-blue-700 rounded-2xl">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${priorityColors[task.priority] || priorityColors.Normal}`}>
                {task.priority} Priority
              </span>
              <h3 className="text-base font-black text-slate-900 mt-1">{task.title}</h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Task Details */}
        <div className="space-y-3 text-xs">
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
            <p className="text-slate-700 leading-relaxed font-medium">{task.description}</p>
            
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 text-slate-600">
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-800">{task.location}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-800">{task.time}</span>
              </div>
            </div>
          </div>

          {/* Interactive Status Transition Lifecycle */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Task Status Lifecycle *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['Pending', 'In Progress', 'Completed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`py-2 px-2.5 rounded-xl font-black text-xs text-center transition-all border ${
                    status === st
                      ? st === 'Completed'
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                        : st === 'In Progress'
                        ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                        : 'bg-amber-500 text-white border-amber-600 shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  {st === 'Completed' && '✓ '}
                  {st === 'In Progress' && '⚡ '}
                  {st === 'Pending' && '⏳ '}
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Progress / Households if applicable */}
          {task.targetHouseholds && (
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <span>Households Covered:</span>
                <span className="text-blue-600">{householdsCovered} / {task.targetHouseholds}</span>
              </div>
              <input
                type="number"
                min="0"
                max={task.targetHouseholds}
                value={householdsCovered}
                onChange={(e) => setHouseholdsCovered(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>
          )}

          {/* Field Notes */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Field Completion Notes / Feedback
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Completed visit to Street 4 & 5. Distributed 30 pamphlets..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs transition-all text-xs flex items-center space-x-1.5"
          >
            <span>Update Task</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
