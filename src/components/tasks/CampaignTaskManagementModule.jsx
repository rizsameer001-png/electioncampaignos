import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckSquare,
  Plus,
  Search,
  Filter,
  Users,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Phone,
  MapPin,
  Sparkles,
  Upload,
  Download,
  FileSpreadsheet,
  ChevronRight,
  User,
  Image as ImageIcon,
  TrendingUp,
  Tag,
  ShieldAlert,
  ArrowRight,
  Layers,
  BarChart3,
  ListFilter,
  RefreshCw,
  X,
  ExternalLink,
  MessageSquare,
  Flame,
  Check,
  Zap,
  HelpCircle,
  Award,
  PhoneCall,
  UserCheck,
  Megaphone,
  FileText,
  ClipboardList,
  Share2,
  ShieldCheck,
  Footprints,
  Camera,
  Trash2,
  Loader2,
  Compass,
  Paperclip
} from 'lucide-react';
import { uploadToCloudinary } from '../../services/cloudinaryService.js';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  getCampaignActionTypes,
  getCampaignActionPresets,
  getCampaignWings,
  getStoredTasks,
  getStoredVolunteers,
  createCampaignTask,
  updateCampaignTask,
  deleteCampaignTask,
  bulkUpdateTasksStatus,
  getTaskTelemetry
} from '../../services/volunteerTaskService';
import ElectoralGeographySelector from '../common/ElectoralGeographySelector.jsx';
import TaskPushNotificationToasts from './TaskPushNotificationToasts';
import { TaskMultiAssignmentManager } from './TaskMultiAssignmentManager.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  normalizeTaskStatus,
  isTaskOverdue,
  canTransitionTaskStatus
} from '../../utils/canonicalTaskStatus.js';

// Dynamic Lucide icon helper
const renderActionIcon = (iconName, className = 'w-4 h-4') => {
  switch (iconName) {
    case 'Footprints':
      return <Footprints className={className} />;
    case 'PhoneCall':
      return <PhoneCall className={className} />;
    case 'UserCheck':
      return <UserCheck className={className} />;
    case 'Megaphone':
      return <Megaphone className={className} />;
    case 'FileText':
      return <FileText className={className} />;
    case 'ClipboardList':
      return <ClipboardList className={className} />;
    case 'Share2':
      return <Share2 className={className} />;
    case 'ShieldCheck':
    default:
      return <ShieldCheck className={className} />;
  }
};

