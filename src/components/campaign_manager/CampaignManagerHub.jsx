import React, { useState, useEffect } from 'react';
import {
  Users,
  GitBranch,
  CheckSquare,
  TrendingUp,
  ShieldCheck,
  Layers,
  Sparkles,
  RefreshCw,
  Plus
} from 'lucide-react';
import {
  getCampaignManagers,
  getCampaignManagerById,
  getScopedTeam,
  getScopedTasks,
  updateScopedTask,
  createScopedTask,
  getHierarchyTree,
  createCampaignAssignment,
  updateCampaignManagerPhoto
} from '../../services/campaignManagerService.js';
import { CampaignManagerHeader } from './CampaignManagerHeader.jsx';
import { CampaignManagerMetrics } from './CampaignManagerMetrics.jsx';
import { CampaignManagerTeamView } from './CampaignManagerTeamView.jsx';
import { CampaignManagerHierarchyView } from './CampaignManagerHierarchyView.jsx';
import { CampaignManagerTasksView } from './CampaignManagerTasksView.jsx';
import { CampaignManagerPerformanceView } from './CampaignManagerPerformanceView.jsx';
import { CandidateAssignmentModal } from './CandidateAssignmentModal.jsx';
import { AccessControlInspectorModal } from './AccessControlInspectorModal.jsx';

export const CampaignManagerHub = () => {
  const [allManagers, setAllManagers] = useState([]);
  const [selectedManagerId, setSelectedManagerId] = useState('cm-rahul-kumar');
  const [activeAssignmentId, setActiveAssignmentId] = useState('asg-ls-01');
  const [activeTab, setActiveTab] = useState('team'); // 'team', 'hierarchy', 'tasks', 'performance', 'security'

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showInspectorModal, setShowInspectorModal] = useState(false);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);

  // Scoped Data State
  const [currentManager, setCurrentManager] = useState(null);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [scopedTeam, setScopedTeam] = useState([]);
  const [scopedTasks, setScopedTasks] = useState([]);
  const [hierarchyTree, setHierarchyTree] = useState(null);

  // Load initial data
  const loadData = () => {
    const managers = getCampaignManagers();
    setAllManagers(managers);

    const manager = managers.find((m) => m.id === selectedManagerId) || managers[0];
    setCurrentManager(manager);

    const assignment =
      manager?.assignments.find((a) => a.id === activeAssignmentId) ||
      manager?.assignments[0] ||
      null;

    setActiveAssignment(assignment);

    if (assignment) {
      setActiveAssignmentId(assignment.id);
      setScopedTeam(getScopedTeam(assignment.id, manager?.id));
      setScopedTasks(getScopedTasks(assignment.id));
      setHierarchyTree(getHierarchyTree(assignment.id));
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedManagerId, activeAssignmentId]);

  // Handle assignment switch
  const handleSelectAssignment = (newAssignmentId) => {
    setActiveAssignmentId(newAssignmentId);
  };

  // Handle switching manager persona
  const handleSwitchManagerPreset = (managerId) => {
    const targetManager = allManagers.find((m) => m.id === managerId);
    if (targetManager) {
      setSelectedManagerId(managerId);
      if (targetManager.assignments.length > 0) {
        setActiveAssignmentId(targetManager.assignments[0].id);
      }
    }
  };

  // Handle updating task
  const handleUpdateTask = (updatedTask) => {
    updateScopedTask(updatedTask);
    if (activeAssignment) {
      setScopedTasks(getScopedTasks(activeAssignment.id));
    }
  };

  // Handle creating task
  const handleCreateTask = (taskData) => {
    createScopedTask(taskData);
    if (activeAssignment) {
      setScopedTasks(getScopedTasks(activeAssignment.id));
    }
  };

  // Handle new assignment save
  const handleSaveAssignment = (assignmentParams) => {
    const result = createCampaignAssignment(assignmentParams);
    const updatedManagers = getCampaignManagers();
    setAllManagers(updatedManagers);
    setSelectedManagerId(result.manager.id);
    setActiveAssignmentId(result.assignment.id);
  };

  // Handle updating manager photo
  const handleUpdateManagerPhoto = (photoUrl) => {
    if (currentManager) {
      const updated = updateCampaignManagerPhoto(currentManager.id, photoUrl);
      setCurrentManager(prev => ({ ...prev, avatar: photoUrl }));
      const all = getCampaignManagers();
      setAllManagers(all);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Dynamic Header Component */}
      <CampaignManagerHeader
        manager={currentManager}
        activeAssignment={activeAssignment}
        allAssignments={currentManager?.assignments || []}
        onSelectAssignment={handleSelectAssignment}
        onOpenAssignModal={() => setShowAssignModal(true)}
        onOpenInspectorModal={() => setShowInspectorModal(true)}
        onOpenCreateTaskModal={() => setShowCreateTaskModal(true)}
        onSwitchManagerPreset={handleSwitchManagerPreset}
        onUpdateManagerPhoto={handleUpdateManagerPhoto}
        allManagers={allManagers}
      />

      {/* Scoped Metrics Grid */}
      <CampaignManagerMetrics activeAssignment={activeAssignment} />

      {/* Main Tab Navigation */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl shadow-2xs p-1.5 px-3 overflow-x-auto text-xs font-bold gap-1">
        <button
          onClick={() => setActiveTab('team')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'team'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>1. My Team ({scopedTeam.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('hierarchy')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'hierarchy'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          <span>2. Team Hierarchy Tree</span>
        </button>

        <button
          onClick={() => setActiveTab('tasks')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'tasks'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>3. Task Management ({scopedTasks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('performance')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'performance'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>4. Performance Analytics</span>
        </button>

        <button
          onClick={() => setShowInspectorModal(true)}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl text-purple-700 hover:bg-purple-50 transition-all cursor-pointer whitespace-nowrap ml-auto"
        >
          <ShieldCheck className="w-4 h-4 text-purple-600" />
          <span>Access & Anti-Leakage Inspector</span>
        </button>
      </div>

      {/* Render Active View Tab */}
      {activeTab === 'team' && (
        <CampaignManagerTeamView
          team={scopedTeam}
          activeAssignment={activeAssignment}
          onAssignTaskToMember={(member) => {
            setShowCreateTaskModal(true);
          }}
        />
      )}

      {activeTab === 'hierarchy' && (
        <CampaignManagerHierarchyView
          hierarchyTree={hierarchyTree}
          activeAssignment={activeAssignment}
          onSelectMember={(member) => {}}
        />
      )}

      {activeTab === 'tasks' && (
        <CampaignManagerTasksView
          tasks={scopedTasks}
          team={scopedTeam}
          activeAssignment={activeAssignment}
          onUpdateTask={handleUpdateTask}
          onCreateTask={handleCreateTask}
        />
      )}

      {activeTab === 'performance' && (
        <CampaignManagerPerformanceView
          team={scopedTeam}
          tasks={scopedTasks}
          activeAssignment={activeAssignment}
        />
      )}

      {/* Candidate -> Campaign Manager Assignment Modal */}
      <CandidateAssignmentModal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        existingManagers={allManagers}
        onSaveAssignment={handleSaveAssignment}
      />

      {/* Access Control & Anti-Data-Leakage Inspector Modal */}
      <AccessControlInspectorModal
        isOpen={showInspectorModal}
        onClose={() => setShowInspectorModal(false)}
        currentManager={currentManager}
        activeAssignment={activeAssignment}
      />
    </div>
  );
};

export default CampaignManagerHub;
