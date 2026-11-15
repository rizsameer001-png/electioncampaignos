import React, { useState, useEffect } from 'react';
import {
  Target,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  User,
  Calendar,
  Layers,
  Filter,
  Search,
  Check,
  X,
  ArrowUpRight,
  ShieldCheck,
  Flag,
  Activity,
  History
} from 'lucide-react';

export const CampaignPlanView = ({ campaign }) => {
  const candidateId = campaign?.candidate?.id || campaign?.id || 'cand_1794062171646_1704fb';
  
  const [overview, setOverview] = useState(null);
  const [objectives, setObjectives] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [phases, setPhases] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'objectives' | 'phases' | 'milestones' | 'history'

  // Modals state
  const [isObjModalOpen, setIsObjModalOpen] = useState(false);
  const [isMilModalOpen, setIsMilModalOpen] = useState(false);
  const [editingObj, setEditingObj] = useState(null);
  const [editingMil, setEditingMil] = useState(null);

  // Form states
  const [objForm, setObjForm] = useState({
    title: '',
    description: '',
    category: 'Field Operations',
    priority: 'Medium',
    measurableTarget: '',
    targetDate: '',
    responsibleName: '',
    status: 'Not Started',
    notes: '',
    blockerReason: ''
  });

  const [milForm, setMilForm] = useState({
    objectiveId: '',
    title: '',
    description: '',
    priority: 'Medium',
    targetDate: '',
    responsibleName: '',
    status: 'Not Started',
    notes: '',
    electionPhaseId: ''
  });

  const fetchStrategicData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [resOv, resObj, resMil, resPh, resHist] = await Promise.all([
        fetch(`/api/strategic-plan/${candidateId}/overview`, { headers }),
        fetch(`/api/strategic-plan/${candidateId}/objectives`, { headers }),
        fetch(`/api/strategic-plan/${candidateId}/milestones`, { headers }),
        fetch(`/api/strategic-plan/${candidateId}/election-phases`, { headers }),
        fetch(`/api/strategic-plan/${candidateId}/audit-history`, { headers })
      ]);

      const dataOv = await resOv.json();
      const dataObj = await resObj.json();
      const dataMil = await resMil.json();
      const dataPh = await resPh.json();
      const dataHist = await resHist.json();

      if (dataOv.success) setOverview(dataOv.metrics);
      if (dataObj.success) setObjectives(dataObj.objectives || []);
      if (dataMil.success) setMilestones(dataMil.milestones || []);
      if (dataPh.success) setPhases(dataPh.phases || []);
      if (dataHist.success) setAuditHistory(dataHist.history || []);
    } catch (err) {
      console.error('Failed to load strategic master plan data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStrategicData();
  }, [candidateId]);

  const handleSaveObjective = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingObj 
        ? `/api/strategic-plan/${candidateId}/objectives/${editingObj.objective_id}`
        : `/api/strategic-plan/${candidateId}/objectives`;
      const method = editingObj ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(objForm)
      });
      const data = await res.json();
      if (data.success) {
        setIsObjModalOpen(false);
        setEditingObj(null);
        setObjForm({
          title: '', description: '', category: 'Field Operations', priority: 'Medium',
          measurableTarget: '', targetDate: '', responsibleName: '', status: 'Not Started', notes: '', blockerReason: ''
        });
        fetchStrategicData();
      } else {
        alert(data.error || 'Failed to save objective');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveMilestone = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingMil
        ? `/api/strategic-plan/${candidateId}/milestones/${editingMil.milestone_id}`
        : `/api/strategic-plan/${candidateId}/milestones`;
      const method = editingMil ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(milForm)
      });
      const data = await res.json();
      if (data.success) {
        setIsMilModalOpen(false);
        setEditingMil(null);
        setMilForm({
          objectiveId: '', title: '', description: '', priority: 'Medium',
          targetDate: '', responsibleName: '', status: 'Not Started', notes: '', electionPhaseId: ''
        });
        fetchStrategicData();
      } else {
        alert(data.error || 'Failed to save milestone');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && !overview) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-slate-500 animate-pulse">
        Loading PostgreSQL Strategic Master Plan...
      </div>
    );
  }

  const metrics = overview || {
    totalObjectives: 0, completedObjectives: 0, inProgressObjectives: 0, blockedObjectives: 0, notStartedObjectives: 0,
    totalMilestones: 0, completedMilestones: 0, upcomingMilestones: 0, overdueMilestones: 0, planCompletionPercent: 0
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Strategic Master Plan & Milestone Governance</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">PostgreSQL Authoritative Persistence</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Strategy & Master Plan</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage authoritative campaign objectives, statutory election phases, milestones, and responsible ownership.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setEditingObj(null);
                setObjForm({ title: '', description: '', category: 'Field Operations', priority: 'Medium', measurableTarget: '', targetDate: '', responsibleName: '', status: 'Not Started', notes: '', blockerReason: '' });
                setIsObjModalOpen(true);
              }}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Objective</span>
            </button>
            <button
              onClick={() => {
                setEditingMil(null);
                setMilForm({ objectiveId: '', title: '', description: '', priority: 'Medium', targetDate: '', responsibleName: '', status: 'Not Started', notes: '', electionPhaseId: '' });
                setIsMilModalOpen(true);
              }}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Milestone</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex border-b border-slate-200 space-x-6 text-xs font-bold pt-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 border-b-2 cursor-pointer transition-colors ${activeTab === 'overview' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
          >
            Strategic Overview
          </button>
          <button
            onClick={() => setActiveTab('objectives')}
            className={`pb-3 border-b-2 cursor-pointer transition-colors ${activeTab === 'objectives' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
          >
            Objectives ({objectives.length})
          </button>
          <button
            onClick={() => setActiveTab('phases')}
            className={`pb-3 border-b-2 cursor-pointer transition-colors ${activeTab === 'phases' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
          >
            Statutory Election Phases ({phases.length})
          </button>
          <button
            onClick={() => setActiveTab('milestones')}
            className={`pb-3 border-b-2 cursor-pointer transition-colors ${activeTab === 'milestones' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
          >
            Milestones ({milestones.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 border-b-2 cursor-pointer transition-colors ${activeTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
          >
            Audit History ({auditHistory.length})
          </button>
        </div>
      </div>

      {/* TAB 1: STRATEGIC OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
              <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Overall Plan Completion</div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-slate-900">{metrics.planCompletionPercent}%</span>
                <span className="text-xs text-blue-600 font-bold">Authoritative DB</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${metrics.planCompletionPercent}%` }}></div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
              <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Strategic Objectives</div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-slate-900">{metrics.completedObjectives}</span>
                <span className="text-xs text-slate-500 font-medium">/ {metrics.totalObjectives} Completed</span>
              </div>
              <div className="text-xs text-slate-600 flex items-center space-x-2">
                <span className="text-yellow-600 font-bold">{metrics.inProgressObjectives} In Progress</span>
                <span>•</span>
                <span className="text-red-600 font-bold">{metrics.blockedObjectives} Blocked</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
              <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Milestones Progress</div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-slate-900">{metrics.completedMilestones}</span>
                <span className="text-xs text-slate-500 font-medium">/ {metrics.totalMilestones} Completed</span>
              </div>
              <div className="text-xs text-slate-600 flex items-center space-x-2">
                <span className="text-blue-600 font-bold">{metrics.upcomingMilestones} Upcoming</span>
                <span>•</span>
                <span className="text-red-600 font-bold">{metrics.overdueMilestones} Overdue</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
              <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Statutory Election Phases</div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-slate-900">{phases.length}</span>
                <span className="text-xs text-emerald-600 font-bold">ECI Schedule Linked</span>
              </div>
              <div className="text-xs text-slate-500">
                Active monitoring across state electoral constituencies.
              </div>
            </div>
          </div>

          {/* Quick Objective & Milestone summary card */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <Target className="w-5 h-5 text-blue-600" />
                  <span>Strategic Objectives Summary</span>
                </h3>
                <button
                  onClick={() => setActiveTab('objectives')}
                  className="text-xs text-blue-600 hover:underline font-bold cursor-pointer"
                >
                  View All
                </button>
              </div>
              {objectives.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl">
                  No strategic objectives defined yet. Click "New Objective" to add one.
                </div>
              ) : (
                <div className="space-y-3">
                  {objectives.slice(0, 4).map((obj) => (
                    <div key={obj.objective_id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900">{obj.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          obj.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' :
                          obj.status === 'Blocked' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {obj.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Category: <strong className="text-slate-700">{obj.category}</strong></span>
                        <span>Owner: <strong className="text-slate-700">{obj.responsible_name || 'Unassigned'}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <Flag className="w-5 h-5 text-emerald-600" />
                  <span>Upcoming & Overdue Milestones</span>
                </h3>
                <button
                  onClick={() => setActiveTab('milestones')}
                  className="text-xs text-blue-600 hover:underline font-bold cursor-pointer"
                >
                  View All
                </button>
              </div>
              {milestones.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl">
                  No milestones recorded yet. Click "New Milestone" to add one.
                </div>
              ) : (
                <div className="space-y-3">
                  {milestones.slice(0, 4).map((mil) => (
                    <div key={mil.milestone_id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900">{mil.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          mil.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {mil.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Target: <strong className="text-slate-700">{mil.target_date ? new Date(mil.target_date).toLocaleDateString() : 'No date'}</strong></span>
                        <span>Owner: <strong className="text-slate-700">{mil.responsible_name || 'Unassigned'}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OBJECTIVES */}
      {activeTab === 'objectives' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-slate-900">Campaign Objectives Management</h3>
            <button
              onClick={() => {
                setEditingObj(null);
                setObjForm({ title: '', description: '', category: 'Field Operations', priority: 'Medium', measurableTarget: '', targetDate: '', responsibleName: '', status: 'Not Started', notes: '', blockerReason: '' });
                setIsObjModalOpen(true);
              }}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Objective</span>
            </button>
          </div>

          {objectives.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl">
              No objectives found in PostgreSQL database.
            </div>
          ) : (
            <div className="space-y-3">
              {objectives.map((obj) => (
                <div key={obj.objective_id} className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-black text-slate-900">{obj.title}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">{obj.category}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700">{obj.priority} Priority</span>
                      </div>
                      {obj.description && <p className="text-xs text-slate-500 mt-1">{obj.description}</p>}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        obj.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' :
                        obj.status === 'Blocked' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {obj.status}
                      </span>
                      <button
                        onClick={() => {
                          setEditingObj(obj);
                          setObjForm({
                            title: obj.title || '',
                            description: obj.description || '',
                            category: obj.category || 'Field Operations',
                            priority: obj.priority || 'Medium',
                            measurableTarget: obj.measurable_target || '',
                            targetDate: obj.target_date ? obj.target_date.slice(0, 10) : '',
                            responsibleName: obj.responsible_name || '',
                            status: obj.status || 'Not Started',
                            notes: obj.notes || '',
                            blockerReason: obj.blocker_reason || ''
                          });
                          setIsObjModalOpen(true);
                        }}
                        className="px-3 py-1.5 border border-slate-200 text-slate-700 font-bold text-xs rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    <div>Target: <strong className="text-slate-900">{obj.measurable_target || 'N/A'}</strong></div>
                    <div>Target Date: <strong className="text-slate-900">{obj.target_date ? new Date(obj.target_date).toLocaleDateString() : 'None'}</strong></div>
                    <div>Responsible: <strong className="text-slate-900">{obj.responsible_name || 'Unassigned'}</strong></div>
                  </div>
                  {obj.blocker_reason && (
                    <div className="p-2 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">
                      <strong>Blocker Reason:</strong> {obj.blocker_reason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STATUTORY ELECTION PHASES */}
      {activeTab === 'phases' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <h3 className="text-base font-black text-slate-900">Statutory Election Phases (ECI Official Schedule)</h3>
          <p className="text-xs text-slate-500">
            Authoritative election schedule and statutory deadlines linked directly from election governance records.
          </p>

          {phases.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl">
              No election phases found.
            </div>
          ) : (
            <div className="space-y-3">
              {phases.map((ph) => (
                <div key={ph.id} className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">Phase {ph.phase_number}: {ph.phase_name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">{ph.status}</span>
                  </div>
                  <p className="text-xs text-slate-600">{ph.description}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[11px] text-slate-500 border-t border-slate-100">
                    <div>Poll Date: <strong className="text-slate-800">{ph.poll_date}</strong></div>
                    <div>Notification: <strong className="text-slate-800">{ph.notification_date}</strong></div>
                    <div>Nomination Last: <strong className="text-slate-800">{ph.nomination_last_date}</strong></div>
                    <div>Counting Date: <strong className="text-slate-800">{ph.counting_date}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MILESTONES */}
      {activeTab === 'milestones' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-slate-900">Milestone Management</h3>
            <button
              onClick={() => {
                setEditingMil(null);
                setMilForm({ objectiveId: '', title: '', description: '', priority: 'Medium', targetDate: '', responsibleName: '', status: 'Not Started', notes: '', electionPhaseId: '' });
                setIsMilModalOpen(true);
              }}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Milestone</span>
            </button>
          </div>

          {milestones.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl">
              No milestones recorded in PostgreSQL database.
            </div>
          ) : (
            <div className="space-y-3">
              {milestones.map((mil) => (
                <div key={mil.milestone_id} className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-black text-slate-900">{mil.title}</span>
                        {mil.objective_title && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">Obj: {mil.objective_title}</span>
                        )}
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700">{mil.priority} Priority</span>
                      </div>
                      {mil.description && <p className="text-xs text-slate-500 mt-1">{mil.description}</p>}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        mil.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {mil.status}
                      </span>
                      <button
                        onClick={() => {
                          setEditingMil(mil);
                          setMilForm({
                            objectiveId: mil.objective_id || '',
                            title: mil.title || '',
                            description: mil.description || '',
                            priority: mil.priority || 'Medium',
                            targetDate: mil.target_date ? mil.target_date.slice(0, 10) : '',
                            responsibleName: mil.responsible_name || '',
                            status: mil.status || 'Not Started',
                            notes: mil.notes || '',
                            electionPhaseId: mil.election_phase_id || ''
                          });
                          setIsMilModalOpen(true);
                        }}
                        className="px-3 py-1.5 border border-slate-200 text-slate-700 font-bold text-xs rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    <div>Target Date: <strong className="text-slate-900">{mil.target_date ? new Date(mil.target_date).toLocaleDateString() : 'None'}</strong></div>
                    <div>Responsible: <strong className="text-slate-900">{mil.responsible_name || 'Unassigned'}</strong></div>
                    <div>Completion: <strong className="text-slate-900">{mil.completion_date ? `${new Date(mil.completion_date).toLocaleDateString()} (${mil.completion_actor || 'Actor'})` : 'Pending'}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AUDIT HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <h3 className="text-base font-black text-slate-900">Strategic Audit History & Change Log</h3>
          <p className="text-xs text-slate-500">
            Immutable tracking of objective creation, milestone status updates, and responsible ownership changes.
          </p>

          {auditHistory.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl">
              No audit logs recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {auditHistory.map((h) => (
                <div key={h.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900 uppercase text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-md">{h.action}</span>
                      <span className="font-bold text-slate-800">{h.entity_type}: {h.entity_id}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">Actor: <span className="text-slate-700 font-medium">{h.actor_name || 'System'}</span></div>
                  </div>
                  <div className="text-right text-[11px] text-slate-400">
                    {new Date(h.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: OBJECTIVE CREATE/EDIT */}
      {isObjModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">{editingObj ? 'Edit Strategic Objective' : 'New Strategic Objective'}</h3>
              <button onClick={() => setIsObjModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveObjective} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Objective Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Booth-Level Cadre Mobilization"
                  value={objForm.title}
                  onChange={(e) => setObjForm({ ...objForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Detailed Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe strategic intent..."
                  value={objForm.description}
                  onChange={(e) => setObjForm({ ...objForm, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Category</label>
                  <select
                    value={objForm.category}
                    onChange={(e) => setObjForm({ ...objForm, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="Organizational Development">Organizational Development</option>
                    <option value="Campaign Infrastructure">Campaign Infrastructure</option>
                    <option value="Public Outreach">Public Outreach</option>
                    <option value="Field Operations">Field Operations</option>
                    <option value="Communications">Communications</option>
                    <option value="Compliance and Election Readiness">Compliance and Election Readiness</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Priority</label>
                  <select
                    value={objForm.priority}
                    onChange={(e) => setObjForm({ ...objForm, priority: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Measurable Target</label>
                  <input
                    type="text"
                    placeholder="e.g., 100% Booth Coverage"
                    value={objForm.measurableTarget}
                    onChange={(e) => setObjForm({ ...objForm, measurableTarget: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Target Date</label>
                  <input
                    type="date"
                    value={objForm.targetDate}
                    onChange={(e) => setObjForm({ ...objForm, targetDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Responsible Person</label>
                  <input
                    type="text"
                    placeholder="e.g., Ajay Pal"
                    value={objForm.responsibleName}
                    onChange={(e) => setObjForm({ ...objForm, responsibleName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Status</label>
                  <select
                    value={objForm.status}
                    onChange={(e) => setObjForm({ ...objForm, status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Blocked">Blocked</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              {objForm.status === 'Blocked' && (
                <div>
                  <label className="block text-red-700 font-bold mb-1">Blocker Reason *</label>
                  <input
                    type="text"
                    placeholder="Reason for blocking..."
                    value={objForm.blockerReason}
                    onChange={(e) => setObjForm({ ...objForm, blockerReason: e.target.value })}
                    className="w-full bg-red-50 border border-red-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">Strategic Notes</label>
                <textarea
                  rows={2}
                  placeholder="Additional context or notes..."
                  value={objForm.notes}
                  onChange={(e) => setObjForm({ ...objForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsObjModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Save Objective
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: MILESTONE CREATE/EDIT */}
      {isMilModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">{editingMil ? 'Edit Milestone' : 'New Milestone'}</h3>
              <button onClick={() => setIsMilModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMilestone} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Link to Strategic Objective</label>
                <select
                  value={milForm.objectiveId}
                  onChange={(e) => setMilForm({ ...milForm, objectiveId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                >
                  <option value="">-- None (Standalone Milestone) --</option>
                  {objectives.map((o) => (
                    <option key={o.objective_id} value={o.objective_id}>{o.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Milestone Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Complete Booth Committee Appointees"
                  value={milForm.title}
                  onChange={(e) => setMilForm({ ...milForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Milestone deliverables..."
                  value={milForm.description}
                  onChange={(e) => setMilForm({ ...milForm, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Priority</label>
                  <select
                    value={milForm.priority}
                    onChange={(e) => setMilForm({ ...milForm, priority: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Target Date</label>
                  <input
                    type="date"
                    value={milForm.targetDate}
                    onChange={(e) => setMilForm({ ...milForm, targetDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Responsible Person</label>
                  <input
                    type="text"
                    placeholder="e.g., Aman K"
                    value={milForm.responsibleName}
                    onChange={(e) => setMilForm({ ...milForm, responsibleName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Status</label>
                  <select
                    value={milForm.status}
                    onChange={(e) => setMilForm({ ...milForm, status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Blocked">Blocked</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Notes / Completion Evidence</label>
                <textarea
                  rows={2}
                  placeholder="Notes or completion details..."
                  value={milForm.notes}
                  onChange={(e) => setMilForm({ ...milForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsMilModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Save Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
