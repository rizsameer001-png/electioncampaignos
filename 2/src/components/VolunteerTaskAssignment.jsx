import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckSquare,
  Plus,
  Upload,
  Filter,
  Search,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  Sparkles,
  FileSpreadsheet,
  Image as ImageIcon,
  User,
  MapPin,
  ChevronRight,
  TrendingUp,
  FileText
} from 'lucide-react';

export function VolunteerTaskAssignment() {
  const [tasks, setTasks] = useState([
    {
      id: 'tsk-301',
      title: 'Door-to-Door Manifesto Pamphlet Distribution',
      description: 'Distribute candidate promise slips and verify voter contact details in Ward #12.',
      assignedBooth: 'Booth #104 (Godowlia Girls School)',
      assignedType: 'individual',
      assignedTo: 'Aarav Kumar',
      deadline: '2026-08-08',
      priority: 'High',
      status: 'In Progress',
      completionNotes: 'Covered 120 households near temple street. 15 voter slips updated.',
      photos: ['https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=300&auto=format&fit=crop&q=80'],
      isOverdue: false
    },
    {
      id: 'tsk-302',
      title: 'Assi Ghat Evening Public Rally Sound Setup',
      description: 'Coordinate with stage audio technicians and manage corner crowd seating.',
      assignedBooth: 'Booth #108 (Assi Inter College)',
      assignedType: 'group',
      assignedTo: 'Youth Wing',
      deadline: '2026-08-05',
      priority: 'High',
      status: 'Pending',
      completionNotes: '',
      photos: [],
      isOverdue: true // Highlighted in red (VMS-T-005)
    },
    {
      id: 'tsk-303',
      title: 'Voter List Verification & Form 6 Collection',
      description: 'Help new voters fill Form 6 registration slips near BHU campus.',
      assignedBooth: 'Booth #102 (BHU Gate South)',
      assignedType: 'individual',
      assignedTo: 'Vikram Singh',
      deadline: '2026-08-10',
      priority: 'Medium',
      status: 'Pending',
      completionNotes: '',
      photos: [],
      isOverdue: false
    },
    {
      id: 'tsk-304',
      title: 'Handloom Weaver SHG Women Meeting',
      description: 'Organize micro-dialogue with women weavers regarding craft insurance.',
      assignedBooth: 'Booth #112 (Madanpura Primary Center)',
      assignedType: 'group',
      assignedTo: 'Women Wing',
      deadline: '2026-08-04',
      priority: 'High',
      status: 'Completed',
      completionNotes: 'Successfully conducted meeting with 45 women weavers. High enthusiasm.',
      photos: ['https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&auto=format&fit=crop&q=80'],
      isOverdue: false
    }
  ]);

  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);

  const [selectedTaskForUpdate, setSelectedTaskForUpdate] = useState(null);

  // Forms
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    assignedType: 'individual',
    assignedTo: 'Aarav Kumar',
    deadline: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    priority: 'Medium'
  });

  const [updateForm, setUpdateForm] = useState({
    status: 'In Progress',
    completionNotes: '',
    photoUrl: ''
  });

  const [toast, setToast] = useState('');
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // Templates (VMS-T-006)
  const TASK_TEMPLATES = [
    { title: 'Door-to-door Canvassing & Leaflets', priority: 'High', description: 'Visit households, distribute promise slips, and record voter issues.' },
    { title: 'Rally Stage & Loudspeaker Setup', priority: 'High', description: 'Set up audio amplifiers, banners, and seating arrangements.' },
    { title: 'Polling Booth Duty & Voter Verification', priority: 'Medium', description: 'Manage voter slip helpdesk outside booth perimeter.' },
    { title: 'Voter Sentiment Survey Execution', priority: 'Medium', description: 'Collect 50 survey responses regarding key local development issues.' }
  ];

  const applyTemplate = (tpl) => {
    setTaskForm({
      ...taskForm,
      title: tpl.title,
      description: tpl.description,
      priority: tpl.priority
    });
    showToast(`📋 Applied Template: "${tpl.title}"`);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!taskForm.title) return;

    const newTask = {
      id: `tsk-${Date.now()}`,
      title: taskForm.title,
      description: taskForm.description,
      assignedBooth: taskForm.assignedBooth,
      assignedType: taskForm.assignedType,
      assignedTo: taskForm.assignedTo,
      deadline: taskForm.deadline,
      priority: taskForm.priority,
      status: 'Pending',
      completionNotes: '',
      photos: [],
      isOverdue: false
    };

    setTasks([newTask, ...tasks]);
    setShowCreateModal(false);
    setTaskForm({
      title: '',
      description: '',
      assignedBooth: 'Booth #104 (Godowlia Girls School)',
      assignedType: 'individual',
      assignedTo: 'Aarav Kumar',
      deadline: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      priority: 'Medium'
    });
    showToast(`🎯 Task created & dispatched to ${taskForm.assignedTo}!`);
  };

  const handleUpdateTask = (e) => {
    e.preventDefault();
    if (!selectedTaskForUpdate) return;

    setTasks(prev =>
      prev.map(t => {
        if (t.id === selectedTaskForUpdate.id) {
          const updatedPhotos = updateForm.photoUrl
            ? [...(t.photos || []), updateForm.photoUrl]
            : (t.photos || []);

          return {
            ...t,
            status: updateForm.status,
            completionNotes: updateForm.completionNotes || t.completionNotes,
            photos: updatedPhotos
          };
        }
        return t;
      })
    );

    setShowUpdateModal(false);
    showToast(`✅ Task status updated to ${updateForm.status}!`);
  };

  // Bulk CSV Upload (VMS-T-007)
  const handleBulkCsvUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawJson = XLSX.utils.sheet_to_json(ws);

        if (rawJson && rawJson.length > 0) {
          const imported = rawJson.map((row, idx) => ({
            id: `tsk-bulk-${Date.now()}-${idx}`,
            title: row['Title'] || row['title'] || 'Field Canvassing',
            description: row['Description'] || row['description'] || 'Bulk assigned task',
            assignedBooth: row['Booth'] || row['assignedBooth'] || 'Booth #101',
            assignedType: row['Type'] || 'individual',
            assignedTo: row['Assigned To'] || row['assignedTo'] || 'Field Volunteer',
            deadline: row['Deadline'] || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
            priority: row['Priority'] || 'Medium',
            status: 'Pending',
            completionNotes: '',
            photos: [],
            isOverdue: false
          }));

          setTasks(prev => [...imported, ...prev]);
          setShowBulkModal(false);
          showToast(`📥 Successfully imported ${imported.length} tasks from spreadsheet!`);
        }
      } catch (err) {
        alert(`Failed to parse CSV/XLSX file: ${err.message}`);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Filter tasks
  const filteredTasks = tasks.filter(t => {
    const matchesStatus = filterStatus === 'All' || t.status === filterStatus;
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.assignedTo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.assignedBooth.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Rates (VMS-T-008)
  const totalTasks = tasks.length || 1;
  const completedCount = tasks.filter(t => t.status === 'Completed').length;
  const overdueCount = tasks.filter(t => t.isOverdue || (t.status !== 'Completed' && new Date(t.deadline) < new Date())).length;
  const completionRate = Math.round((completedCount / totalTasks) * 100);

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-2 animate-bounce">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold uppercase">
              VMS-T-001 TO VMS-T-008
            </span>
            <span className="text-xs text-slate-500 font-medium">Task Dispatching Engine</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 mt-1">Volunteer Task Assignment & Tracking</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Assign individual or group tasks, set deadlines, track photos & completion notes, and monitor overdue flags.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => setShowBulkModal(true)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-1.5"
            title="VMS-T-007: Bulk CSV/XLSX Upload"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Bulk CSV Import</span>
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs flex items-center space-x-1.5"
            title="VMS-T-001: Create Task"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Task</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Dispatched Tasks</span>
          <div className="text-2xl font-black text-slate-900">{tasks.length}</div>
          <span className="text-[10px] text-slate-500 font-medium">Individual & Group</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-emerald-600 uppercase block">Completion Rate (VMS-T-008)</span>
          <div className="text-2xl font-black text-emerald-600">{completionRate}%</div>
          <span className="text-[10px] text-slate-500 font-medium">{completedCount} of {totalTasks} Completed</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-amber-600 uppercase block">In Progress Tasks</span>
          <div className="text-2xl font-black text-slate-900">
            {tasks.filter(t => t.status === 'In Progress').length}
          </div>
          <span className="text-[10px] text-slate-500 font-medium">Active on Ground</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-rose-600 uppercase block">Overdue Tasks (VMS-T-005)</span>
          <div className="text-2xl font-black text-rose-600">{overdueCount}</div>
          <span className="text-[10px] text-rose-500 font-bold">Past Deadline Highlight</span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
        <div className="flex items-center space-x-2 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search title, volunteer name, booth..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-hidden"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
          >
            <option value="All">All Task Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <span className="text-[11px] text-slate-500 font-medium">Showing {filteredTasks.length} tasks</span>
      </div>

      {/* Task Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTasks.map(task => {
          const isTaskOverdue = task.isOverdue || (task.status !== 'Completed' && new Date(task.deadline) < new Date());

          return (
            <div
              key={task.id}
              className={`p-5 rounded-3xl border transition-all space-y-3 relative overflow-hidden bg-white ${
                isTaskOverdue
                  ? 'border-rose-300 shadow-xs bg-rose-50/20'
                  : 'border-slate-200 shadow-xs hover:border-blue-300'
              }`}
            >
              {/* Top Bar */}
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-md ${
                      task.priority === 'High' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {task.priority} Priority
                    </span>

                    <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md uppercase ${
                      task.assignedType === 'group' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {task.assignedType}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-slate-900 mt-1">{task.title}</h3>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 ${
                  task.status === 'Completed'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : task.status === 'In Progress'
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-slate-100 text-slate-600 border border-slate-300'
                }`}>
                  {task.status}
                </span>
              </div>

              <p className="text-slate-600 text-[11px] leading-relaxed">{task.description}</p>

              {/* Assignment Details */}
              <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 rounded-xl text-[11px]">
                <div>
                  <span className="text-slate-400 font-bold block text-[9px] uppercase">Assigned To (VMS-T-002)</span>
                  <span className="font-extrabold text-slate-900">{task.assignedTo}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block text-[9px] uppercase">Assigned Booth</span>
                  <span className="font-bold text-blue-700">{task.assignedBooth}</span>
                </div>
              </div>

              {/* Deadline & Overdue Flag */}
              <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center space-x-1.5 text-slate-600 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Deadline: <strong>{task.deadline}</strong></span>
                </div>

                {isTaskOverdue && (
                  <span className="px-2 py-0.5 bg-rose-600 text-white text-[10px] font-black rounded-md flex items-center space-x-1 animate-pulse">
                    <AlertTriangle className="w-3 h-3" />
                    <span>OVERDUE (VMS-T-005)</span>
                  </span>
                )}
              </div>

              {/* Completion Notes & Photos (VMS-T-004) */}
              {(task.completionNotes || (task.photos && task.photos.length > 0)) && (
                <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl space-y-2">
                  {task.completionNotes && (
                    <p className="text-[11px] text-emerald-900 italic font-medium">
                      "{task.completionNotes}"
                    </p>
                  )}

                  {task.photos && task.photos.length > 0 && (
                    <div className="flex items-center space-x-2 pt-1">
                      {task.photos.map((pic, idx) => (
                        <img key={idx} src={pic} alt="" className="w-12 h-12 rounded-lg border border-emerald-200 object-cover" />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end border-t border-slate-100">
                <button
                  onClick={() => {
                    setSelectedTaskForUpdate(task);
                    setUpdateForm({
                      status: task.status,
                      completionNotes: task.completionNotes || '',
                      photoUrl: ''
                    });
                    setShowUpdateModal(true);
                  }}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[11px] flex items-center space-x-1"
                >
                  <span>Update Task / Upload Evidence (VMS-T-004)</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL 1: CREATE TASK */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900">Create & Assign Campaign Task (VMS-T-001)</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            {/* Quick Templates (VMS-T-006) */}
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">
                Quick Task Templates (VMS-T-006)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TASK_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg text-[10px] font-bold border border-slate-200"
                  >
                    + {tpl.title}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="e.g. Pamphlet distribution at Godowlia Market"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Task Description</label>
                <textarea
                  rows={2}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Detailed guidelines..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assignment Type (VMS-T-002)</label>
                  <select
                    value={taskForm.assignedType}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedType: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="individual">Individual Volunteer</option>
                    <option value="group">Group / Wing</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned To *</label>
                  <input
                    type="text"
                    required
                    value={taskForm.assignedTo}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                    placeholder="e.g. Aarav Kumar or Youth Wing"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Booth *</label>
                  <select
                    value={taskForm.assignedBooth}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedBooth: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="Booth #104 (Godowlia Girls School)">Booth #104 (Godowlia Girls School)</option>
                    <option value="Booth #102 (BHU Gate South)">Booth #102 (BHU Gate South)</option>
                    <option value="Booth #108 (Assi Inter College)">Booth #108 (Assi Inter College)</option>
                    <option value="Booth #112 (Madanpura Primary Center)">Booth #112 (Madanpura Primary Center)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Deadline Date *</label>
                  <input
                    type="date"
                    required
                    value={taskForm.deadline}
                    onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs"
                >
                  Dispatch Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: UPDATE TASK STATUS & PROOF (VMS-T-004) */}
      {showUpdateModal && selectedTaskForUpdate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900">Update Task Progress (VMS-T-004)</h2>
              <button onClick={() => setShowUpdateModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <p className="text-xs font-bold text-slate-800">{selectedTaskForUpdate.title}</p>

            <form onSubmit={handleUpdateTask} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Status Update *</label>
                <select
                  value={updateForm.status}
                  onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-extrabold"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Completion Notes / Ground Feedback</label>
                <textarea
                  rows={2}
                  value={updateForm.completionNotes}
                  onChange={(e) => setUpdateForm({ ...updateForm, completionNotes: e.target.value })}
                  placeholder="e.g. Distributed 100 slips to residents..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Photo Evidence URL (VMS-T-004)</label>
                <input
                  type="url"
                  value={updateForm.photoUrl}
                  onChange={(e) => setUpdateForm({ ...updateForm, photoUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-xl shadow-xs"
                >
                  Save Updates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: BULK CSV UPLOAD (VMS-T-007) */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900">Bulk Import Tasks via Spreadsheet (VMS-T-007)</h2>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <p className="text-xs text-slate-600">
              Upload a <code>.csv</code> or <code>.xlsx</code> file with headers: <code>Title</code>, <code>Description</code>, <code>Booth</code>, <code>Assigned To</code>, <code>Deadline</code>.
            </p>

            <div className="p-6 border-2 border-dashed border-slate-300 rounded-2xl text-center space-y-2 bg-slate-50">
              <Upload className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="font-bold text-slate-700">Choose CSV/XLSX file to upload</p>
              <input
                type="file"
                accept=".csv, .xlsx, .xls"
                onChange={handleBulkCsvUpload}
                className="hidden"
                id="bulk-csv-input"
              />
              <label
                htmlFor="bulk-csv-input"
                className="inline-block px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl cursor-pointer"
              >
                Select File
              </label>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default VolunteerTaskAssignment;
