import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BarChart3,
  Plus,
  Search,
  Edit3,
  Play,
  Pause,
  Lock,
  CheckCircle2,
  ClipboardList,
  MessageSquarePlus,
  History,
  ArrowUp,
  ArrowDown,
  Trash2,
  Shield,
  AlertCircle,
  Loader2,
  X,
  RefreshCw,
  CopyPlus,
  Eye
} from 'lucide-react';
import {
  getCampaignSurveysApi,
  getCampaignSurveyDetailApi,
  createCampaignSurveyApi,
  updateCampaignSurveyApi,
  publishCampaignSurveyApi,
  pauseCampaignSurveyApi,
  closeCampaignSurveyApi,
  createSurveyNewVersionApi,
  addSurveyQuestionApi,
  updateSurveyQuestionApi,
  reorderSurveyQuestionsApi,
  deleteSurveyQuestionApi,
  submitSurveyResponseApi,
  getSurveyAnalyticsApi,
  getSurveyHistoryApi
} from '../../services/campaignSurveysAlertsService.js';

const SURVEY_TYPES = [
  'Public Opinion',
  'Issue Priority Poll',
  'Constituency Sentiment',
  'Volunteer Pulse',
  'Booth Readiness',
  'Other'
];

const QUESTION_TYPE_LABELS = {
  single_choice: 'Single Choice',
  multiple_choice: 'Multiple Choice',
  yes_no: 'Yes / No',
  rating_scale: 'Rating Scale',
  short_text: 'Short Text',
  long_text: 'Long Text'
};

const STATUS_STYLES = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Published: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Paused: 'bg-amber-100 text-amber-800 border-amber-200',
  Closed: 'bg-rose-100 text-rose-800 border-rose-200'
};

function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

const buildEmptySurveyForm = () => ({
  title: '',
  surveyType: 'Public Opinion',
  description: '',
  purpose: '',
  targetAudience: 'Constituency Electors',
  sampleSize: '200',
  startDate: '',
  endDate: '',
  isAnonymous: true,
  allowMultipleSubmissions: false
});

const buildEmptyQuestionForm = () => ({
  questionText: '',
  questionType: 'single_choice',
  optionsText: 'Option 1\nOption 2',
  ratingMin: '1',
  ratingMax: '5',
  isRequired: true
});