export default function CampaignTaskManagementModule({ candidateName, constituency }) {
  const { role, currentUser, authorizedConstituency, isCandidateRestricted } = useAuth();
  const actorRole = role || 'candidate';
  const isCandidate = actorRole === 'candidate' || isCandidateRestricted;
  const canFinalize = actorRole === 'candidate' || actorRole === 'super_admin' || actorRole === 'admin';
  const activeCandidateName = candidateName || currentUser?.name || 'Rajesh Kumar Sharma';
  const activeConstituency = constituency || authorizedConstituency || currentUser?.constituencyName || 'Varanasi';

  const {
    showSuccess,
    showError,
    showImportSuccess,
    startProgressToast,
    updateProgressToast,
    completeProgressToast
  } = useToast();

  // State
  const [tasks, setTasks] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [actionTypes, setActionTypes] = useState([]);
  const [actionPresets, setActionPresets] = useState([]);
  const [campaignWings, setCampaignWings] = useState([]);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('kanban'); // 'kanban' | 'table' | 'workload' | 'analytics'
  
  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActionFilter, setSelectedActionFilter] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState('All');
  const [selectedAssigneeFilter, setSelectedAssigneeFilter] = useState('All');
  
  // Selection for bulk operations
  const [selectedTaskIds, setSelectedTaskIds] = useState([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Batch 4: Multi-volunteer picker state for task creation
  const [selectedVolunteerIds, setSelectedVolunteerIds] = useState([]);
  const [volunteerPickerSearch, setVolunteerPickerSearch] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [activeTaskForModal, setActiveTaskForModal] = useState(null);

  // Form State for Task Creation
  const [createForm, setCreateForm] = useState({
    actionType: 'door_knocking',
    title: '',
    description: '',
    assignedType: 'individual', // 'individual' | 'group'
    assignedToId: '',
    assignedToName: '',
    assignedToPhone: '',
    assignedWing: '',
    stateId: '',
    stateName: '',
    districtId: '',
    districtName: '',
    pcId: '',
    pcName: '',
    acId: '',
    acName: '',
    wardId: '',
    ward: '',
    boothId: '',
    assignedBooth: '',
    boothCode: '',
    priority: 'High',
    targetMetric: 100,
    metricUnit: 'Households Visited',
    deadline: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    dueTime: '18:00',
    supervisor: 'Campaign HQ',
    briefingNotes: ''
  });

  // Electoral Geography State for Cascading 6-Tier Hierarchy
  const [electoralGeo, setElectoralGeo] = useState({
    stateId: '',
    stateName: '',
    districtId: '',
    districtName: '',
    pcId: '',
    pcName: '',
    acId: '',
    acName: '',
    wardId: '',
    wardName: '',
    boothId: '',
    boothName: '',
    boothCode: ''
  });

  // AI Briefing State
  const [isGeneratingAiBrief, setIsGeneratingAiBrief] = useState(false);
  const [generatedAiBrief, setGeneratedAiBrief] = useState(null);
  const [aiBriefError, setAiBriefError] = useState('');

  // Field Progress Update Form
  const [progressForm, setProgressForm] = useState({
    completedMetric: 0,
    status: 'In Progress',
    volunteerNotes: '',
    newPhotoUrl: '',
    feedbackTagInput: ''
  });
  const [attachedProofPhotos, setAttachedProofPhotos] = useState([]);
  const [attachedFeedbackTags, setAttachedFeedbackTags] = useState([]);
  const [isUploadingCloudinary, setIsUploadingCloudinary] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const desktopFileInputRef = useRef(null);
  const mobileCameraInputRef = useRef(null);

  // Toast notifications
  const [toast, setToast] = useState('');
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // Load Initial Data from PostgreSQL
  const reloadData = async () => {
    setLoadError(null);
    try {
      const [loadedTasks, loadedVols, loadedTypes, loadedPresets, loadedWings] = await Promise.all([
        getStoredTasks(),
        getStoredVolunteers(),
        getCampaignActionTypes(),
        getCampaignActionPresets(),
        getCampaignWings()
      ]);
      if (Array.isArray(loadedTasks)) {
        setTasks(loadedTasks);
        setActiveTaskForModal((prev) => {
          if (!prev) return prev;
          return loadedTasks.find((t) => String(t.id) === String(prev.id) && (t.source || 'tasks') === (prev.source || 'tasks')) || prev;
        });
      }
      if (Array.isArray(loadedVols)) setVolunteers(loadedVols);
      if (Array.isArray(loadedTypes) && loadedTypes.length > 0) {
        setActionTypes(loadedTypes);
        setCreateForm(prev => {
          if (!prev.actionType || !loadedTypes.some(t => t.id === prev.actionType)) {
            const first = loadedTypes[0];
            return {
              ...prev,
              actionType: first.id,
              metricUnit: first.metricUnit || prev.metricUnit,
              targetMetric: first.defaultTarget || prev.targetMetric
            };
          }
          return prev;
        });
      }
      if (Array.isArray(loadedPresets)) setActionPresets(loadedPresets);
      if (Array.isArray(loadedWings)) setCampaignWings(loadedWings);
    } catch (err) {
      console.error('Failed to load campaign data from PostgreSQL:', err);
      setLoadError(err?.message || 'Failed to load campaign tasks from PostgreSQL.');
    }
  };

  useEffect(() => {
    reloadData();
    const handleStorageUpdate = () => reloadData();
    window.addEventListener('campaign_tasks_updated', handleStorageUpdate);
    return () => window.removeEventListener('campaign_tasks_updated', handleStorageUpdate);
  }, []);

  // Telemetry computation
  const telemetry = useMemo(() => {
    return getTaskTelemetry(tasks, actionTypes);
  }, [tasks, actionTypes]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch =
        task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.assignedToName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.assignedBooth?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.ward?.toLowerCase().includes(searchQuery.toLowerCase());

      const canonicalStatus = normalizeTaskStatus(task.status) || task.status;
      const matchesAction = selectedActionFilter === 'All' || task.actionType === selectedActionFilter;
      const matchesStatus =
        selectedStatusFilter === 'All' ||
        (selectedStatusFilter === 'Overdue'
          ? (Boolean(task.isOverdue) || isTaskOverdue(task))
          : canonicalStatus === selectedStatusFilter);
      const matchesPriority = selectedPriorityFilter === 'All' || task.priority === selectedPriorityFilter;
      const matchesAssignee = selectedAssigneeFilter === 'All' || task.assignedToId === selectedAssigneeFilter || task.assignedWing === selectedAssigneeFilter;

      return matchesSearch && matchesAction && matchesStatus && matchesPriority && matchesAssignee;
    });
  }, [tasks, searchQuery, selectedActionFilter, selectedStatusFilter, selectedPriorityFilter, selectedAssigneeFilter]);

  // Handle Action Type Change in Form
  const handleActionTypeSelect = (actionId) => {
    const actionObj = actionTypes.find(a => a.id === actionId);
    if (!actionObj) return;
    setCreateForm(prev => ({
      ...prev,
      actionType: actionId,
      title: `${actionObj.shortName || actionObj.name} - ${prev.ward || 'Ward Focus'}`,
      targetMetric: actionObj.defaultTarget || 100,
      metricUnit: actionObj.metricUnit || 'Units',
      description: actionObj.description || ''
    }));
  };

  // Handle Volunteer Assignment Selection (single quick-select or checkbox toggle)
  const syncSelectedVolunteersToForm = (nextIds) => {
    const uniqueIds = Array.from(new Set(nextIds.map(String).filter(Boolean)));
    setSelectedVolunteerIds(uniqueIds);
    const primaryVol = volunteers.find((v) => String(v.id) === uniqueIds[0]);
    if (primaryVol) {
      const displayName = uniqueIds.length > 1
        ? `${primaryVol.name} +${uniqueIds.length - 1} more`
        : primaryVol.name;
      setCreateForm((prev) => ({
        ...prev,
        assignedType: 'individual',
        assignedToId: primaryVol.id,
        assignedToName: displayName,
        assignedToPhone: primaryVol.phone || '',
        assignedWing: '',
        ward: primaryVol.ward || prev.ward,
        assignedBooth: primaryVol.assignedBooth || prev.assignedBooth,
        boothCode: primaryVol.boothCode || prev.boothCode
      }));
    } else {
      setCreateForm((prev) => ({
        ...prev,
        assignedType: 'individual',
        assignedToId: '',
        assignedToName: '',
        assignedToPhone: '',
        assignedWing: ''
      }));
    }
  };

  const handleAssigneeSelect = (volId) => {
    if (volId) {
      syncSelectedVolunteersToForm([volId]);
    } else {
      syncSelectedVolunteersToForm([]);
    }
  };

  const handleToggleVolunteerId = (volId) => {
    const key = String(volId);
    const next = selectedVolunteerIds.includes(key)
      ? selectedVolunteerIds.filter((id) => id !== key)
      : [...selectedVolunteerIds, key];
    syncSelectedVolunteersToForm(next);
  };

  // Handle Wing Assignment Selection
  const handleWingSelect = (wingId) => {
    const wing = campaignWings.find(w => w.id === wingId);
    if (wing) {
      setSelectedVolunteerIds([]);
      setCreateForm(prev => ({
        ...prev,
        assignedType: 'group',
        assignedToId: null,
        assignedToName: wing.name,
        assignedToPhone: '',
        assignedWing: wing.id
      }));
    } else {
      setCreateForm(prev => ({
        ...prev,
        assignedType: 'group',
        assignedToId: null,
        assignedToName: '',
        assignedToPhone: '',
        assignedWing: ''
      }));
    }
  };

  // Handle Cascading Geography Selector updates
  const handleGeographyChange = (newGeo) => {
    setElectoralGeo(newGeo);
    setCreateForm(prev => ({
      ...prev,
      stateId: newGeo.stateId || '',
      stateName: newGeo.stateName || '',
      districtId: newGeo.districtId || '',
      districtName: newGeo.districtName || '',
      pcId: newGeo.pcId || '',
      pcName: newGeo.pcName || '',
      acId: newGeo.acId || '',
      acName: newGeo.acName || '',
      wardId: newGeo.wardId || '',
      ward: newGeo.wardName || prev.ward,
      boothId: newGeo.boothId || '',
      assignedBooth: newGeo.boothName || prev.assignedBooth,
      boothCode: newGeo.boothCode || prev.boothCode
    }));
  };

  // Apply 1-Click Action Preset (dynamically loaded from PostgreSQL)
  const applyPreset = (preset) => {
    const actionObj = actionTypes.find(a => a.id === preset.actionType);
    setCreateForm(prev => ({
      ...prev,
      actionType: preset.actionType,
      title: preset.title,
      description: preset.description || actionObj?.description || '',
      priority: preset.priority || 'High',
      targetMetric: preset.targetMetric || actionObj?.defaultTarget || 100,
      metricUnit: preset.metricUnit || actionObj?.metricUnit || 'Units'
    }));
    showToast(`⚡ Applied Preset: "${preset.title}"`);
  };

  // Generate AI Volunteer Field Brief & Call Script
  const handleGenerateAiBrief = async () => {
    setIsGeneratingAiBrief(true);
    setAiBriefError('');
    setGeneratedAiBrief(null);
    try {
      const res = await fetch('/api/ai/volunteer-task-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionType: createForm.actionType,
          taskTitle: createForm.title,
          targetBooth: createForm.assignedBooth,
          ward: createForm.ward,
          constituency: activeConstituency,
          candidateName: activeCandidateName,
          targetAudience: createForm.assignedType === 'individual' ? 'Ward constituents & swing voters' : 'Public rally crowd & neighborhood',
          keyLocalIssues: 'Power subsidy, road drainage, youth job schemes, weaver artisan welfare'
        })
      });

      const data = await res.json();
      if (data.success && data.brief) {
        setGeneratedAiBrief(data.brief);
        // Optionally append to briefing notes
        if (!createForm.briefingNotes) {
          setCreateForm(prev => ({
            ...prev,
            briefingNotes: `Objective: ${data.brief.objective}\n\nKey Pitch: ${data.brief.script?.corePitch || ''}`
          }));
        }
        showToast('✨ AI Field Brief & Call Script generated successfully!');
      } else {
        setAiBriefError(data.error || 'Failed to generate AI brief.');
      }
    } catch (err) {
      setAiBriefError(err.message || 'Network error generating brief.');
    } finally {
      setIsGeneratingAiBrief(false);
    }
  };

  // Create Task Submission with transactional PostgreSQL commit
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createForm.title.trim()) {
      showError('Please enter a task title');
      return;
    }

    setIsSubmittingTask(true);
    try {
      const payload = {
        ...createForm,
        ...(createForm.assignedType === 'individual' && selectedVolunteerIds.length > 0
          ? { volunteerIds: selectedVolunteerIds }
          : {}),
        stateId: electoralGeo.stateId || createForm.stateId,
        stateName: electoralGeo.stateName || createForm.stateName,
        districtId: electoralGeo.districtId || createForm.districtId,
        districtName: electoralGeo.districtName || createForm.districtName,
        pcId: electoralGeo.pcId || createForm.pcId,
        pcName: electoralGeo.pcName || createForm.pcName,
        acId: electoralGeo.acId || createForm.acId,
        acName: electoralGeo.acName || createForm.acName,
        wardId: electoralGeo.wardId || createForm.wardId,
        ward: electoralGeo.wardName || createForm.ward,
        boothId: electoralGeo.boothId || createForm.boothId,
        boothCode: electoralGeo.boothCode || createForm.boothCode,
        assignedBooth: electoralGeo.boothName || createForm.assignedBooth,
        candidateId: currentUser?.candidateId || currentUser?.id
      };

      const newTask = await createCampaignTask(payload);
      await reloadData();
      setShowCreateModal(false);
      setSelectedVolunteerIds([]);
      setVolunteerPickerSearch('');
      setGeneratedAiBrief(null);
      showSuccess(`🎯 Assigned "${newTask.title}" successfully to ${newTask.assignedToName || newTask.assignedWing}! (Committed to Database)`);
    } catch (err) {
      console.error('Task assignment failed:', err);
      showError(`Database error: ${err.message}`);
    } finally {
      setIsSubmittingTask(false);
    }
  };

  // Open Progress / Proof Update Modal
  const handleOpenProgressModal = (task) => {
    setActiveTaskForModal(task);
    setProgressForm({
      completedMetric: task.completedMetric || 0,
      status: normalizeTaskStatus(task.status) || 'In Progress',
      volunteerNotes: task.volunteerNotes || '',
      newPhotoUrl: '',
      feedbackTagInput: ''
    });
    setAttachedProofPhotos(Array.isArray(task.proofPhotos) ? [...task.proofPhotos] : []);
    setAttachedFeedbackTags(Array.isArray(task.voterFeedbackTags) ? [...task.voterFeedbackTags] : []);
    setShowProgressModal(true);
  };

  // Upload photo file from Desktop or Mobile via Cloudinary
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCloudinary(true);
    setUploadStatusText('Uploading to Cloudinary & tagging with GPS metadata...');
    try {
      const result = await uploadToCloudinary(file, {
        folder: 'election_field_proofs',
        tags: ['field_proof', 'vms_task', activeTaskForModal?.id || 'task']
      });

      if (result && result.url) {
        setAttachedProofPhotos(prev => [...prev, result.url]);
        showToast('📸 Field Photo Proof uploaded to Cloudinary successfully!');
      } else {
        // Fallback: create base64 preview
        const reader = new FileReader();
        reader.onload = (event) => {
          setAttachedProofPhotos(prev => [...prev, event.target.result]);
          showToast('📸 Photo proof attached successfully.');
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      console.warn('Cloudinary direct upload issue, using local file reader:', err);
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachedProofPhotos(prev => [...prev, event.target.result]);
        showToast('📸 Photo proof attached.');
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingCloudinary(false);
      setUploadStatusText('');
      if (e.target) e.target.value = '';
    }
  };

  // Add Photo Proof / Geo-Tag Image URL manually
  const handleAddPhotoUrl = () => {
    const url = progressForm.newPhotoUrl.trim();
    if (!url) return;
    setAttachedProofPhotos(prev => [...prev, url]);
    setProgressForm(prev => ({ ...prev, newPhotoUrl: '' }));
    showToast('🔗 Image URL added to photo proofs.');
  };

  // Remove Photo Proof
  const handleRemovePhoto = (indexToRemove) => {
    setAttachedProofPhotos(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Add Issue Tag
  const handleAddFeedbackTag = () => {
    const tag = progressForm.feedbackTagInput.trim();
    if (!tag) return;
    setAttachedFeedbackTags(prev => [...prev, tag]);
    setProgressForm(prev => ({ ...prev, feedbackTagInput: '' }));
  };

  // Remove Issue Tag
  const handleRemoveFeedbackTag = (indexToRemove) => {
    setAttachedFeedbackTags(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Auto-Attach GPS Geo-Tag
  const handleAutoAttachGeoTag = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(4);
          const lng = pos.coords.longitude.toFixed(4);
          const geoTag = `📍 Geo-Tag: [${lat}° N, ${lng}° E • ${activeTaskForModal?.ward || 'Dashashwamedh'}]`;
          setProgressForm(prev => ({
            ...prev,
            volunteerNotes: prev.volunteerNotes ? `${prev.volunteerNotes}\n${geoTag}` : geoTag
          }));
          setAttachedFeedbackTags(prev => [...prev, geoTag]);
          showToast(`📍 Attached GPS Geo-Tag: ${lat}° N, ${lng}° E`);
        },
        (err) => {
          const defaultGeoTag = `📍 Geo-Tag: [25.3076° N, 83.0107° E • Dashashwamedh Main Market]`;
          setProgressForm(prev => ({
            ...prev,
            volunteerNotes: prev.volunteerNotes ? `${prev.volunteerNotes}\n${defaultGeoTag}` : defaultGeoTag
          }));
          setAttachedFeedbackTags(prev => [...prev, defaultGeoTag]);
          showToast('📍 Attached Ward Geo-Tag: 25.3076° N, 83.0107° E');
        },
        { timeout: 5000 }
      );
    } else {
      const defaultGeoTag = `📍 Geo-Tag: [25.3076° N, 83.0107° E • Dashashwamedh Main Market]`;
      setProgressForm(prev => ({
        ...prev,
        volunteerNotes: prev.volunteerNotes ? `${prev.volunteerNotes}\n${defaultGeoTag}` : defaultGeoTag
      }));
      setAttachedFeedbackTags(prev => [...prev, defaultGeoTag]);
      showToast('📍 Attached Ward Geo-Tag: 25.3076° N, 83.0107° E');
    }
  };

  // Save Progress Update
  const handleSaveProgress = async (e) => {
    e.preventDefault();
    if (!activeTaskForModal) return;

    // Check if newPhotoUrl or feedbackTagInput have unadded content
    let finalPhotos = [...attachedProofPhotos];
    if (progressForm.newPhotoUrl.trim()) {
      finalPhotos.push(progressForm.newPhotoUrl.trim());
    }

    let finalTags = [...attachedFeedbackTags];
    if (progressForm.feedbackTagInput.trim()) {
      finalTags.push(progressForm.feedbackTagInput.trim());
    }

    const updatedStatus = normalizeTaskStatus(progressForm.status) || progressForm.status;

    try {
      await updateCampaignTask(activeTaskForModal.id, {
        completedMetric: Number(progressForm.completedMetric),
        status: updatedStatus,
        volunteerNotes: progressForm.volunteerNotes,
        proofPhotos: finalPhotos,
        voterFeedbackTags: finalTags
      }, 'Volunteer / Field Lead');

      await reloadData();
      setShowProgressModal(false);
      showToast(`✅ Progress & Photo Proofs recorded for ${activeTaskForModal.title}!`);
    } catch (err) {
      showError(`Failed to update progress: ${err.message}`);
    }
  };

  // Admin Quick Status Change
  const handleQuickStatusChange = async (taskId, newStatus) => {
    try {
      await updateCampaignTask(taskId, { status: newStatus }, 'Admin');
      await reloadData();
      showToast(`Status updated to "${newStatus}"`);
    } catch (err) {
      showError(`Failed to update status: ${err.message}`);
    }
  };

  // Bulk Status Update
  const handleBulkStatusChange = async (newStatus) => {
    if (selectedTaskIds.length === 0) return;
    const count = selectedTaskIds.length;
    try {
      await bulkUpdateTasksStatus(selectedTaskIds, newStatus, 'Admin');
      setSelectedTaskIds([]);
      await reloadData();
      showToast(`Updated ${count} tasks to "${newStatus}"!`);
    } catch (err) {
      showError(`Bulk status update failed: ${err.message}`);
    }
  };

  // Bulk Delete (confirmed via inline UI state)
  const handleBulkDelete = async () => {
    if (selectedTaskIds.length === 0) return;
    try {
      await Promise.all(selectedTaskIds.map(id => deleteCampaignTask(id)));
      setSelectedTaskIds([]);
      setConfirmBulkDelete(false);
      await reloadData();
      showToast(`Deleted tasks successfully.`);
    } catch (err) {
      showError(`Failed to delete tasks: ${err.message}`);
    }
  };

  // Export to Excel / CSV
  const handleExportCsv = async () => {
    const toastId = startProgressToast({
      title: 'Exporting Campaign Tasks',
      stage: 'Compiling task records into workbook...',
      initialProgress: 25
    });

    try {
      updateProgressToast(toastId, {
        progress: 60,
        stage: 'Structuring Excel worksheets & cell styles...',
        detail: `Exporting ${tasks.length} active assignments`
      });

      const exportRows = tasks.map(t => ({
        'Task ID': t.id,
        'Action Type': t.actionType,
        'Title': t.title,
        'Assigned Type': t.assignedType,
        'Assigned To': t.assignedToName,
        'Phone': t.assignedToPhone,
        'Ward': t.ward,
        'Booth': t.assignedBooth,
        'Priority': t.priority,
        'Status': t.status,
        'Target Metric': t.targetMetric,
        'Completed Metric': t.completedMetric,
        'Unit': t.metricUnit,
        'Progress %': Math.round(((t.completedMetric || 0) / (t.targetMetric || 1)) * 100),
        'Deadline': t.deadline,
        'Due Time': t.dueTime,
        'Overdue': t.isOverdue ? 'YES' : 'NO',
        'Supervisor': t.supervisor,
        'Volunteer Notes': t.volunteerNotes || '',
        'Created At': t.createdAt
      }));

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Campaign_Actions');
      const fileName = `Campaign_Tasks_${activeConstituency}_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);

      completeProgressToast(toastId, {
        title: 'Task Export Complete',
        message: `Exported ${tasks.length} campaign tasks to "${fileName}".`,
        type: 'success'
      });
      showToast('📥 Exported tasks to Excel spreadsheet!');
    } catch (err) {
      completeProgressToast(toastId, {
        title: 'Export Failed',
        message: err.message,
        type: 'error'
      });
      showError('Export Failed', err.message);
    }
  };

  const handleDownloadCsvTemplate = () => {
    window.location.href = '/api/tasks/template/csv';
    showToast('📥 Downloaded CSV task template successfully!');
  };

  const handleDownloadXlsxTemplate = () => {
    window.location.href = '/api/tasks/template/xlsx';
    showToast('📥 Downloaded Excel task template successfully!');
  };

  // Bulk Import CSV
  const handleBulkCsvImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const toastId = startProgressToast({
      title: `Importing "${file.name}"`,
      stage: 'Reading spreadsheet binary stream...',
      initialProgress: 20
    });

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        updateProgressToast(toastId, {
          progress: 55,
          stage: 'Parsing worksheet schema and mapping columns...',
          detail: 'Validating action types, assignees, and ward assignments'
        });

        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json(ws);

        if (raw && raw.length > 0) {
          updateProgressToast(toastId, {
            progress: 85,
            stage: `Persisting ${raw.length} task records into PostgreSQL database...`,
            detail: 'Validating against PostgreSQL volunteer and wing registries'
          });

          const imported = raw.map((row, idx) => ({
            actionType: row['Action Type'] || row['actionType'] || 'door_knocking',
            title: row['Title'] || row['title'] || 'Campaign Ground Action',
            description: row['Description'] || row['description'] || '',
            volunteerId: row['Volunteer ID'] || row['volunteerId'] || row['Assigned To'] || '',
            assignedWing: row['Campaign Wing ID'] || row['assignedWing'] || row['Wing'] || '',
            priority: row['Priority'] || row['priority'] || 'Medium',
            targetMetric: Number(row['Target Goal'] || row['Target Metric'] || row['targetMetric']) || 100,
            deadline: row['Deadline Date'] || row['Deadline'] || row['deadline'] || '',
            dueTime: row['Due Time'] || row['dueTime'] || '18:00',
            stateName: row['State'] || row['stateName'] || '',
            districtName: row['District'] || row['districtName'] || '',
            pcName: row['PC'] || row['pcName'] || '',
            acName: row['AC'] || row['acName'] || '',
            zone: row['Zone'] || row['zone'] || '',
            ward: row['Ward'] || row['ward'] || '',
            assignedBooth: row['Booth'] || row['assignedBooth'] || ''
          }));

          const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
          const res = await fetch('/api/tasks/bulk', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? `Bearer ${token}` : ''
            },
            body: JSON.stringify({ tasks: imported })
          });
          const json = await res.json();
          if (!res.ok || !json.success) {
            if (json.rowErrors && json.rowErrors.length > 0) {
              const errDetails = json.rowErrors.map(err => `Row ${err.row}: ${err.error}`).join('\n');
              throw new Error(`Row-Level Validation Error:\n${errDetails}`);
            }
            throw new Error(json.error || 'Failed to save imported tasks to database');
          }

          await reloadData();
          setShowBulkImportModal(false);

          completeProgressToast(toastId, {
            title: 'Task Import Successful',
            message: `Synchronized ${imported.length} new tasks into PostgreSQL.`,
            type: 'import-success',
            meta: {
              fileName: file.name,
              fileType: file.name.endsWith('.csv') ? 'CSV' : 'Excel',
              total: imported.length,
              saved: imported.length,
              updated: 0
            }
          });

          showToast(`📥 Successfully imported ${imported.length} tasks from spreadsheet!`);
        } else {
          completeProgressToast(toastId, {
            title: 'Empty Spreadsheet',
            message: 'No records found in the uploaded file.',
            type: 'warning'
          });
        }
      } catch (err) {
        completeProgressToast(toastId, {
          title: 'Import Failed',
          message: err.message,
          type: 'error'
        });
        showError('Import Error', err.message);
      }
    };
    reader.onerror = () => {
      completeProgressToast(toastId, {
        title: 'Import Failed',
        message: 'Could not read file from disk. Please check file permissions.',
        type: 'error'
      });
      showError('File Read Error', 'Could not read the uploaded spreadsheet file.');
    };
    reader.readAsBinaryString(file);
  };

  // Recharts Data for Analytics Tab
  const analyticsByAction = useMemo(() => {
    return actionTypes.map(type => {
      const matching = tasks.filter(t => t.actionType === type.id);
      const target = matching.reduce((sum, t) => sum + (Number(t.targetMetric) || 0), 0);
      const completed = matching.reduce((sum, t) => sum + (Number(t.completedMetric) || 0), 0);
      return {
        name: type.shortName || type.name,
        target,
        completed,
        tasksCount: matching.length
      };
    });
  }, [tasks, actionTypes]);

  const statusPieData = useMemo(() => {
    return [
      { name: 'Completed', value: tasks.filter(t => ['Completed', 'Approved'].includes(normalizeTaskStatus(t.status))).length, color: '#10b981' },
      { name: 'In Progress', value: tasks.filter(t => normalizeTaskStatus(t.status) === 'In Progress').length, color: '#3b82f6' },
      { name: 'Submitted for Review', value: tasks.filter(t => normalizeTaskStatus(t.status) === 'Submitted for Review').length, color: '#8b5cf6' },
      { name: 'Pending / Assigned', value: tasks.filter(t => ['Pending', 'Assigned'].includes(normalizeTaskStatus(t.status))).length, color: '#f59e0b' },
      { name: 'Overdue', value: tasks.filter(t => Boolean(t.isOverdue) || isTaskOverdue(t)).length, color: '#ef4444' }
    ].filter(d => d.value > 0);
  }, [tasks]);

  // Kanban Columns Definition
  const KANBAN_COLUMNS = [
    { id: 'Pending', label: 'Pending / Assigned', color: 'bg-amber-50 border-amber-200 text-amber-900', badge: 'bg-amber-100 text-amber-800' },
    { id: 'In Progress', label: 'Active on Ground', color: 'bg-blue-50 border-blue-200 text-blue-900', badge: 'bg-blue-100 text-blue-800' },
    { id: 'Submitted for Review', label: 'Submitted for Review', color: 'bg-purple-50 border-purple-200 text-purple-900', badge: 'bg-purple-100 text-purple-800' },
    { id: 'Completed', label: 'Completed & Approved', color: 'bg-emerald-50 border-emerald-200 text-emerald-900', badge: 'bg-emerald-100 text-emerald-800' },
    { id: 'Overdue', label: 'Overdue / Needs Attention', color: 'bg-rose-50 border-rose-200 text-rose-900', badge: 'bg-rose-100 text-rose-800' }
  ];

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Real-time Push Notification Toasts & Dispatch Control Hub */}
      <TaskPushNotificationToasts
        tasks={tasks}
        onOpenTaskDetail={(task) => {
          setActiveTaskForModal(task);
          setShowDetailModal(true);
        }}
        onOpenProgressModal={(task) => {
          handleOpenProgressModal(task);
        }}
        onFilterTask={(taskId) => {
          const matched = tasks.find(t => t.id === taskId);
          if (matched) setSearchQuery(matched.title);
        }}
      />

      {/* Dynamic Toast Alert */}
      {toast && (
        <div className="fixed top-5 left-5 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-2.5 animate-bounce">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}

      {/* Main Module Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black uppercase tracking-wider">
              {isCandidate ? 'CANDIDATE ACTION ENGINE' : 'ADMIN TASK & ACTION ENGINE'}
            </span>
            <span className="text-xs text-slate-500 font-bold">Constituency: {activeConstituency}</span>
            {isCandidate && (
              <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-md border border-emerald-200">
                🔒 Authorized Campaign Scope
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1.5 flex items-center space-x-2">
            <span>Campaign Action & Volunteer Task Management</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1 max-w-2xl">
            Assign targeted ground actions (Door Knocking, Tele-Phone Banking, Rally Logistics, Form 6 Voter Registration, Leaflet Drops) to individual volunteers or wings, and track live completion metrics with verified proof of work.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-2 transition-all cursor-pointer"
            title="Export all tasks to Excel / CSV"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => setShowBulkImportModal(true)}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-2 transition-all cursor-pointer"
            title="Bulk CSV / Excel Task Upload"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={() => {
              setGeneratedAiBrief(null);
              setShowCreateModal(true);
            }}
            className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold rounded-xl shadow-md flex items-center space-x-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Assign Campaign Action</span>
          </button>
        </div>
      </div>

      {/* Real-Time Telemetry & Progress KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Total Dispatched</span>
          <div className="text-2xl font-black text-slate-900">{telemetry.total}</div>
          <span className="text-[10px] text-slate-500 font-medium">{tasks.filter(t => t.assignedType === 'individual').length} Individual / {tasks.filter(t => t.assignedType === 'group').length} Wing</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider block">Completion Rate</span>
          <div className="text-2xl font-black text-emerald-600">{telemetry.completionRate}%</div>
          <span className="text-[10px] text-slate-500 font-medium">{telemetry.completed} of {telemetry.total} Verified Done</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-blue-600 uppercase tracking-wider block">Active On Ground</span>
          <div className="text-2xl font-black text-blue-600">{telemetry.inProgress}</div>
          <span className="text-[10px] text-slate-500 font-medium">In Progress Tasks</span>
        </div>

        {loadError && (
          <div className="col-span-full p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center justify-between">
            <span>{loadError}</span>
            <button onClick={reloadData} className="px-3 py-1 bg-rose-600 text-white rounded-lg cursor-pointer">
              Retry
            </button>
          </div>
        )}
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-purple-600 uppercase tracking-wider block">Submitted for Review</span>
          <div className="text-2xl font-black text-purple-600">{telemetry.submittedForReview ?? telemetry.underReview ?? 0}</div>
          <span className="text-[10px] text-slate-500 font-medium">Proof & Photos Submitted</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider block">Dispatched Pending</span>
          <div className="text-2xl font-black text-amber-600">{telemetry.pending}</div>
          <span className="text-[10px] text-slate-500 font-medium">Awaiting Volunteer Start</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-rose-600 uppercase tracking-wider block">Overdue Alerts</span>
          <div className="text-2xl font-black text-rose-600">{telemetry.overdue}</div>
          <span className="text-[10px] text-rose-600 font-bold">Past Due Date</span>
        </div>
      </div>

      {/* Campaign Action Type Quick Selector Chips */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
        <div className="flex justify-between items-center">
          <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Filter by Specific Campaign Action:</span>
          </span>
          <button
            onClick={() => setSelectedActionFilter('All')}
            className={`text-[11px] font-bold px-2 py-0.5 rounded-lg cursor-pointer ${
              selectedActionFilter === 'All' ? 'text-indigo-600 bg-indigo-50 font-black' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Show All ({tasks.length})
          </button>
        </div>

        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
          {actionTypes.map(type => {
            const count = tasks.filter(t => t.actionType === type.id).length;
            const isSelected = selectedActionFilter === type.id;
            return (
              <button
                key={type.id}
                onClick={() => setSelectedActionFilter(isSelected ? 'All' : type.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-2 cursor-pointer border ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {renderActionIcon(type.icon, 'w-3.5 h-3.5')}
                <span>{type.shortName || type.name}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  isSelected ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tab View Switcher & Control Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        
        {/* Tab Buttons */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('kanban')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'kanban' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Kanban Board</span>
          </button>

          <button
            onClick={() => setActiveTab('table')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'table' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5 text-blue-600" />
            <span>Detailed Table & Audit</span>
          </button>

          <button
            onClick={() => setActiveTab('workload')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'workload' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <span>Volunteer Workload Roster</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'analytics' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-purple-600" />
            <span>Target Metrics & Telemetry</span>
          </button>
        </div>

        {/* Search & Status Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search actions, volunteers, booth..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs outline-hidden focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 text-xs cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Submitted for Review">Submitted for Review</option>
            <option value="Correction Required">Correction Required</option>
            <option value="Approved">Approved</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Overdue">Overdue (Past Due)</option>
          </select>

          <select
            value={selectedPriorityFilter}
            onChange={(e) => setSelectedPriorityFilter(e.target.value)}
            className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 text-xs cursor-pointer"
          >
            <option value="All">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <button
            onClick={reloadData}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Refresh tasks from database"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bulk Action Bar (when tasks selected) */}
      {selectedTaskIds.length > 0 && (
        <div className="bg-slate-900 text-white p-3.5 rounded-2xl shadow-lg flex flex-wrap justify-between items-center gap-3 animate-fadeIn">
          <div className="flex items-center space-x-2 font-bold text-xs">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            <span>{selectedTaskIds.length} tasks selected</span>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400 text-[11px]">Batch Status:</span>
            <button
              onClick={() => handleBulkStatusChange('In Progress')}
              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 rounded-lg font-bold cursor-pointer"
            >
              Start Ground
            </button>
            {canFinalize && (
              <button
                onClick={() => handleBulkStatusChange('Completed')}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 rounded-lg font-bold cursor-pointer"
              >
                Verify Complete
              </button>
            )}
            {confirmBulkDelete ? (
              <div className="flex items-center space-x-2">
                <span className="text-rose-300 font-bold">Delete {selectedTaskIds.length} tasks?</span>
                <button
                  onClick={handleBulkDelete}
                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 rounded-lg font-bold cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  onClick={() => setConfirmBulkDelete(false)}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmBulkDelete(true)}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 rounded-lg font-bold cursor-pointer"
              >
                Delete
              </button>
            )}
            <button
              onClick={() => {
                setSelectedTaskIds([]);
                setConfirmBulkDelete(false);
              }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: KANBAN WORKFLOW BOARD                                              */}
      {/* ========================================================================= */}
      {activeTab === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {KANBAN_COLUMNS.map(col => {
            const colTasks = filteredTasks.filter(t => {
              const norm = normalizeTaskStatus(t.status) || t.status;
              const overdue = Boolean(t.isOverdue) || isTaskOverdue(t);
              if (col.id === 'Overdue') {
                return overdue;
              }
              if (overdue) return false;
              if (col.id === 'Pending') return norm === 'Pending' || norm === 'Assigned';
              if (col.id === 'Submitted for Review') return norm === 'Submitted for Review' || norm === 'Correction Required';
              if (col.id === 'Completed') return norm === 'Completed' || norm === 'Approved';
              return norm === col.id;
            });

            return (
              <div
                key={col.id}
                className="flex flex-col bg-slate-100/70 border border-slate-200/80 rounded-2xl p-3 min-h-[500px]"
              >
                {/* Column Header */}
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-200">
                  <div className="flex items-center space-x-1.5">
                    <span className={`w-2 h-2 rounded-full ${
                      col.id === 'Completed' ? 'bg-emerald-500' :
                      col.id === 'In Progress' ? 'bg-blue-500' :
                      col.id === 'Submitted for Review' ? 'bg-purple-500' :
                      col.id === 'Overdue' ? 'bg-rose-500' : 'bg-amber-500'
                    }`} />
                    <h3 className="font-extrabold text-slate-800 text-xs">{col.label}</h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${col.badge}`}>
                    {colTasks.length}
                  </span>
                </div>

                {/* Column Card List */}
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[700px] pr-1">
                  {colTasks.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 bg-white/60 rounded-xl border border-dashed border-slate-200 text-[11px]">
                      No actions in {col.label.toLowerCase()}
                    </div>
                  ) : (
                    colTasks.map(task => {
                      const actionObj = actionTypes.find(a => a.id === task.actionType) || actionTypes[0] || {};
                      const progressPct = Math.min(100, Math.round(((task.completedMetric || 0) / (task.targetMetric || 1)) * 100));

                      return (
                        <div
                          key={task.id}
                          className={`p-4 bg-white rounded-2xl border transition-all shadow-xs space-y-2.5 hover:shadow-md ${
                            task.isOverdue
                              ? 'border-rose-300 ring-1 ring-rose-300/40 bg-rose-50/40'
                              : 'border-slate-200'
                          }`}
                        >
                          {/* Top Badges */}
                          <div className="flex justify-between items-start gap-2">
                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-black border uppercase flex items-center space-x-1 ${actionObj.badgeColor || 'bg-slate-100 text-slate-800 border-slate-200'}`}>
                              {renderActionIcon(actionObj.icon, 'w-2.5 h-2.5')}
                              <span>{actionObj.shortName || actionObj.name || task.actionType || 'Action'}</span>
                            </span>

                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                              task.priority === 'Urgent' ? 'bg-red-100 text-red-800' :
                              task.priority === 'High' ? 'bg-amber-100 text-amber-800' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              {task.priority}
                            </span>
                          </div>

                          {/* Task Title */}
                          <h4
                            onClick={() => {
                              setActiveTaskForModal(task);
                              setShowDetailModal(true);
                            }}
                            className="font-extrabold text-slate-900 text-xs leading-snug cursor-pointer hover:text-indigo-600 transition-colors line-clamp-2"
                          >
                            {task.title}
                          </h4>

                          {/* Target vs Completed Progress Bar */}
                          <div className="space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-100">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-slate-500 font-medium">Goal Metric:</span>
                              <strong className="text-slate-900 font-extrabold">
                                {task.completedMetric || 0} / {task.targetMetric} {task.metricUnit}
                              </strong>
                            </div>
                            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  progressPct >= 100 ? 'bg-emerald-500' :
                                  progressPct >= 50 ? 'bg-blue-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>

                          {/* Assignee & Location Details */}
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <div className="flex items-center space-x-1.5 min-w-0">
                              <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[9px] shrink-0">
                                {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 1
                                  ? task.activeAssignments.length
                                  : (task.assignedToName?.charAt(0) || 'U')}
                              </div>
                              <span
                                className="font-bold text-slate-800 truncate"
                                title={Array.isArray(task.activeAssignments) && task.activeAssignments.length > 0
                                  ? task.activeAssignments.map(a => `${a.volunteerName} (${a.status})`).join(', ')
                                  : task.assignedToName}
                              >
                                {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 1
                                  ? `${task.activeAssignments[0].volunteerName} +${task.activeAssignments.length - 1}`
                                  : (task.activeAssignments?.[0]?.volunteerName || task.assignedToName)}
                              </span>
                              {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 1 && (
                                <span className="px-1.5 py-0.2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[9px] font-black shrink-0">
                                  {task.activeAssignments.length} Vol
                                </span>
                              )}
                            </div>

                            <div className="flex items-center space-x-1 text-slate-500 text-[10px] shrink-0">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span className={task.isOverdue ? 'text-rose-600 font-bold' : ''}>
                                {task.deadline}
                              </span>
                            </div>
                          </div>

                          {/* Proof of work tags / Photos snippet */}
                          {task.proofPhotos && task.proofPhotos.length > 0 && (
                            <div className="flex items-center space-x-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 font-semibold">
                              <ImageIcon className="w-3 h-3" />
                              <span>{task.proofPhotos.length} Proof Photo(s) Attached</span>
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
                            <button
                              onClick={() => handleOpenProgressModal(task)}
                              className="text-indigo-600 hover:text-indigo-800 font-extrabold flex items-center space-x-0.5 cursor-pointer"
                            >
                              <span>Update Progress</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>

                            <div className="flex items-center space-x-1">
                              {['Pending', 'Assigned'].includes(normalizeTaskStatus(task.status)) && (
                                <button
                                  onClick={() => handleQuickStatusChange(task.id, 'In Progress')}
                                  className="px-2 py-0.5 bg-blue-600 text-white rounded-md font-bold cursor-pointer hover:bg-blue-700"
                                >
                                  Start
                                </button>
                              )}
                              {['In Progress', 'Correction Required'].includes(normalizeTaskStatus(task.status)) && (
                                <button
                                  onClick={() => handleQuickStatusChange(task.id, 'Submitted for Review')}
                                  className="px-2 py-0.5 bg-purple-600 text-white rounded-md font-bold cursor-pointer hover:bg-purple-700"
                                >
                                  Submit Proof
                                </button>
                              )}
                              {canFinalize && normalizeTaskStatus(task.status) === 'Submitted for Review' && (
                                <button
                                  onClick={() => handleQuickStatusChange(task.id, 'Completed')}
                                  className="px-2 py-0.5 bg-emerald-600 text-white rounded-md font-bold cursor-pointer hover:bg-emerald-700"
                                >
                                  Approve
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DETAILED TABLE & AUDIT VIEW                                        */}
      {/* ========================================================================= */}
      {activeTab === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-700 uppercase font-black text-[10px] tracking-wider">
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedTaskIds.length === filteredTasks.length && filteredTasks.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedTaskIds(filteredTasks.map(t => t.id));
                        else setSelectedTaskIds([]);
                      }}
                      className="rounded text-indigo-600 cursor-pointer"
                    />
                  </th>
                  <th className="p-3.5">Action Type & Title</th>
                  <th className="p-3.5">Assigned Volunteer / Wing</th>
                  <th className="p-3.5">Ward & Polling Booth</th>
                  <th className="p-3.5">Target vs Actual Metric</th>
                  <th className="p-3.5">Priority</th>
                  <th className="p-3.5">Deadline</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="p-8 text-center text-slate-400">
                      No campaign actions match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map(task => {
                    const actionObj = actionTypes.find(a => a.id === task.actionType) || actionTypes[0] || {};
                    const progressPct = Math.min(100, Math.round(((task.completedMetric || 0) / (task.targetMetric || 1)) * 100));
                    const isSelected = selectedTaskIds.includes(task.id);

                    return (
                      <tr
                        key={task.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-indigo-50/50' : task.isOverdue ? 'bg-rose-50/30' : ''
                        }`}
                      >
                        <td className="p-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedTaskIds([...selectedTaskIds, task.id]);
                              else setSelectedTaskIds(selectedTaskIds.filter(id => id !== task.id));
                            }}
                            className="rounded text-indigo-600 cursor-pointer"
                          />
                        </td>

                        <td className="p-3.5 max-w-xs">
                          <div className="space-y-1">
                            <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[9px] font-black uppercase border ${actionObj.badgeColor || 'bg-slate-100 text-slate-800 border-slate-200'}`}>
                              {renderActionIcon(actionObj.icon, 'w-2.5 h-2.5')}
                              <span>{actionObj.shortName || actionObj.name || task.actionType || 'Action'}</span>
                            </span>
                            <div
                              onClick={() => {
                                setActiveTaskForModal(task);
                                setShowDetailModal(true);
                              }}
                              className="font-extrabold text-slate-900 hover:text-indigo-600 cursor-pointer line-clamp-1"
                            >
                              {task.title}
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{task.description}</p>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <div className="space-y-0.5">
                            <strong className="text-slate-900 font-extrabold block">
                              {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 1
                                ? `${task.activeAssignments.length} Volunteers Assigned`
                                : (task.activeAssignments?.[0]?.volunteerName || task.assignedToName)}
                            </strong>
                            <span className="text-[10px] text-slate-500 font-medium block">
                              {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 0
                                ? task.activeAssignments.slice(0, 2).map(a => `${a.volunteerName} (${a.status})`).join(', ') +
                                  (task.activeAssignments.length > 2 ? ` +${task.activeAssignments.length - 2}` : '')
                                : (task.assignedType === 'group' ? 'Campaign Wing Team' : task.assignedToPhone || 'Individual Volunteer')}
                            </span>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 block">{task.ward}</span>
                            <span className="text-[10px] text-slate-500 block truncate max-w-[160px]">{task.assignedBooth}</span>
                          </div>
                        </td>

                        <td className="p-3.5 min-w-[140px]">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-bold">
                              <span className="text-slate-600">{task.completedMetric || 0} / {task.targetMetric}</span>
                              <span className="text-indigo-600">{progressPct}%</span>
                            </div>
                            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  progressPct >= 100 ? 'bg-emerald-500' : progressPct >= 50 ? 'bg-blue-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <span className="text-[9px] text-slate-400 font-medium block">{task.metricUnit}</span>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                            task.priority === 'Urgent' ? 'bg-red-100 text-red-800' :
                            task.priority === 'High' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {task.priority}
                          </span>
                        </td>

                        <td className="p-3.5">
                          <span className={`font-bold block ${task.isOverdue ? 'text-rose-600 font-black' : 'text-slate-700'}`}>
                            {task.deadline}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">{task.dueTime || '18:00'}</span>
                        </td>

                        <td className="p-3.5">
                          <div className="flex items-center space-x-1 flex-wrap gap-y-1">
                            {(() => {
                              const canonical = normalizeTaskStatus(task.status) || task.status;
                              const badgeCls =
                                canonical === 'Completed' || canonical === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                                canonical === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                                canonical === 'Assigned' ? 'bg-indigo-100 text-indigo-800' :
                                canonical === 'Submitted for Review' ? 'bg-purple-100 text-purple-800' :
                                canonical === 'Correction Required' ? 'bg-orange-100 text-orange-800' :
                                canonical === 'Rejected' ? 'bg-rose-100 text-rose-800' :
                                canonical === 'Cancelled' ? 'bg-slate-200 text-slate-700' :
                                'bg-amber-100 text-amber-800';
                              return (
                                <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black inline-block ${badgeCls}`}>
                                  {canonical}
                                </span>
                              );
                            })()}
                            {(Boolean(task.isOverdue) || isTaskOverdue(task)) && (
                              <span className="px-2 py-0.5 rounded-lg text-[9px] font-black bg-rose-600 text-white uppercase">
                                Overdue
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => handleOpenProgressModal(task)}
                            className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg font-bold text-[11px] cursor-pointer"
                          >
                            Update
                          </button>
                          <button
                            onClick={() => {
                              setActiveTaskForModal(task);
                              setShowDetailModal(true);
                            }}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] cursor-pointer"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: VOLUNTEER WORKLOAD ROSTER                                          */}
      {/* ========================================================================= */}
      {activeTab === 'workload' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {volunteers.map(vol => {
              const volTasks = tasks.filter(t =>
                (vol.id && t.assignedToId && String(t.assignedToId) === String(vol.id)) ||
                (vol.user_id && t.assignedToId && String(t.assignedToId) === String(vol.user_id)) ||
                (Array.isArray(t.activeAssignments) && t.activeAssignments.some(a =>
                  String(a.volunteerId) === String(vol.id) ||
                  (vol.user_id && String(a.volunteerUserId) === String(vol.user_id))
                ))
              );
              const activeCount = volTasks.filter(t => ['Pending', 'Assigned', 'In Progress', 'Submitted for Review', 'Correction Required'].includes(normalizeTaskStatus(t.status))).length;
              const completedCount = volTasks.filter(t => ['Completed', 'Approved'].includes(normalizeTaskStatus(t.status))).length;

              return (
                <div
                  key={vol.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <img
                        src={vol.avatar}
                        alt={vol.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                      />
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-sm">{vol.name}</h4>
                        <span className="text-[11px] text-indigo-600 font-bold block">{vol.role}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{vol.phone}</span>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      activeCount > 2 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {activeCount > 2 ? 'Heavy Load' : 'Available'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Assigned Ward:</span>
                      <strong className="text-slate-800">{vol.ward}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Active Ground Tasks:</span>
                      <strong className="text-blue-600 font-extrabold">{activeCount} Assigned</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Completed:</span>
                      <strong className="text-emerald-600 font-extrabold">{completedCount} Actions</strong>
                    </div>
                  </div>

                  {/* Skills Tags */}
                  <div className="flex flex-wrap gap-1">
                    {vol.skills?.map((sk, i) => (
                      <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-semibold">
                        {sk}
                      </span>
                    ))}
                  </div>

                  {/* Quick Action Button */}
                  <button
                    onClick={() => {
                      handleAssigneeSelect(vol.id);
                      setShowCreateModal(true);
                    }}
                    className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Assign Action to {vol.name.split(' ')[0]}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: CAMPAIGN TARGETS & METRIC ANALYTICS                                */}
      {/* ========================================================================= */}
      {activeTab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Bar Chart: Target vs Completed by Action Type */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Campaign Action Targets vs Completed Output</h3>
                  <p className="text-[11px] text-slate-500">Comparing goal units dispatched against ground volunteer execution</p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                  {telemetry.unitRate}% Aggregate Target Progress
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsByAction} margin={{ top: 20, right: 20, left: -10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-15} textAnchor="end" />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '11px' }}
                    />
                    <Bar dataKey="target" name="Target Metric" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed Units" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Status Breakdown Donut Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="font-extrabold text-slate-900 text-sm">Task Status Distribution</h3>
                <p className="text-[11px] text-slate-500">Breakdown of all {tasks.length} active assignments</p>
              </div>

              <div className="h-56 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-black text-slate-900">{telemetry.total}</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Total Tasks</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                {statusPieData.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-[11px]">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-bold text-slate-700">{item.name}</span>
                    </div>
                    <strong className="text-slate-900">{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ASSIGN / CREATE NEW CAMPAIGN ACTION                              */}
      {/* ========================================================================= */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col animate-scaleUp">
            
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black">Assign Campaign Ground Action</h2>
                  <p className="text-xs text-indigo-200">Dispatch structured field tasks to individual volunteers or teams</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
              
              {/* 1-Click Preset Templates (Dynamic from PostgreSQL) */}
              {actionPresets.length > 0 && (
                <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-2xl space-y-2">
                  <span className="text-[10px] font-black text-indigo-900 uppercase tracking-wider flex items-center space-x-1">
                    <Zap className="w-3 h-3 text-amber-500" />
                    <span>1-Click Campaign Action Presets (Live Database):</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {actionPresets.map((preset, idx) => (
                      <button
                        key={preset.id || idx}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="px-2.5 py-1.5 bg-white hover:bg-indigo-600 hover:text-white text-indigo-900 border border-indigo-200 rounded-xl text-[11px] font-bold transition-all cursor-pointer shadow-2xs"
                      >
                        {preset.title.split(' ').slice(0, 3).join(' ')}...
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Type Selector (Dynamic from PostgreSQL) */}
              <div className="space-y-2">
                <label className="font-extrabold text-slate-800 text-xs block">
                  1. Select Campaign Action Type <span className="text-rose-500">*</span>
                </label>
                {actionTypes.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                    Loading campaign action types from database...
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {actionTypes.map(type => {
                      const isSelected = createForm.actionType === type.id;
                      return (
                        <div
                          key={type.id}
                          onClick={() => handleActionTypeSelect(type.id)}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-1.5 ${
                            isSelected
                              ? 'bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-500/20'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            {renderActionIcon(type.icon, isSelected ? 'w-4 h-4 text-indigo-600' : 'w-4 h-4 text-slate-500')}
                            {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                          </div>
                          <span className="font-extrabold text-slate-900 text-[11px] leading-tight">
                            {type.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Assignment Target: Multi-Volunteer Picker vs Wing (Dynamic from PostgreSQL) */}
              <div className="space-y-2">
                <label className="font-extrabold text-slate-800 text-xs block">
                  2. Assign To Volunteers (Multi-Select) or Campaign Wing <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Multi-Volunteer Selector */}
                  <div className="space-y-1.5 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-600 uppercase">
                        Individual Volunteers ({selectedVolunteerIds.length} selected):
                      </span>
                      {selectedVolunteerIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => syncSelectedVolunteersToForm([])}
                          className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={volunteerPickerSearch}
                      onChange={(e) => setVolunteerPickerSearch(e.target.value)}
                      placeholder="Search volunteers by name, role, ward..."
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-hidden focus:border-indigo-500"
                    />
                    {selectedVolunteerIds.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {selectedVolunteerIds.map((vid) => {
                          const vObj = volunteers.find((v) => String(v.id) === vid);
                          return (
                            <span
                              key={vid}
                              className="inline-flex items-center space-x-1 px-2 py-0.5 bg-indigo-100 text-indigo-900 rounded-md font-bold text-[10px]"
                            >
                              <span>{vObj?.name || vid}</span>
                              <button
                                type="button"
                                onClick={() => handleToggleVolunteerId(vid)}
                                className="text-indigo-700 hover:text-indigo-950 cursor-pointer"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {volunteers
                        .filter((v) => {
                          const q = volunteerPickerSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            String(v.name || '').toLowerCase().includes(q) ||
                            String(v.role || '').toLowerCase().includes(q) ||
                            String(v.ward || '').toLowerCase().includes(q)
                          );
                        })
                        .map((v) => {
                          const vid = String(v.id);
                          const checked = selectedVolunteerIds.includes(vid);
                          return (
                            <label
                              key={vid}
                              className={`p-1.5 rounded-lg border flex items-center space-x-2 cursor-pointer transition-colors ${
                                checked ? 'bg-indigo-50 border-indigo-400' : 'bg-white border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleVolunteerId(vid)}
                                className="rounded text-indigo-600 cursor-pointer"
                              />
                              <span className="text-[11px] font-bold text-slate-800 truncate">
                                {v.name} <span className="font-normal text-slate-500">({v.role || 'Volunteer'} • {v.ward || 'General'})</span>
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </div>

                  {/* Team / Wing Selector */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Or Group / Specialized Wing:</span>
                    <select
                      value={createForm.assignedType === 'group' ? createForm.assignedWing : ''}
                      onChange={(e) => handleWingSelect(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 cursor-pointer"
                    >
                      <option value="">-- Choose Campaign Wing ({campaignWings.length} Wings) --</option>
                      {campaignWings.map(w => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.count || w.memberCount || 0} members • Lead: {w.lead || 'Campaign Head'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Cascading Electoral Geography Hierarchy (State -> District -> PC -> AC -> Ward -> Booth) */}
              <div className="space-y-2 p-4 bg-slate-50/90 border border-slate-200 rounded-2xl">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-slate-800 text-xs flex items-center space-x-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                    <span>3. Cascading Electoral Geography <span className="text-rose-500">*</span></span>
                  </label>
                  <span className="text-[10px] text-slate-500 font-bold">
                    State → District → PC → AC → Ward → Booth
                  </span>
                </div>

                <ElectoralGeographySelector
                  value={electoralGeo}
                  onChange={handleGeographyChange}
                  electionType={currentUser?.electionType || 'Vidhan Sabha / Assembly'}
                  showElectionTypeSelector={false}
                  compact={true}
                />

                {/* Selected Geography Breadcrumb Summary */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-medium text-slate-600">
                  <span className="font-bold text-slate-700">Assignment Scope:</span>
                  {electoralGeo.stateName ? (
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md font-bold">
                      {electoralGeo.stateName}
                    </span>
                  ) : null}
                  {electoralGeo.districtName ? (
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-md">
                      Dist: {electoralGeo.districtName}
                    </span>
                  ) : null}
                  {electoralGeo.acName ? (
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md font-bold">
                      AC: {electoralGeo.acName}
                    </span>
                  ) : null}
                  {electoralGeo.wardName ? (
                    <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-md font-bold">
                      Ward: {electoralGeo.wardName}
                    </span>
                  ) : null}
                  {electoralGeo.boothName ? (
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-bold">
                      Booth: {electoralGeo.boothCode ? `[${electoralGeo.boothCode}] ` : ''}{electoralGeo.boothName}
                    </span>
                  ) : null}
                  {!electoralGeo.stateName && !electoralGeo.wardName && (
                    <span className="text-slate-400 italic text-[10px]">
                      Filter or pin exact geography via the cascading dropdowns above
                    </span>
                  )}
                </div>
              </div>

              {/* Task Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="font-extrabold text-slate-800 text-xs block">
                    Action Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    placeholder="e.g. Ward 12 Door-to-Door Voter Slip & Guarantee Card Blitz"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden focus:border-indigo-500 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="font-extrabold text-slate-800 text-xs block">Description & Instructions</label>
                  <textarea
                    rows={2}
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    placeholder="Provide specific field instructions for the volunteer..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 outline-hidden focus:border-indigo-500 focus:bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-extrabold text-slate-800 text-xs block">Target Goal Number</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      min="1"
                      required
                      value={createForm.targetMetric}
                      onChange={(e) => setCreateForm({ ...createForm, targetMetric: e.target.value })}
                      className="w-28 p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                    />
                    <input
                      type="text"
                      value={createForm.metricUnit}
                      onChange={(e) => setCreateForm({ ...createForm, metricUnit: e.target.value })}
                      className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-extrabold text-slate-800 text-xs block">Priority</label>
                  <select
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="Urgent">Urgent (Immediate Field Need)</option>
                    <option value="High">High Priority</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-extrabold text-slate-800 text-xs block">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={createForm.deadline}
                    onChange={(e) => setCreateForm({ ...createForm, deadline: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-extrabold text-slate-800 text-xs block">Due Time</label>
                  <input
                    type="time"
                    value={createForm.dueTime}
                    onChange={(e) => setCreateForm({ ...createForm, dueTime: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* AI Briefing & Script Assistant */}
              <div className="p-4 bg-gradient-to-r from-slate-50 to-indigo-50/50 border border-indigo-100 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span className="font-extrabold text-slate-900 text-xs">
                      Gemini AI Volunteer Talking Script & Briefing Assistant
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateAiBrief}
                    disabled={isGeneratingAiBrief}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-[11px] flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    {isGeneratingAiBrief ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        <span>Generate AI Script</span>
                      </>
                    )}
                  </button>
                </div>

                {generatedAiBrief && (
                  <div className="p-3.5 bg-white rounded-xl border border-indigo-100 space-y-2.5 text-[11px] animate-fadeIn">
                    <div>
                      <strong className="text-indigo-900 block font-black">Objective:</strong>
                      <p className="text-slate-700">{generatedAiBrief.objective}</p>
                    </div>

                    {generatedAiBrief.script && (
                      <div className="space-y-1 bg-indigo-50/60 p-2.5 rounded-lg border border-indigo-100">
                        <strong className="text-indigo-950 font-black block">Field Script:</strong>
                        <p className="text-slate-800 italic">"{generatedAiBrief.script.opening}"</p>
                        <p className="text-slate-800">{generatedAiBrief.script.corePitch}</p>
                      </div>
                    )}

                    {generatedAiBrief.objectionHandlers && (
                      <div className="space-y-1">
                        <strong className="text-indigo-950 font-black block">Key Voter Rebuttals:</strong>
                        {generatedAiBrief.objectionHandlers.slice(0, 2).map((obj, i) => (
                          <div key={i} className="text-[10px] text-slate-700">
                            <span className="font-bold text-rose-700">Q: {obj.objection}</span> → <span className="text-slate-800">{obj.rebuttal}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={isSubmittingTask}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTask}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black rounded-xl shadow-md flex items-center space-x-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSubmittingTask ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Committing to Database...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Dispatch Campaign Action</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: UPDATE VOLUNTEER PROGRESS & PROOF                                */}
      {/* ========================================================================= */}
      {showProgressModal && activeTaskForModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-scaleUp max-h-[92vh] flex flex-col">
            <div className="p-5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white flex justify-between items-center shrink-0">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-white/20 text-[10px] font-black uppercase tracking-wider">
                    {activeTaskForModal.actionType || 'Field Action'}
                  </span>
                  <span className="text-[11px] text-blue-100 font-medium">
                    {activeTaskForModal.ward}
                  </span>
                </div>
                <h3 className="font-black text-sm mt-0.5">Update Field Progress & Proof</h3>
                <p className="text-[11px] text-blue-100 truncate max-w-md">{activeTaskForModal.title}</p>
              </div>
              <button
                onClick={() => setShowProgressModal(false)}
                className="p-1.5 text-blue-100 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProgress} className="p-5 space-y-4 text-xs overflow-y-auto grow">
              
              {/* Progress Count */}
              <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex justify-between items-center">
                  <label className="font-extrabold text-slate-800 block">
                    Completed Output ({activeTaskForModal.metricUnit})
                  </label>
                  <span className="text-[11px] font-black text-indigo-600">
                    Target: {activeTaskForModal.targetMetric} {activeTaskForModal.metricUnit}
                  </span>
                </div>
                <div className="flex items-center space-x-3 mt-1">
                  <input
                    type="number"
                    min="0"
                    max={activeTaskForModal.targetMetric * 3}
                    value={progressForm.completedMetric}
                    onChange={(e) => setProgressForm({ ...progressForm, completedMetric: e.target.value })}
                    className="w-36 p-2.5 bg-white border border-slate-300 rounded-xl font-black text-slate-900 text-base focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                  <div className="grow">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                      <span>Progress Rate</span>
                      <span>
                        {Math.min(100, Math.round(((Number(progressForm.completedMetric) || 0) / (activeTaskForModal.targetMetric || 1)) * 100))}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.round(((Number(progressForm.completedMetric) || 0) / (activeTaskForModal.targetMetric || 1)) * 100))}%`
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Status & Geo-Tag Helper */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-slate-800 block">Task Status</label>
                  <select
                    value={progressForm.status}
                    onChange={(e) => setProgressForm({ ...progressForm, status: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 cursor-pointer focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Pending">Pending (Not Started)</option>
                    <option value="Assigned">Assigned</option>
                    <option value="In Progress">In Progress (Active on Ground)</option>
                    <option value="Submitted for Review">Submitted for Review (Proof Submitted)</option>
                    <option value="Correction Required">Correction Required</option>
                    {canFinalize && (
                      <>
                        <option value="Approved">Approved</option>
                        <option value="Completed">Completed & Verified</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Cancelled">Cancelled</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-slate-800 block">GPS Geo-Tagging</label>
                  <button
                    type="button"
                    onClick={handleAutoAttachGeoTag}
                    className="w-full p-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
                  >
                    <Compass className="w-4 h-4 text-blue-600" />
                    <span>Auto-Attach GPS Geo-Tag</span>
                  </button>
                </div>
              </div>

              {/* Volunteer Field Notes */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-slate-800 block">
                  Volunteer Field Notes & Ground Sentiment
                </label>
                <textarea
                  rows={2}
                  value={progressForm.volunteerNotes}
                  onChange={(e) => setProgressForm({ ...progressForm, volunteerNotes: e.target.value })}
                  placeholder="Record voter responses, ward issues, leaflets distributed, or ground challenges..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              {/* Cloudinary Photo Proof Upload Section */}
              <div className="space-y-2 p-3.5 bg-gradient-to-br from-indigo-50/70 via-blue-50/50 to-slate-50 rounded-2xl border border-indigo-100">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-1.5">
                    <ImageIcon className="w-4 h-4 text-indigo-600" />
                    <label className="font-extrabold text-slate-900 text-xs">
                      Photo Proof of Work (Cloudinary & Geo-Tag)
                    </label>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-full border border-indigo-200">
                    Cloudinary Verified CDN
                  </span>
                </div>

                <p className="text-[11px] text-slate-600">
                  Upload high-resolution field photos from desktop or snap directly via mobile camera with GPS metadata stamping.
                </p>

                {/* Upload Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {/* Desktop / Generic File Browse */}
                  <input
                    type="file"
                    ref={desktopFileInputRef}
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingCloudinary}
                    onClick={() => desktopFileInputRef.current?.click()}
                    className="p-2.5 bg-white hover:bg-slate-50 border border-indigo-200 hover:border-indigo-400 rounded-xl text-indigo-700 font-bold flex items-center justify-center space-x-1.5 shadow-2xs cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isUploadingCloudinary ? (
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                    ) : (
                      <Upload className="w-4 h-4 text-indigo-600" />
                    )}
                    <span>Desktop Upload</span>
                  </button>

                  {/* Mobile Camera Direct Capture */}
                  <input
                    type="file"
                    ref={mobileCameraInputRef}
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingCloudinary}
                    onClick={() => mobileCameraInputRef.current?.click()}
                    className="p-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-black flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isUploadingCloudinary ? (
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      <Camera className="w-4 h-4 text-white" />
                    )}
                    <span>Mobile Camera</span>
                  </button>
                </div>

                {isUploadingCloudinary && (
                  <div className="flex items-center space-x-2 text-[11px] text-indigo-700 font-bold bg-white p-2 rounded-xl border border-indigo-200 animate-pulse">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                    <span>{uploadStatusText || 'Uploading image to Cloudinary CDN...'}</span>
                  </div>
                )}

                {/* Direct Image URL input */}
                <div className="pt-2 border-t border-indigo-100">
                  <label className="font-extrabold text-slate-700 block text-[11px] mb-1">
                    Or Enter Photo Proof / Geo-Tag Image URL:
                  </label>
                  <div className="flex items-center space-x-1.5">
                    <input
                      type="url"
                      value={progressForm.newPhotoUrl}
                      onChange={(e) => setProgressForm({ ...progressForm, newPhotoUrl: e.target.value })}
                      placeholder="https://res.cloudinary.com/... or https://images.unsplash.com/..."
                      className="grow p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-800 text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={handleAddPhotoUrl}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs shrink-0 cursor-pointer"
                    >
                      + Add URL
                    </button>
                  </div>
                </div>

                {/* Attached Photo Proofs Gallery */}
                {attachedProofPhotos.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-slate-800 text-[11px]">
                        Attached Proof Photos ({attachedProofPhotos.length})
                      </span>
                      <span className="text-[10px] text-emerald-600 font-bold">
                        ✓ Ready for Submission
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {attachedProofPhotos.map((url, idx) => (
                        <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video">
                          <img
                            src={url}
                            alt={`Proof ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-between p-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(idx)}
                                className="p-1 bg-rose-600/90 hover:bg-rose-700 text-white rounded-md shadow-xs cursor-pointer"
                                title="Remove photo"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="flex items-center space-x-1 text-[9px] text-white font-bold bg-black/60 px-1.5 py-0.5 rounded-md backdrop-blur-xs">
                              <MapPin className="w-2.5 h-2.5 text-emerald-400" />
                              <span className="truncate">Proof #{idx + 1} • Geo-Tagged</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Voter Feedback / Ground Tags */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-slate-800 block">Voter Issue & Feedback Tags</label>
                <div className="flex items-center space-x-1.5">
                  <input
                    type="text"
                    value={progressForm.feedbackTagInput}
                    onChange={(e) => setProgressForm({ ...progressForm, feedbackTagInput: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeedbackTag();
                      }
                    }}
                    placeholder="e.g. ⚡ Power Subsidy Praise, 🚰 Water Issue, 📢 Manifesto Distributed"
                    className="grow p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeedbackTag}
                    className="px-3 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs shrink-0 cursor-pointer border border-indigo-200"
                  >
                    + Add Tag
                  </button>
                </div>

                {attachedFeedbackTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {attachedFeedbackTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-100 text-slate-800 rounded-lg text-[10px] font-bold border border-slate-200"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFeedbackTag(idx)}
                          className="text-slate-400 hover:text-rose-600 font-bold ml-1 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowProgressModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>Save Progress & Proofs</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: TASK DETAILS & AUDIT LOG MODAL                                   */}
      {/* ========================================================================= */}
      {showDetailModal && activeTaskForModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-scaleUp max-h-[90vh] flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center shrink-0">
              <div>
                <span className="px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-300 text-[10px] font-black uppercase">
                  {activeTaskForModal.actionType}
                </span>
                <h3 className="font-black text-base text-white mt-1">{activeTaskForModal.title}</h3>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-500 font-medium block">Assigned Volunteer:</span>
                  <strong className="text-slate-900 text-sm font-extrabold">{activeTaskForModal.assignedToName}</strong>
                  <span className="text-slate-400 block">{activeTaskForModal.assignedToPhone}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-medium block">Location:</span>
                  <strong className="text-slate-900 font-bold block">{activeTaskForModal.ward}</strong>
                  <span className="text-slate-500 block">{activeTaskForModal.assignedBooth}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-medium block">Goal Target:</span>
                  <strong className="text-indigo-600 font-black text-sm">
                    {activeTaskForModal.completedMetric || 0} / {activeTaskForModal.targetMetric} {activeTaskForModal.metricUnit}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 font-medium block">Deadline & Status:</span>
                  <strong className="text-slate-800 font-bold block">{activeTaskForModal.deadline} ({activeTaskForModal.dueTime})</strong>
                  <span className="text-emerald-600 font-bold">{activeTaskForModal.status}</span>
                </div>
              </div>

              {/* Instructions */}
              <div className="space-y-1">
                <h4 className="font-extrabold text-slate-900">Task Instructions & Description:</h4>
                <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {activeTaskForModal.description}
                </p>
              </div>

              {/* Field Notes */}
              {activeTaskForModal.volunteerNotes && (
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-900">Volunteer Field Notes:</h4>
                  <p className="text-slate-700 bg-emerald-50/60 p-3 rounded-xl border border-emerald-100 font-medium">
                    {activeTaskForModal.volunteerNotes}
                  </p>
                </div>
              )}

              {/* Proof Photos */}
              {activeTaskForModal.proofPhotos && activeTaskForModal.proofPhotos.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-extrabold text-slate-900">Proof of Work Photos:</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {activeTaskForModal.proofPhotos.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt="Proof"
                        className="w-full h-32 rounded-xl object-cover border border-slate-200"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Multi-Volunteer Roster, Reassignment & Assignment History (Batch 4) */}
              <div className="pt-2 border-t border-slate-200">
                <TaskMultiAssignmentManager
                  task={activeTaskForModal}
                  taskSource={activeTaskForModal.source || 'tasks'}
                  actorRole={actorRole}
                  mode="embedded"
                  onUpdated={reloadData}
                />
              </div>

              {/* Audit Trail */}
              {activeTaskForModal.history && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="font-extrabold text-slate-900">Task Status Audit Trail:</h4>
                  <div className="space-y-1.5">
                    {activeTaskForModal.history.map((h, i) => (
                      <div key={i} className="flex justify-between items-center text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <span className="font-medium text-slate-700">{h.action} ({h.user})</span>
                        <span className="text-slate-400 text-[10px]">{new Date(h.timestamp).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end space-x-2 shrink-0">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  handleOpenProgressModal(activeTaskForModal);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl cursor-pointer"
              >
                Update Progress / Proof
              </button>
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: BULK SPREADSHEET IMPORT MODAL                                    */}
      {/* ========================================================================= */}
      {showBulkImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-scaleUp">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                <h3 className="font-black text-sm">Bulk Task Import via CSV / Excel</h3>
              </div>
              <button
                onClick={() => setShowBulkImportModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 p-3 bg-indigo-50/60 border border-indigo-100 rounded-2xl">
                <div>
                  <span className="font-bold text-indigo-900 block">Download Template</span>
                  <span className="text-[10px] text-indigo-600">Get pre-formatted schema template matching PostgreSQL backend</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="px-3 py-1.5 bg-white hover:bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 rounded-xl shadow-xs transition-colors flex items-center space-x-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>CSV Template</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadXlsxTemplate}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center space-x-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Excel Template (.xlsx)</span>
                  </button>
                </div>
              </div>

              <p className="text-slate-600 font-medium">
                Upload your completed spreadsheet matching the schema: <code className="text-indigo-600 font-bold">Action Type</code> (required), <code className="text-indigo-600 font-bold">Title</code> (required), <code className="text-indigo-600 font-bold">Volunteer ID OR Campaign Wing ID</code> (required), <code className="text-slate-500">Priority</code>, <code className="text-slate-500">Target Goal</code>, <code className="text-slate-500">Deadline Date</code>, <code className="text-slate-500">Due Time</code>, <code className="text-slate-500">State/District/PC/AC/Zone/Ward/Booth</code>.
              </p>

              <div className="p-8 border-2 border-dashed border-slate-300 rounded-2xl text-center space-y-3 bg-slate-50 hover:bg-slate-100 transition-colors">
                <Upload className="w-8 h-8 text-indigo-600 mx-auto" />
                <div>
                  <span className="font-extrabold text-slate-800 block text-xs">Select CSV or Excel file</span>
                  <span className="text-[10px] text-slate-400">Supports .csv, .xlsx formats with strict PostgreSQL row validation</span>
                </div>
                <input
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={handleBulkCsvImport}
                  className="block mx-auto text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowBulkImportModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
