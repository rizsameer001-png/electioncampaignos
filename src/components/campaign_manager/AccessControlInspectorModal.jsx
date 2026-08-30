import React, { useState } from 'react';
import {
  Lock,
  ShieldCheck,
  ShieldAlert,
  X,
  CheckCircle2,
  AlertTriangle,
  Layers,
  MapPin,
  Users,
  Search,
  Eye,
  KeyRound,
  FileCode,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { evaluateAccessControl } from '../../services/campaignManagerService.js';

export const AccessControlInspectorModal = ({
  isOpen,
  onClose,
  currentManager,
  activeAssignment
}) => {
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);

  if (!isOpen) return null;

  // Preset Audit Scenarios demonstrating the security formula
  const auditScenarios = [
    {
      title: 'Cross-Candidate Boundary Check',
      description: 'Manager attempts to query records belonging to rival / other candidate in the same city.',
      targetResource: {
        resourceType: 'Voter List & Sentiment Polls',
        candidateId: 'cand-rival-999',
        candidateName: 'Rival Independent Coalition',
        constituencyId: activeAssignment?.constituencyId,
        constituencyName: activeAssignment?.constituencyName,
        ward: 'Ward 12',
        requiredPermission: 'view_team'
      }
    },
    {
      title: 'Out-of-Scope Ward Boundary Check',
      description: 'Manager authorized for Ward 12 attempts to access records for Ward 99 (Unassigned territory).',
      targetResource: {
        resourceType: 'Ward Voter Turnout Projection',
        candidateId: activeAssignment?.candidateId,
        candidateName: activeAssignment?.candidateName,
        constituencyId: activeAssignment?.constituencyId,
        constituencyName: activeAssignment?.constituencyName,
        ward: 'Ward 99 (Okhla Industrial Sector)',
        requiredPermission: 'view_team'
      }
    },
    {
      title: 'Restricted Financial Permission Check',
      description: 'Manager attempts to reallocate campaign expenditure funds without Super Admin delegation.',
      targetResource: {
        resourceType: 'Master Campaign Budget & Bank Ledger',
        candidateId: activeAssignment?.candidateId,
        candidateName: activeAssignment?.candidateName,
        constituencyId: activeAssignment?.constituencyId,
        constituencyName: activeAssignment?.constituencyName,
        ward: activeAssignment?.operationalScopeLabel,
        requiredPermission: 'manage_campaign_budget'
      }
    },
    {
      title: 'Valid In-Scope Field Team Access',
      description: 'Manager accesses voter rosters and task statuses for assigned booths within authorized scope.',
      targetResource: {
        resourceType: 'Polling Booth #101 Voter Canvassing Logs',
        candidateId: activeAssignment?.candidateId,
        candidateName: activeAssignment?.candidateName,
        constituencyId: activeAssignment?.constituencyId,
        constituencyName: activeAssignment?.constituencyName,
        ward: activeAssignment?.operationalScopeLabel,
        requiredPermission: 'view_team'
      }
    }
  ];

  const currentScenario = auditScenarios[selectedScenarioIndex];
  const auditResult = evaluateAccessControl({
    currentManagerId: currentManager?.id,
    currentAssignmentId: activeAssignment?.id,
    targetResource: currentScenario.targetResource
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-600/30 rounded-xl border border-purple-400/30">
              <Lock className="w-5 h-5 text-purple-300" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                Access Control & Anti-Data-Leakage Inspector
              </h2>
              <p className="text-xs text-purple-200 mt-0.5">
                Mathematical Verification of Zero Cross-Candidate and Cross-Constituency Data Leakage
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Security Formula Card */}
          <div className="p-4 bg-slate-900 text-slate-100 rounded-2xl space-y-2 border border-slate-800">
            <div className="text-[11px] font-black uppercase text-purple-400 tracking-wider flex items-center space-x-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Multi-Factor Dynamic Visibility Calculation Engine</span>
            </div>
            <div className="font-mono text-[11px] bg-slate-950 p-3 rounded-xl border border-slate-800 text-purple-300 leading-relaxed overflow-x-auto">
              Visibility = Role + Designation + Reporting Line + Campaign Assignment +
              Election Type + Candidate Assignment + Constituency Scope +
              Operational Scope + Permissions
            </div>
            <div className="text-[11px] text-slate-400">
              This zero-trust engine evaluates every database query and telemetry request against the 9-point security vector before returning any field data.
            </div>
          </div>

          {/* Scenario Selector */}
          <div className="space-y-2">
            <label className="font-black text-slate-900 uppercase tracking-wider block">
              Select Real-World Security Simulation Test:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {auditScenarios.map((sc, i) => (
                <button
                  key={sc.title}
                  onClick={() => setSelectedScenarioIndex(i)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedScenarioIndex === i
                      ? 'bg-purple-50 border-purple-300 shadow-2xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>{sc.title}</span>
                    {i === 3 ? (
                      <span className="text-[9px] font-black px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                        ALLOW
                      </span>
                    ) : (
                      <span className="text-[9px] font-black px-1.5 py-0.2 bg-rose-100 text-rose-800 rounded">
                        BLOCK
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                    {sc.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Live Evaluation Result Card */}
          <div
            className={`p-5 rounded-2xl border transition-all space-y-3 ${
              auditResult.allowed
                ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900'
                : 'bg-rose-50/80 border-rose-300 text-rose-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {auditResult.allowed ? (
                  <ShieldCheck className="w-6 h-6 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-6 h-6 text-rose-600" />
                )}
                <div>
                  <h4 className="text-sm font-black uppercase tracking-wider">
                    {auditResult.allowed ? 'Access Authorization: GRANTED' : 'Security Boundary: VIOLATION INTERCEPTED'}
                  </h4>
                  <span className="text-[10px] font-mono font-bold bg-white/70 px-2 py-0.2 rounded border">
                    Code: {auditResult.securityCode}
                  </span>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                  auditResult.allowed ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}
              >
                {auditResult.allowed ? 'Safe Query' : 'Prevented Leakage'}
              </span>
            </div>

            <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 text-xs font-medium space-y-1">
              <strong className="text-slate-900 block font-bold">Enforcement Reason:</strong>
              <div className="text-slate-700 leading-relaxed">{auditResult.reason}</div>
            </div>

            {/* Target Resource Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
              <div className="p-2 bg-white/80 rounded-lg border">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Target Resource</span>
                <span className="font-bold text-slate-800 truncate block">{currentScenario.targetResource.resourceType}</span>
              </div>
              <div className="p-2 bg-white/80 rounded-lg border">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Target Candidate</span>
                <span className="font-bold text-slate-800 truncate block">{currentScenario.targetResource.candidateName || 'None'}</span>
              </div>
              <div className="p-2 bg-white/80 rounded-lg border">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Target Territory</span>
                <span className="font-bold text-slate-800 truncate block">{currentScenario.targetResource.ward}</span>
              </div>
              <div className="p-2 bg-white/80 rounded-lg border">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Required Perm</span>
                <span className="font-bold text-purple-700 truncate block">{currentScenario.targetResource.requiredPermission}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
          >
            Close Security Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