export const CampaignAdminSurveysView = ({ campaign, onRefreshCampaign }) => {
  const scope = {
    candidateId: campaign?.candidate?.id,
    campaignId: campaign?.dbId
  };

  const [surveys, setSurveys] = useState([]);
  const [summary, setSummary] = useState({
    totalSurveys: 0,
    draftCount: 0,
    publishedCount: 0,
    pausedCount: 0,
    closedCount: 0,
    totalCollectedResponses: 0,
    totalConfiguredTarget: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Create / Edit Modal
  const [isSurveyModalOpen, setIsSurveyModalOpen] = useState(false);
  const [editingSurvey, setEditingSurvey] = useState(null);
  const [surveyForm, setSurveyForm] = useState(buildEmptySurveyForm);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  // Questions Modal
  const [questionsModalSurvey, setQuestionsModalSurvey] = useState(null);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsLoadError, setQuestionsLoadError] = useState(null);
  const [questionForm, setQuestionForm] = useState(buildEmptyQuestionForm);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionSaving, setQuestionSaving] = useState(false);
  const [questionError, setQuestionError] = useState(null);
  const [questionSuccess, setQuestionSuccess] = useState(null);
  const questionIdempotencyKeyRef = useRef(`qidem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  // Submit Response Modal
  const [responseModalSurvey, setResponseModalSurvey] = useState(null);
  const [responseAnswers, setResponseAnswers] = useState({});
  const [wardNameInput, setWardNameInput] = useState('');
  const [responseSubmitting, setResponseSubmitting] = useState(false);
  const [responseError, setResponseError] = useState(null);

  // Analytics Modal
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // History Modal
  const [historySurvey, setHistorySurvey] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Action spinner per survey ID
  const [busySurveyId, setBusySurveyId] = useState(null);

  const loadSurveys = useCallback(async () => {
    if (!scope.candidateId && !scope.campaignId) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await getCampaignSurveysApi(scope, {
        status: statusFilter,
        surveyType: typeFilter,
        search: searchQuery.trim()
      });
      setSurveys(res.surveys || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load campaign surveys.');
    } finally {
      setIsLoading(false);
    }
  }, [scope.candidateId, scope.campaignId, statusFilter, typeFilter, searchQuery]);

  useEffect(() => {
    loadSurveys();
  }, [loadSurveys]);

  useEffect(() => {
    questionIdempotencyKeyRef.current = `qidem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }, [
    questionsModalSurvey?.id,
    editingQuestionId,
    questionForm.questionText,
    questionForm.questionType,
    questionForm.optionsText,
    questionForm.ratingMin,
    questionForm.ratingMax,
    questionForm.isRequired
  ]);

  const notifySuccess = (msg) => {
    setSuccessBanner(msg);
    setTimeout(() => {
      setSuccessBanner((cur) => (cur === msg ? null : cur));
    }, 5000);
  };

  const openCreateModal = () => {
    setEditingSurvey(null);
    setSurveyForm(buildEmptySurveyForm());
    setFormError(null);
    setIsSurveyModalOpen(true);
  };

  const openEditModal = (srv) => {
    setEditingSurvey(srv);
    setSurveyForm({
      title: srv.title || '',
      surveyType: srv.surveyType || 'Public Opinion',
      description: srv.description || '',
      purpose: srv.purpose || '',
      targetAudience: srv.targetAudience || '',
      sampleSize: srv.sampleSize !== undefined ? String(srv.sampleSize) : '0',
      startDate: srv.startDate || '',
      endDate: srv.endDate || '',
      isAnonymous: srv.isAnonymous !== false,
      allowMultipleSubmissions: Boolean(srv.allowMultipleSubmissions)
    });
    setFormError(null);
    setIsSurveyModalOpen(true);
  };

  const handleSaveSurvey = async (e) => {
    e.preventDefault();
    setFormSaving(true);
    setFormError(null);
    try {
      const payload = {
        title: surveyForm.title.trim(),
        surveyType: surveyForm.surveyType,
        description: surveyForm.description.trim(),
        purpose: surveyForm.purpose.trim(),
        targetAudience: surveyForm.targetAudience.trim(),
        sampleSize: surveyForm.sampleSize === '' ? 0 : Number(surveyForm.sampleSize),
        startDate: surveyForm.startDate || null,
        endDate: surveyForm.endDate || null,
        isAnonymous: Boolean(surveyForm.isAnonymous),
        allowMultipleSubmissions: Boolean(surveyForm.allowMultipleSubmissions)
      };

      if (editingSurvey) {
        await updateCampaignSurveyApi(editingSurvey.id, payload, scope);
        notifySuccess('Survey updated successfully.');
      } else {
        await createCampaignSurveyApi(payload, scope);
        notifySuccess('Survey created in Draft status. Add questions, then Publish when ready.');
      }
      setIsSurveyModalOpen(false);
      await loadSurveys();
      onRefreshCampaign?.();
    } catch (err) {
      setFormError(err.message || 'Failed to save survey.');
    } finally {
      setFormSaving(false);
    }
  };

  const handleStatusAction = async (srv, action) => {
    setBusySurveyId(srv.id);
    setErrorMsg(null);
    try {
      if (action === 'publish') {
        await publishCampaignSurveyApi(srv.id, scope);
        notifySuccess(`Survey "${srv.title}" is now Published.`);
      } else if (action === 'pause') {
        await pauseCampaignSurveyApi(srv.id, scope);
        notifySuccess(`Survey "${srv.title}" paused.`);
      } else if (action === 'close') {
        await closeCampaignSurveyApi(srv.id, scope);
        notifySuccess(`Survey "${srv.title}" closed permanently.`);
      } else if (action === 'new-version') {
        const res = await createSurveyNewVersionApi(srv.id, scope);
        notifySuccess(`Created Draft v${res.survey?.version || ''} for "${srv.title}".`);
      }
      await loadSurveys();
      onRefreshCampaign?.();
    } catch (err) {
      setErrorMsg(err.message || `Action '${action}' failed.`);
    } finally {
      setBusySurveyId(null);
    }
  };

  const openQuestionsModal = async (srv) => {
    setQuestionsModalSurvey(srv);
    setQuestionsLoading(true);
    setQuestionsLoadError(null);
    setQuestionError(null);
    setQuestionSuccess(null);
    setEditingQuestionId(null);
    setQuestionForm(buildEmptyQuestionForm());
    try {
      const res = await getCampaignSurveyDetailApi(srv.id, scope);
      setQuestionsModalSurvey(res.survey);
    } catch (err) {
      setQuestionsLoadError(err.message || 'Failed to load survey details.');
    } finally {
      setQuestionsLoading(false);
    }
  };

  const refreshQuestionsModal = async (surveyId) => {
    const res = await getCampaignSurveyDetailApi(surveyId, scope);
    setQuestionsModalSurvey(res.survey);
    setQuestionsLoadError(null);
    await loadSurveys();
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!questionsModalSurvey || questionSaving || questionsLoading) return;

    const trimmedPrompt = String(questionForm.questionText || '').trim();
    if (!trimmedPrompt) {
      setQuestionError('Question prompt is required and cannot be empty.');
      return;
    }

    const qType = questionForm.questionType;
    let options = [];
    let ratingMin = 1;
    let ratingMax = 5;

    if (qType === 'single_choice' || qType === 'multiple_choice') {
      const seen = new Set();
      for (const line of String(questionForm.optionsText || '').split('\n')) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          options.push(trimmed);
        }
      }
      if (options.length < 2) {
        setQuestionError('Single Choice and Multiple Choice questions require at least 2 distinct non-empty options.');
        return;
      }
    } else if (qType === 'yes_no') {
      options = ['Yes', 'No'];
    } else if (qType === 'rating_scale') {
      ratingMin = questionForm.ratingMin === '' ? 1 : Number(questionForm.ratingMin);
      ratingMax = questionForm.ratingMax === '' ? 5 : Number(questionForm.ratingMax);
      if (!Number.isInteger(ratingMin) || !Number.isInteger(ratingMax) || ratingMin < 0 || ratingMax > 10 || ratingMin >= ratingMax) {
        setQuestionError('Rating scale requires integer Min < Max within 0 to 10.');
        return;
      }
    }

    setQuestionSaving(true);
    setQuestionError(null);
    setQuestionSuccess(null);
    try {
      const payload = {
        questionText: trimmedPrompt,
        questionType: qType,
        options,
        ratingMin,
        ratingMax,
        isRequired: Boolean(questionForm.isRequired)
      };

      if (editingQuestionId) {
        await updateSurveyQuestionApi(questionsModalSurvey.id, editingQuestionId, payload, scope);
        await refreshQuestionsModal(questionsModalSurvey.id);
        setQuestionSuccess('Question updated and saved.');
        notifySuccess('Question updated.');
      } else {
        await addSurveyQuestionApi(
          questionsModalSurvey.id,
          { ...payload, idempotencyKey: questionIdempotencyKeyRef.current },
          scope
        );
        await refreshQuestionsModal(questionsModalSurvey.id);
        setQuestionSuccess('Question added and saved.');
        notifySuccess('Question added to survey.');
      }

      setEditingQuestionId(null);
      setQuestionForm(buildEmptyQuestionForm());
      questionIdempotencyKeyRef.current = `qidem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    } catch (err) {
      setQuestionError(err.message || 'Failed to save question.');
    } finally {
      setQuestionSaving(false);
    }
  };

  const handleEditQuestionClick = (q) => {
    setEditingQuestionId(q.id);
    setQuestionForm({
      questionText: q.questionText || '',
      questionType: q.questionType || 'single_choice',
      optionsText: Array.isArray(q.options) && q.options.length > 0 ? q.options.join('\n') : 'Option 1\nOption 2',
      ratingMin: String(q.ratingMin ?? 1),
      ratingMax: String(q.ratingMax ?? 5),
      isRequired: Boolean(q.isRequired)
    });
    setQuestionError(null);
    setQuestionSuccess(null);
  };

  const handleMoveQuestion = async (index, dir) => {
    if (!questionsModalSurvey?.questions) return;
    const list = [...questionsModalSurvey.questions];
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    setQuestionError(null);
    setQuestionSuccess(null);
    try {
      await reorderSurveyQuestionsApi(
        questionsModalSurvey.id,
        list.map((q) => q.id),
        scope
      );
      await refreshQuestionsModal(questionsModalSurvey.id);
    } catch (err) {
      setQuestionError(err.message || 'Failed to reorder questions.');
    }
  };

  const handleDeleteQuestion = async (q) => {
    if (!questionsModalSurvey) return;
    setQuestionError(null);
    setQuestionSuccess(null);
    try {
      await deleteSurveyQuestionApi(questionsModalSurvey.id, q.id, scope);
      await refreshQuestionsModal(questionsModalSurvey.id);
      setQuestionSuccess('Question deleted.');
      notifySuccess('Question removed.');
    } catch (err) {
      setQuestionError(err.message || 'Failed to delete question.');
    }
  };

  const openSubmitResponseModal = async (srv) => {
    setResponseError(null);
    setResponseAnswers({});
    setWardNameInput('');
    setResponseModalSurvey(srv);
    try {
      const res = await getCampaignSurveyDetailApi(srv.id, scope);
      setResponseModalSurvey(res.survey);
    } catch (err) {
      setResponseError(err.message || 'Failed to load survey form.');
    }
  };

  const handleToggleMultiChoice = (qId, option) => {
    setResponseAnswers((prev) => {
      const cur = Array.isArray(prev[qId]) ? prev[qId] : [];
      const next = cur.includes(option) ? cur.filter((x) => x !== option) : [...cur, option];
      return { ...prev, [qId]: next };
    });
  };

  const handleSubmitResponse = async (e) => {
    e.preventDefault();
    if (!responseModalSurvey) return;
    setResponseSubmitting(true);
    setResponseError(null);
    try {
      await submitSurveyResponseApi(
        responseModalSurvey.id,
        {
          answers: responseAnswers,
          wardName: wardNameInput.trim() || undefined
        },
        scope
      );
      setResponseModalSurvey(null);
      notifySuccess('Survey response recorded and persisted.');
      await loadSurveys();
      onRefreshCampaign?.();
    } catch (err) {
      setResponseError(err.message || 'Failed to record survey response.');
    } finally {
      setResponseSubmitting(false);
    }
  };

  const openAnalyticsModal = async (srv) => {
    setAnalyticsLoading(true);
    setAnalyticsData({ surveyId: srv.id, title: srv.title });
    try {
      const res = await getSurveyAnalyticsApi(srv.id, scope);
      setAnalyticsData(res.analytics);
    } catch (err) {
      setAnalyticsData({ surveyId: srv.id, title: srv.title, error: err.message });
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const openHistoryModal = async (srv) => {
    setHistorySurvey(srv);
    setHistoryLoading(true);
    setHistoryItems([]);
    try {
      const res = await getSurveyHistoryApi(srv.id, scope);
      setHistoryItems(res.history || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to fetch survey audit history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const isQuestionMutationLocked = Boolean(
    questionsModalSurvey &&
      (questionsModalSurvey.status === 'Closed' ||
        (questionsModalSurvey.status === 'Published' && Number(questionsModalSurvey.responseCount || 0) > 0))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header + Real PostgreSQL KPIs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Opinion Polling & Field Intelligence</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">PostgreSQL Persistent</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Opinion Surveys & Polling</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Design structured voter opinion surveys, manage publication lifecycles, collect privacy-safe responses, and inspect collected polling totals.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={loadSurveys}
              disabled={isLoading}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Survey</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-slate-500 font-bold">Total Surveys</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{summary.totalSurveys}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {summary.draftCount} Draft • {summary.pausedCount} Paused • {summary.closedCount} Closed
            </div>
          </div>
          <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200">
            <div className="text-emerald-800 font-bold">Published Polls</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{summary.publishedCount}</div>
            <div className="text-[10px] text-emerald-700/80 mt-0.5">Active collection open</div>
          </div>
          <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200">
            <div className="text-blue-900 font-bold">Collected Responses</div>
            <div className="text-2xl font-black text-blue-700 mt-1">{summary.totalCollectedResponses.toLocaleString('en-IN')}</div>
            <div className="text-[10px] text-blue-700/80 mt-0.5">Actual persisted submissions</div>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-slate-600 font-bold">Configured Target Sample</div>
            <div className="text-2xl font-black text-slate-800 mt-1">{summary.totalConfiguredTarget.toLocaleString('en-IN')}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Target sample across surveys</div>
          </div>
        </div>
      </div>

      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button onClick={() => setSuccessBanner(null)} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-600 hover:text-rose-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search surveys by title, purpose, or description..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Paused">Paused</option>
            <option value="Closed">Closed</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by survey type"
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700"
          >
            <option value="All">All Types</option>
            {SURVEY_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Survey List */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Loading PostgreSQL survey records...</p>
        </div>
      ) : surveys.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <BarChart3 className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800 text-sm">No Opinion Surveys Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No surveys match your current filter for this campaign. Create a Draft survey to design questions and start collecting feedback.
          </p>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Survey</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {surveys.map((srv) => {
            const busy = busySurveyId === srv.id;
            return (
              <div
                key={srv.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${STATUS_STYLES[srv.status] || STATUS_STYLES.Draft}`}>
                        {srv.status}
                      </span>
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[11px] font-semibold">
                        {srv.surveyType}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 ${
                        srv.isAnonymous ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                      }`}>
                        <Shield className="w-3 h-3" />
                        {srv.isAnonymous ? 'Anonymous Collection' : 'Identified Collection'}
                      </span>
                      {srv.version > 1 && (
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-[11px] font-semibold">
                          v{srv.version}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-slate-900">{srv.title}</h3>
                    {srv.description && (
                      <p className="text-xs text-slate-600">{srv.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
                      <span>Questions: <strong className="text-slate-800">{srv.questionCount}</strong></span>
                      <span>Collected Responses: <strong className="text-blue-700">{srv.responseCount}</strong></span>
                      <span>Target Sample: <strong className="text-slate-800">{srv.sampleSize > 0 ? srv.sampleSize : 'Not set'}</strong></span>
                      {(srv.startDate || srv.endDate) && (
                        <span>Window: <strong className="text-slate-700">{srv.startDate || 'Any'} → {srv.endDate || 'Open'}</strong></span>
                      )}
                      <span>Duplicates: <strong className="text-slate-700">{srv.allowMultipleSubmissions ? 'Allowed' : '1 per respondent'}</strong></span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                    <button
                      onClick={() => openQuestionsModal(srv)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                      <span>Questions ({srv.questionCount})</span>
                    </button>

                    {srv.status !== 'Closed' && (
                      <button
                        onClick={() => openEditModal(srv)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}

                    {(srv.status === 'Draft' || srv.status === 'Paused') && (
                      <button
                        onClick={() => handleStatusAction(srv, 'publish')}
                        disabled={busy}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{srv.status === 'Paused' ? 'Resume' : 'Publish'}</span>
                      </button>
                    )}

                    {srv.status === 'Published' && (
                      <>
                        <button
                          onClick={() => openSubmitResponseModal(srv)}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" />
                          <span>Record Response</span>
                        </button>
                        <button
                          onClick={() => handleStatusAction(srv, 'pause')}
                          disabled={busy}
                          className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </button>
                      </>
                    )}

                    {srv.status !== 'Closed' && (
                      <button
                        onClick={() => handleStatusAction(srv, 'close')}
                        disabled={busy}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Close</span>
                      </button>
                    )}

                    <button
                      onClick={() => openAnalyticsModal(srv)}
                      className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Polling Results</span>
                    </button>

                    <button
                      onClick={() => openHistoryModal(srv)}
                      className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>History</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Survey Modal */}
      {isSurveyModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">
                  {editingSurvey ? 'Edit Survey Details' : 'Create Opinion Survey (Draft)'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {editingSurvey
                    ? `Updating "${editingSurvey.title}"`
                    : 'Surveys start in Draft and are never auto-published until you explicitly click Publish.'}
                </p>
              </div>
              <button onClick={() => setIsSurveyModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveSurvey} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Survey Title *</label>
                <input
                  type="text"
                  required
                  value={surveyForm.title}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Ward Drinking Water & Civic Priorities Poll"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Survey Type</label>
                  <select
                    value={surveyForm.surveyType}
                    onChange={(e) => setSurveyForm((p) => ({ ...p, surveyType: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {SURVEY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Sample Size</label>
                  <input
                    type="number"
                    min="0"
                    value={surveyForm.sampleSize}
                    onChange={(e) => setSurveyForm((p) => ({ ...p, sampleSize: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={surveyForm.startDate}
                    onChange={(e) => setSurveyForm((p) => ({ ...p, startDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={surveyForm.endDate}
                    onChange={(e) => setSurveyForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Purpose / Research Goal</label>
                <input
                  type="text"
                  value={surveyForm.purpose}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, purpose: e.target.value }))}
                  placeholder="e.g., Measure priority ranking among local infrastructure issues"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={surveyForm.description}
                  onChange={(e) => setSurveyForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Instructions or scope details for this poll..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={surveyForm.isAnonymous}
                    disabled={Boolean(editingSurvey && editingSurvey.responseCount > 0)}
                    onChange={(e) => setSurveyForm((p) => ({ ...p, isAnonymous: e.target.checked }))}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="text-slate-800">Anonymous Response Collection</strong>
                    <span className="block text-[11px] text-slate-500">
                      When enabled, respondent identity, user ID, and voter ID are strictly NOT stored with answers.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={surveyForm.allowMultipleSubmissions}
                    onChange={(e) => setSurveyForm((p) => ({ ...p, allowMultipleSubmissions: e.target.checked }))}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="text-slate-800">Allow Multiple Submissions per Actor</strong>
                    <span className="block text-[11px] text-slate-500">
                      Leave unchecked to enforce single submission per authenticated respondent/key.
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSurveyModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSaving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {formSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingSurvey ? 'Save Changes' : 'Save Draft Survey'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Questions Builder Modal */}
      {questionsModalSurvey && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">
                  Survey Questions — {questionsModalSurvey.title}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Status: <strong>{questionsModalSurvey.status}</strong> • Collected Responses: <strong>{questionsModalSurvey.responseCount || 0}</strong>
                </p>
              </div>
              <button onClick={() => setQuestionsModalSurvey(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {isQuestionMutationLocked && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  <strong>Schema Locked:</strong> This survey has collected responses ({questionsModalSurvey.responseCount}) or is Closed. Existing questions cannot be destructively modified or deleted.
                </span>
                <button
                  onClick={async () => {
                    await handleStatusAction(questionsModalSurvey, 'new-version');
                    setQuestionsModalSurvey(null);
                  }}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  <span>Create New Draft Version</span>
                </button>
              </div>
            )}

            {questionSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{questionSuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setQuestionSuccess(null)}
                  className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {questionError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                {questionError}
              </div>
            )}

            {/* Existing Questions List */}
            {questionsLoading ? (
              <div className="py-6 text-center text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-blue-600" />
                Loading questions...
              </div>
            ) : questionsLoadError ? (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="font-semibold">{questionsLoadError}</div>
                <button
                  type="button"
                  onClick={() => openQuestionsModal(questionsModalSurvey)}
                  className="px-3 py-1.5 bg-white border border-rose-300 text-rose-800 font-bold rounded-lg inline-flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {(questionsModalSurvey.questions || []).length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">
                    No questions configured yet. Add at least one question below before publishing.
                  </div>
                ) : (
                  questionsModalSurvey.questions.map((q, idx) => (
                    <div key={q.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-900">
                          {idx + 1}. {q.questionText}{' '}
                          {q.isRequired && <span className="text-rose-600">*</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="px-2 py-0.5 bg-white border border-slate-200 rounded font-semibold text-slate-700">
                            {QUESTION_TYPE_LABELS[q.questionType] || q.questionType}
                          </span>
                          {Array.isArray(q.options) && q.options.length > 0 && (
                            <span>Options: {q.options.join(' | ')}</span>
                          )}
                          {q.questionType === 'rating_scale' && (
                            <span>Scale: {q.ratingMin} to {q.ratingMax}</span>
                          )}
                          <span>Answers recorded: <strong>{q.answerCount || 0}</strong></span>
                        </div>
                      </div>
                      {!isQuestionMutationLocked && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, -1)}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, 1)}
                            disabled={idx === questionsModalSurvey.questions.length - 1}
                            title="Move Down"
                            className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditQuestionClick(q)}
                            title="Edit Question"
                            className="p-1.5 bg-white border border-slate-200 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q)}
                            disabled={Number(q.answerCount || 0) > 0}
                            title={Number(q.answerCount || 0) > 0 ? 'Cannot delete question with responses' : 'Delete Question'}
                            className="p-1.5 bg-white border border-slate-200 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Add / Edit Question Form */}
            {!isQuestionMutationLocked && !questionsLoadError && (
              <form onSubmit={handleSaveQuestion} className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl space-y-3 text-xs">
                <div className="font-black text-slate-900">
                  {editingQuestionId ? 'Edit Question' : 'Add New Question'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Question Prompt *</label>
                    <input
                      type="text"
                      required
                      value={questionForm.questionText}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, questionText: e.target.value }))}
                      placeholder="e.g., What is your top civic priority in this ward?"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Question Type</label>
                    <select
                      value={questionForm.questionType}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        setQuestionError(null);
                        setQuestionForm((p) => ({
                          ...p,
                          questionType: nextType,
                          optionsText:
                            (nextType === 'single_choice' || nextType === 'multiple_choice') && !String(p.optionsText || '').trim()
                              ? 'Option 1\nOption 2'
                              : p.optionsText
                        }));
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      {Object.entries(QUESTION_TYPE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {(questionForm.questionType === 'single_choice' || questionForm.questionType === 'multiple_choice') && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Answer Options (one per line, min 2)</label>
                    <textarea
                      rows={3}
                      value={questionForm.optionsText}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, optionsText: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-mono"
                    />
                  </div>
                )}

                {questionForm.questionType === 'yes_no' && (
                  <div className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-[11px] text-slate-600">
                    Answer options are automatically configured as <strong>Yes</strong> and <strong>No</strong>.
                  </div>
                )}

                {questionForm.questionType === 'rating_scale' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Min Rating</label>
                      <input
                        type="number"
                        min="0"
                        max="9"
                        value={questionForm.ratingMin}
                        onChange={(e) => setQuestionForm((p) => ({ ...p, ratingMin: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Max Rating</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={questionForm.ratingMax}
                        onChange={(e) => setQuestionForm((p) => ({ ...p, ratingMax: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={questionForm.isRequired}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, isRequired: e.target.checked }))}
                    />
                    <span>Required question</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {editingQuestionId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestionId(null);
                          setQuestionForm(buildEmptyQuestionForm());
                          setQuestionError(null);
                        }}
                        className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={questionSaving || questionsLoading}
                      className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {questionSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>
                        {questionSaving
                          ? (editingQuestionId ? 'Updating...' : 'Saving...')
                          : (editingQuestionId ? 'Update Question' : 'Add Question')}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Submit Response Modal */}
      {responseModalSurvey && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">Record Survey Response</h3>
                <p className="text-[11px] text-slate-500">{responseModalSurvey.title}</p>
              </div>
              <button onClick={() => setResponseModalSurvey(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              responseModalSurvey.isAnonymous
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}>
              <Shield className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                {responseModalSurvey.isAnonymous
                  ? 'Anonymous Mode: Respondent identity and user/voter identifiers are NOT recorded with answers.'
                  : 'Identified Mode: Submission actor is recorded for internal campaign verification.'}
              </div>
            </div>

            {responseModalSurvey.actorHasSubmitted && !responseModalSurvey.allowMultipleSubmissions && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-semibold">
                You have already submitted a response to this survey under its single-submission policy.
              </div>
            )}

            {responseError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                {responseError}
              </div>
            )}

            <form onSubmit={handleSubmitResponse} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Ward / Locality (Optional, non-identifying)</label>
                <input
                  type="text"
                  value={wardNameInput}
                  onChange={(e) => setWardNameInput(e.target.value)}
                  placeholder="e.g., Ward 14"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {(responseModalSurvey.questions || []).map((q, idx) => (
                <div key={q.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="font-bold text-slate-900">
                    {idx + 1}. {q.questionText} {q.isRequired && <span className="text-rose-600">*</span>}
                  </div>

                  {q.questionType === 'single_choice' && (
                    <div className="space-y-1.5">
                      {(q.options || []).map((opt) => (
                        <label key={opt} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={opt}
                            checked={responseAnswers[q.id] === opt}
                            onChange={() => setResponseAnswers((p) => ({ ...p, [q.id]: opt }))}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.questionType === 'multiple_choice' && (
                    <div className="space-y-1.5">
                      {(q.options || []).map((opt) => {
                        const checked = Array.isArray(responseAnswers[q.id]) && responseAnswers[q.id].includes(opt);
                        return (
                          <label key={opt} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleMultiChoice(q.id, opt)}
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {q.questionType === 'yes_no' && (
                    <div className="flex gap-4">
                      {['Yes', 'No'].map((opt) => (
                        <label key={opt} className="flex items-center gap-1.5 cursor-pointer font-semibold">
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={opt}
                            checked={responseAnswers[q.id] === opt}
                            onChange={() => setResponseAnswers((p) => ({ ...p, [q.id]: opt }))}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.questionType === 'rating_scale' && (
                    <div className="flex flex-wrap gap-2">
                      {Array.from(
                        { length: Math.max(1, (q.ratingMax || 5) - (q.ratingMin || 1) + 1) },
                        (_, i) => (q.ratingMin || 1) + i
                      ).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setResponseAnswers((p) => ({ ...p, [q.id]: num }))}
                          className={`w-9 h-9 rounded-lg font-bold border cursor-pointer ${
                            responseAnswers[q.id] === num
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  )}

                  {q.questionType === 'short_text' && (
                    <input
                      type="text"
                      maxLength={300}
                      value={responseAnswers[q.id] || ''}
                      onChange={(e) => setResponseAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Enter concise response..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  )}

                  {q.questionType === 'long_text' && (
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={responseAnswers[q.id] || ''}
                      onChange={(e) => setResponseAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Enter detailed feedback..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  )}
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setResponseModalSurvey(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    responseSubmitting ||
                    (responseModalSurvey.actorHasSubmitted && !responseModalSurvey.allowMultipleSubmissions)
                  }
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {responseSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Submit Response</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Polling Analytics Modal */}
      {analyticsData && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">Polling Results — {analyticsData.title}</h3>
                <p className="text-[11px] text-slate-500">
                  Collected Responses Only • Aggregated directly from PostgreSQL without respondent PII
                </p>
              </div>
              <button onClick={() => setAnalyticsData(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {analyticsLoading ? (
              <div className="py-10 text-center text-xs text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-600" />
                Computing SQL polling aggregation...
              </div>
            ) : analyticsData.error ? (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs">{analyticsData.error}</div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                    <div className="text-blue-800 font-bold">Collected Responses</div>
                    <div className="text-xl font-black text-blue-900 mt-0.5">{analyticsData.totalResponses}</div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="text-slate-600 font-bold">Target Sample</div>
                    <div className="text-xl font-black text-slate-900 mt-0.5">{analyticsData.sampleSize || '—'}</div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="text-slate-600 font-bold">Target Progress</div>
                    <div className="text-xl font-black text-slate-900 mt-0.5">
                      {analyticsData.targetCompletionPct !== null ? `${analyticsData.targetCompletionPct}%` : '—'}
                    </div>
                  </div>
                </div>

                {Array.isArray(analyticsData.caveats) && analyticsData.caveats.length > 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-1">
                    {analyticsData.caveats.map((c, i) => (
                      <div key={i}>• {c}</div>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  {(analyticsData.questions || []).map((q, idx) => (
                    <div key={q.questionId} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-slate-900">{idx + 1}. {q.questionText}</div>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {q.responsesCount} response{q.responsesCount === 1 ? '' : 's'}
                        </span>
                      </div>

                      {Array.isArray(q.breakdown) && (
                        <div className="space-y-2">
                          {q.breakdown.map((b) => {
                            const pct = b.percentage ?? b.percentageOfRespondents;
                            return (
                              <div key={b.option} className="space-y-1">
                                <div className="flex justify-between text-[11px]">
                                  <span className="font-semibold text-slate-700">{b.option}</span>
                                  <span className="font-bold text-slate-900">
                                    {b.count} {pct !== null && pct !== undefined ? `(${pct}%)` : ''}
                                  </span>
                                </div>
                                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-blue-600 rounded-full"
                                    style={{ width: `${pct || 0}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {q.questionType === 'rating_scale' && (
                        <div className="space-y-2">
                          <div className="font-bold text-purple-800">
                            Average Rating: {q.averageRating !== null ? `${q.averageRating} / ${q.ratingMax}` : 'No ratings yet'}
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {(q.distribution || []).map((d) => (
                              <div key={d.score} className="p-2 bg-white border border-slate-200 rounded-lg text-center">
                                <div className="font-bold text-slate-700">★ {d.score}</div>
                                <div className="font-black text-slate-900">{d.count}</div>
                                <div className="text-[10px] text-slate-400">
                                  {d.percentage !== null ? `${d.percentage}%` : '—'}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(q.questionType === 'short_text' || q.questionType === 'long_text') && (
                        <div className="space-y-1">
                          {(q.recentTextResponses || []).length === 0 ? (
                            <div className="text-slate-400 italic">No text responses recorded.</div>
                          ) : (
                            q.recentTextResponses.map((txt, i) => (
                              <div key={i} className="p-2 bg-white border border-slate-200 rounded-lg text-slate-700">
                                “{txt}”
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Survey History Modal */}
      {historySurvey && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl max-h-[85vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">Survey Audit History</h3>
                <p className="text-[11px] text-slate-500">{historySurvey.title}</p>
              </div>
              <button onClick={() => setHistorySurvey(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {historyLoading ? (
              <div className="py-8 text-center text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-blue-600" />
                Loading history...
              </div>
            ) : historyItems.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">No history entries yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {historyItems.map((h) => (
                  <div key={h.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-slate-900">{h.action}</span>
                      <span className="text-[11px] text-slate-400">{formatDateTime(h.createdAt)}</span>
                    </div>
                    {h.remarks && <div className="text-slate-600">{h.remarks}</div>}
                    <div className="text-[11px] text-slate-500">
                      Actor: <strong>{h.actorName || h.actorId}</strong> ({h.actorRole || 'user'})
                      {h.previousStatus && h.newStatus && h.previousStatus !== h.newStatus
                        ? ` • ${h.previousStatus} → ${h.newStatus}`
                        : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
