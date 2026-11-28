import React from 'react';
import { PlusCircle, Check, Loader2, ShieldCheck } from 'lucide-react';

export default function DoorKnockCanvassModal({
  isOpen,
  onClose,
  canvasserName = 'Volunteer',
  assignedBoothLabel = '',
  form,
  onChangeForm,
  onSubmit,
  isSubmitting = false,
  errorMessage = null
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        if (!isSubmitting) onClose?.();
      }}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Log Door Knock &amp; Voter Sentiment</h3>
              <span className="text-xs text-slate-500">
                Canvasser: <strong>{canvasserName || 'Volunteer'}</strong>
                {assignedBoothLabel ? ` • ${assignedBoothLabel}` : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-lg px-1.5 py-0.5 rounded-lg disabled:opacity-40 cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
            {errorMessage}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Voter / Resident Name
              </label>
              <input
                type="text"
                required
                disabled={isSubmitting}
                placeholder="e.g. Ramesh Kumar"
                value={form.voterName}
                onChange={(e) => onChangeForm({ ...form, voterName: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                House / Door #
              </label>
              <input
                type="text"
                required
                disabled={isSubmitting}
                placeholder="e.g. D-32/14"
                value={form.houseNo}
                onChange={(e) => onChangeForm({ ...form, houseNo: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Doorstep Address / Lane
            </label>
            <input
              type="text"
              disabled={isSubmitting}
              placeholder="e.g. Ghat Sanskrit Marg, Dashaswamedh"
              value={form.address}
              onChange={(e) => onChangeForm({ ...form, address: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>

          {/* Sentiment Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Voter Sentiment Observed
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onChangeForm({ ...form, sentiment: 'Supporter' })}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer disabled:opacity-60 ${
                  form.sentiment === 'Supporter'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20 font-black'
                    : 'bg-slate-50 border-slate-200 text-slate-600 font-bold hover:bg-slate-100'
                }`}
              >
                <span className="text-lg block mb-1">👍</span>
                <span className="text-xs">Supporter</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onChangeForm({ ...form, sentiment: 'Undecided' })}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer disabled:opacity-60 ${
                  form.sentiment === 'Undecided'
                    ? 'bg-amber-50 border-amber-500 text-amber-800 ring-2 ring-amber-500/20 font-black'
                    : 'bg-slate-50 border-slate-200 text-slate-600 font-bold hover:bg-slate-100'
                }`}
              >
                <span className="text-lg block mb-1">🤔</span>
                <span className="text-xs">Undecided</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onChangeForm({ ...form, sentiment: 'Opposition' })}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer disabled:opacity-60 ${
                  form.sentiment === 'Opposition'
                    ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20 font-black'
                    : 'bg-slate-50 border-slate-200 text-slate-600 font-bold hover:bg-slate-100'
                }`}
              >
                <span className="text-lg block mb-1">👎</span>
                <span className="text-xs">Opposition</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Doorstep Feedback &amp; Key Concerns
            </label>
            <textarea
              rows={2}
              disabled={isSubmitting}
              placeholder="e.g. Concerned about sewer drainage and drinking water pressure in morning hours..."
              value={form.feedbackNotes}
              onChange={(e) => onChangeForm({ ...form, feedbackNotes: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>

          {/* Privacy Notice */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-start gap-2 text-[11px] text-slate-700 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p>
              <strong>Privacy Notice:</strong> Doorstep information is recorded strictly for authorized campaign administration and voluntary resident engagement. Do not collect or enter sensitive personal identifiers.
            </p>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black shadow-md transition-all flex items-center space-x-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Doorstep Log...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save &amp; Sync Log</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
