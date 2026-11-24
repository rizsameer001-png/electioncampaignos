import React, { useState } from 'react';
import {
  GitBranch,
  ChevronDown,
  ChevronRight,
  Users,
  CheckCircle2,
  MapPin,
  Send,
  UserCheck,
  Shield,
  Layers,
  Sparkles,
  TrendingUp
} from 'lucide-react';

export const CampaignManagerHierarchyView = ({
  hierarchyTree,
  activeAssignment,
  onSelectMember
}) => {
  const [collapsedNodes, setCollapsedNodes] = useState({});

  const toggleNode = (nodeId) => {
    setCollapsedNodes((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId]
    }));
  };

  const renderHierarchyNode = (node, depth = 0) => {
    if (!node) return null;
    const isCollapsed = collapsedNodes[node.id];
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;

    const getNodeRoleBadge = (role, designation) => {
      if (role === 'Campaign Manager') {
        return 'bg-purple-100 text-purple-800 border-purple-200';
      }
      if (designation?.toLowerCase().includes('coordinator') || role === 'Coordinator') {
        return 'bg-blue-100 text-blue-800 border-blue-200';
      }
      if (designation?.toLowerCase().includes('captain')) {
        return 'bg-amber-100 text-amber-800 border-amber-200';
      }
      return 'bg-slate-100 text-slate-700 border-slate-200';
    };

    return (
      <div key={node.id} className="relative space-y-2">
        {/* Hierarchy Node Card */}
        <div
          className={`relative p-3.5 sm:p-4 rounded-2xl border transition-all ${
            depth === 0
              ? 'bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 border-purple-200 shadow-sm'
              : depth === 1
              ? 'bg-white border-slate-200 hover:border-blue-300 shadow-2xs'
              : depth === 2
              ? 'bg-slate-50/70 border-slate-200 hover:border-amber-300 shadow-2xs'
              : 'bg-white/80 border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Left Info */}
            <div className="flex items-center space-x-3">
              {/* Expand / Collapse Button */}
              {hasChildren ? (
                <button
                  onClick={() => toggleNode(node.id)}
                  className="p-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors cursor-pointer shadow-2xs"
                  title={isCollapsed ? 'Expand branch' : 'Collapse branch'}
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-4 h-4 text-blue-600" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-blue-600" />
                  )}
                </button>
              ) : (
                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400">
                  •
                </div>
              )}

              <img
                src={node.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(node.name || node.id || 'Node')}`}
                alt={node.name}
                className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-2xs"
              />

              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-black text-slate-900 text-sm">{node.name}</span>
                  <span className={`px-2 py-0.2 rounded-md text-[10px] font-extrabold border ${getNodeRoleBadge(node.role, node.designation)}`}>
                    {node.designation}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center space-x-2 mt-0.5">
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>{node.scope || 'Assigned Territory'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right Metrics: Team Count & Progress Bar */}
            <div className="flex items-center space-x-4 text-xs">
              {/* Team Count Badge */}
              <div className="flex items-center space-x-1.5 bg-slate-100 px-2.5 py-1 rounded-xl text-slate-700 font-bold">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                <span>{node.teamCount} {node.teamCount === 1 ? 'Person' : 'Members'}</span>
              </div>

              {/* Progress Metric */}
              <div className="flex items-center space-x-2 min-w-[120px]">
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] font-black text-slate-700 mb-0.5">
                    <span>Progress</span>
                    <span className="text-emerald-600">{node.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-1.5 rounded-full ${
                        node.progress >= 85 ? 'bg-emerald-500' : 'bg-blue-500'
                      }`}
                      style={{ width: `${node.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Status Badge */}
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {node.status}
              </span>
            </div>
          </div>
        </div>

        {/* Child Nodes (Indented Tree Hierarchy) */}
        {hasChildren && !isCollapsed && (
          <div className="pl-6 sm:pl-8 border-l-2 border-dashed border-blue-200 space-y-2.5 pt-1">
            {node.children.map((child) => renderHierarchyNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-100 gap-2">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <GitBranch className="w-5 h-5 text-purple-600" />
            <span>Interactive Operational Hierarchy Tree</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Hierarchical reporting structure: Campaign Manager → Coordinators → Booth Captains → Ground Volunteers
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-bold text-slate-600">
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
            <span>Manager</span>
          </span>
          <span>•</span>
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span>Coordinator</span>
          </span>
          <span>•</span>
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Captain</span>
          </span>
          <span>•</span>
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
            <span>Volunteer</span>
          </span>
        </div>
      </div>

      {/* Render Root Hierarchy */}
      <div className="pt-2">
        {hierarchyTree ? (
          renderHierarchyNode(hierarchyTree, 0)
        ) : (
          <div className="p-8 text-center text-slate-400 text-xs">
            No hierarchy tree data available for this assignment scope.
          </div>
        )}
      </div>
    </div>
  );
};
