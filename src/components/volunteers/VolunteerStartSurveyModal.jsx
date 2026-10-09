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

  const rawQuestions = survey.questions || [];

  // Helper to parse/unconcatenate options if needed
  const getQuestionOptions = (q) => {
    if (!q || !q.options) return [];
    let opts = q.options;
    if (typeof opts === 'string') {
      if (opts.includes(',')) {
        return opts.split(',').map((s) => s.trim()).filter(Boolean);
      }
      const matches = opts.match(/[A-Z][a-z0-9\s&-/]*?(?=[A-Z]|$)/g);
      return matches ? matches.map((s) => s.trim()).filter(Boolean) : [opts];
    }
    if (Array.isArray(opts)) {
      const expanded = [];
      for (const item of opts) {
        if (typeof item === 'string' && item.length > 25 && !item.includes(',') && /[a-z][A-Z]/.test(item)) {
          const matches = item.match(/[A-Z][a-z0-9\s&-/]*?(?=[A-Z]|$)/g);
          if (matches && matches.length > 1) {
            expanded.push(...matches.map((s) => s.trim()).filter(Boolean));
            continue;
          }
        }
        expanded.push(item);
      }
      return expanded;
    }
    return [];
  };

  const questions = rawQuestions.map((q) => ({
    ...q,
    options: getQuestionOptions(q)
  }));

  const [answers, setAnswers] = useState({});
  const [voterName, setVoterName] = useState('');
  const [voterPhone, setVoterPhone] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleSelectOption = (questionId, option, isMultiple = false) => {
    setAnswers((prev) => {
      if (isMultiple) {
        const current = Array.isArray(prev[questionId]) ? prev[questionId] : [];
        if (current.includes(option)) {
          return { ...prev, [questionId]: current.filter((o) => o !== option) };
        } else {
          return { ...prev, [questionId]: [...current, option] };
        }
      } else {
        return { ...prev, [questionId]: option };
      }
    });
  };

  const handleTextAnswer = (questionId, textValue) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: textValue
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    // Validate required questions
    const unanswered = questions.filter((q) => {
      const ans = answers[q.id];
      if (ans === undefined || ans === null || ans === '') return true;
      if (Array.isArray(ans) && ans.length === 0) return true;
      return false;
    });

    if (unanswered.length > 0) {
      setIsSubmitting(false);
      setErrorMessage('Please answer all questions before submitting the survey.');
      return;
    }

    try {
      await onSubmitSurvey(survey.id, {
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
    } catch (err) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Failed to submit survey. Please try again.');
    }
  };

  const answeredCount = questions.filter((q) => {
    const ans = answers[q.id];
    if (ans === undefined || ans === null || ans === '') return false;
    if (Array.isArray(ans) && ans.length === 0) return false;
    return true;
  }).length;

  const isFormComplete = questions.length > 0 && answeredCount === questions.length;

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
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                {errorMessage}
              </div>
            )}
            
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
              {questions.map((q, idx) => {
                const isMultiple = q.type === 'checkbox' || q.multiple === true;
                const options = q.options || [];
                const hasOptions = options.length > 0;

                return (
                  <div key={q.id || idx} className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex items-start justify-between">
                      <span className="font-extrabold text-slate-900 block">
                        Q{idx + 1}. {q.text}
                      </span>
                      {isMultiple && (
                        <span className="text-[10px] text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md font-semibold">
                          Multiple choice
                        </span>
                      )}
                    </div>

                    {hasOptions ? (
                      <div className="space-y-1.5">
                        {options.map((opt) => {
                          const selected = isMultiple
                            ? Array.isArray(answers[q.id]) && answers[q.id].includes(opt)
                            : answers[q.id] === opt;

                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleSelectOption(q.id, opt, isMultiple)}
                              className={`w-full text-left p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                                selected
                                  ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-100'
                              }`}
                            >
                              <span>{opt}</span>
                              {selected && <CheckCircle2 className="w-3.5 h-3.5" />}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        rows={2}
                        placeholder="Enter response or feedback..."
                        value={answers[q.id] || ''}
                        onChange={(e) => handleTextAnswer(q.id, e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-hidden focus:ring-1 focus:ring-purple-500 text-xs text-slate-800"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Submit Action */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-[11px] text-slate-500 font-medium">
                {answeredCount} of {questions.length} answered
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
