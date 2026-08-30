// src/components/volunteers/VolunteerStartSurveyModal.jsx

import React, { useState } from 'react';
import {
  ClipboardList,
  X,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  MapPin
} from 'lucide-react';

export const VolunteerStartSurveyModal = ({
  survey,
  isOpen,
  onClose,
  onSubmitSurvey
}) => {
  if (!isOpen || !survey) return null;

  const [answers, setAnswers] = useState({});
  const [voterName, setVoterName] = useState('');
  const [voterPhone, setVoterPhone] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSelectOption = (questionId, option) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: option
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      onSubmitSurvey(survey.id, {
        voterName,
        voterPhone,
        houseNumber,
        answers,
        submittedAt: new Date().toISOString()
      });
      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
        // Reset
        setAnswers({});
        setVoterName('');
        setVoterPhone('');
        setHouseNumber('');
      }, 1200);
    }, 400);
  };

  const isFormComplete = survey.questions.every((q) => answers[q.id]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-5 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-purple-100 text-purple-700 rounded-2xl">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                Survey Form • {survey.completedCount} / {survey.assignedCount} Completed
              </span>
              <h3 className="text-base font-black text-slate-900 mt-0.5">{survey.title}</h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="py-10 text-center space-y-3 animate-in zoom-in-95">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-black text-slate-900">Survey Response Submitted!</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Tally updated to {survey.completedCount + 1} completed responses. Great work!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            
            {/* Optional Voter Identity */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                Respondent Information (Optional / Anonymized)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Voter Name (Optional)"
                  value={voterName}
                  onChange={(e) => setVoterName(e.target.value)}
                  className="p-2 bg-white border border-slate-200 rounded-xl outline-hidden focus:ring-1 focus:ring-purple-500"
                />
                <input
                  type="tel"
                  placeholder="Mobile (Optional)"
                  value={voterPhone}
                  onChange={(e) => setVoterPhone(e.target.value)}
                  className="p-2 bg-white border border-slate-200 rounded-xl outline-hidden focus:ring-1 focus:ring-purple-500"
                />
                <input
                  type="text"
                  placeholder="House / Street No."
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  className="p-2 bg-white border border-slate-200 rounded-xl outline-hidden focus:ring-1 focus:ring-purple-500"
                />
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
              {survey.questions.map((q, idx) => (
                <div key={q.id} className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2">
                  <span className="font-extrabold text-slate-900 block">
                    Q{idx + 1}. {q.text}
                  </span>
                  <div className="space-y-1.5">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectOption(q.id, opt)}
                        className={`w-full text-left p-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                          answers[q.id] === opt
                            ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-100'
                        }`}
                      >
                        <span>{opt}</span>
                        {answers[q.id] === opt && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Submit Action */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-[11px] text-slate-500 font-medium">
                {Object.keys(answers).length} of {survey.questions.length} answered
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isFormComplete || isSubmitting}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl shadow-xs transition-all flex items-center space-x-1.5 disabled:opacity-40"
                >
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Survey'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
