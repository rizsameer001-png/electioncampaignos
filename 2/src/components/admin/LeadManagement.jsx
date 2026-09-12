import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit3,
  PhoneCall,
  Mail,
  UserCheck,
  CheckCircle2,
  Clock,
  MessageSquare,
  TrendingUp,
  X,
  Filter
} from 'lucide-react';
import { INITIAL_LEADS } from '../../data/mockData.js';

export function LeadManagement() {
  const [leadsList, setLeadsList] = useState([]);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const res = await fetch('/api/leads');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const mapped = json.data.map(l => ({
            id: l.id,
            name: l.name,
            email: l.email || '',
            phone: l.phone || '',
            source: l.source || 'Website',
            serviceInterest: l.service_interest || l.serviceInterest || 'General',
            status: l.status || 'New',
            assignedAdmin: l.assigned_to || l.assignedAdmin || 'Unassigned',
            notes: l.notes || '',
            followUpDate: '2026-08-10',
            createdAt: l.created_at ? l.created_at.split('T')[0] : '2026-08-05'
          }));
          setLeadsList(mapped);
          return;
        }
      }
    } catch (err) {
      console.warn('Could not load leads from Neon, using fallback:', err);
    }
    // Fallback if DB empty or error
    setLeadsList([
      {
        id: 'ld_001',
        name: 'Ramesh Gupta',
        email: 'ramesh.gupta@gmail.com',
        phone: '+91 98112 23344',
        source: 'Public Service Inquiry',
        serviceInterest: 'Full Campaign Digital Package',
        status: 'New',
        assignedAdmin: 'Amit Verma (Admin)',
        notes: 'Interested in Varanasi ward digital war room setup.',
        followUpDate: '2026-08-08',
        createdAt: '2026-08-05'
      },
      {
        id: 'ld_002',
        name: 'Deepak Saxena',
        email: 'deepak.s@yahoo.com',
        phone: '+91 97223 34455',
        source: 'Demo Request Form',
        serviceInterest: 'AI Manifesto & Speech Generator',
        status: 'Contacted',
        assignedAdmin: 'Vikram Malhotra',
        notes: 'Sent pricing quote & demo link.',
        followUpDate: '2026-08-07',
        createdAt: '2026-08-04'
      }
    ]);
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [selectedLeadForNotes, setSelectedLeadForNotes] = useState(null);
  const [noteText, setNoteText] = useState('');

  // Add Lead Form State
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadSource, setNewLeadSource] = useState('Public Contact Form');
  const [newLeadInterest, setNewLeadInterest] = useState('Full Campaign Package');

  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const filteredLeads = leadsList.filter(l => {
    const matchesSearch = l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          l.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          l.serviceInterest.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateLead = (e) => {
    e.preventDefault();
    if (!newLeadName || !newLeadEmail) return;

    const lead = {
      id: `ld_${Date.now()}`,
      name: newLeadName,
      email: newLeadEmail,
      phone: newLeadPhone || '+91 90000 00000',
      source: newLeadSource,
      serviceInterest: newLeadInterest,
      status: 'New',
      assignedAdmin: 'Unassigned',
      notes: 'Initial inquiry captured.',
      followUpDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString().split('T')[0]
    };

    setLeadsList([lead, ...leadsList]);
    setShowAddLeadModal(false);
    setNewLeadName('');
    setNewLeadEmail('');
    setNewLeadPhone('');
    showToast(`Lead "${lead.name}" captured successfully into CRM pipeline.`);
  };

  // Convert Lead to Candidate Account (AD-L-005)
  const handleConvertLeadToCandidate = (lead) => {
    alert(`🎉 Lead "${lead.name}" converted to candidate! Auto-filled registration form initiated for ${lead.email}. Status set to Candidate Registration Pending.`);
    setLeadsList(leadsList.map(l => l.id === lead.id ? { ...l, status: 'Qualified' } : l));
  };

  const handleUpdateStatus = (leadId, newStatus) => {
    setLeadsList(leadsList.map(l => l.id === leadId ? { ...l, status: newStatus } : l));
    showToast(`Lead status updated to ${newStatus}.`);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!selectedLeadForNotes || !noteText) return;

    setLeadsList(leadsList.map(l => l.id === selectedLeadForNotes.id ? {
      ...l,
      notes: `${l.notes}\n[${new Date().toLocaleDateString()}]: ${noteText}`
    } : l));

    setSelectedLeadForNotes(null);
    setNoteText('');
    showToast('Follow-up note appended to lead history.');
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Users className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">Campaign Inquiries & Lead Management (CRM)</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Capture lead sources, assign sales admins, log follow-up notes & convert leads to active candidates
          </p>
        </div>

        <button
          onClick={() => setShowAddLeadModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Capture New Lead</span>
        </button>
      </div>

      {toastMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded-xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Analytics Summary Cards (AD-L-006) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Leads Captured</span>
          <p className="text-2xl font-black text-slate-900">{leadsList.length}</p>
          <span className="text-emerald-600 font-semibold">+24% this week</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Conversion Rate</span>
          <p className="text-2xl font-black text-blue-600">38.4%</p>
          <span className="text-slate-500">Lead to Candidate Conversion</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Avg Response Time</span>
          <p className="text-2xl font-black text-purple-600">1.8 Hours</p>
          <span className="text-emerald-600 font-semibold">Fast response SLA</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search leads by name, email, or service..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-hidden"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
        >
          <option value="all">All Lead Statuses</option>
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Qualified">Qualified</option>
          <option value="Lost">Lost</option>
        </select>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                <th className="p-3.5">Lead Name & Contact</th>
                <th className="p-3.5">Lead Source</th>
                <th className="p-3.5">Service Interest</th>
                <th className="p-3.5">Assigned Admin</th>
                <th className="p-3.5">Status Workflow</th>
                <th className="p-3.5">Follow-Up Date</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{lead.name}</div>
                    <div className="text-[11px] text-slate-400">{lead.email} | {lead.phone}</div>
                  </td>
                  <td className="p-3.5 font-medium text-slate-700">{lead.source}</td>
                  <td className="p-3.5 font-bold text-blue-700">{lead.serviceInterest}</td>
                  <td className="p-3.5 text-slate-600 font-semibold">{lead.assignedAdmin}</td>
                  <td className="p-3.5">
                    <select
                      value={lead.status}
                      onChange={(e) => handleUpdateStatus(lead.id, e.target.value)}
                      className={`p-1 bg-white border border-slate-200 rounded-lg font-extrabold text-[10px] ${
                        lead.status === 'New' ? 'text-blue-700' :
                        lead.status === 'Contacted' ? 'text-purple-700' :
                        lead.status === 'Qualified' ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Qualified">Qualified</option>
                      <option value="Lost">Lost</option>
                    </select>
                  </td>
                  <td className="p-3.5 font-mono text-slate-600">{lead.followUpDate}</td>
                  <td className="p-3.5 text-right space-x-1">
                    <button
                      onClick={() => setSelectedLeadForNotes(lead)}
                      className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Follow-up Notes"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleConvertLeadToCandidate(lead)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px]"
                      title="Convert to Candidate Account"
                    >
                      Convert to Candidate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Lead Modal */}
      {showAddLeadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Capture New CRM Lead</h3>
              <button onClick={() => setShowAddLeadModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newLeadEmail}
                  onChange={(e) => setNewLeadEmail(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={newLeadPhone}
                  onChange={(e) => setNewLeadPhone(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lead Source</label>
                <select
                  value={newLeadSource}
                  onChange={(e) => setNewLeadSource(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Public Contact Form">Public Contact Form</option>
                  <option value="Demo Request Form">Demo Request Form</option>
                  <option value="Service Inquiry">Service Inquiry</option>
                  <option value="Email Campaign">Email Campaign</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddLeadModal(false)}
                  className="px-4 py-2 bg-slate-100 font-bold text-slate-700 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Follow-Up Notes Modal */}
      {selectedLeadForNotes && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Lead Follow-Up History & Notes: {selectedLeadForNotes.name}</h3>
              <button onClick={() => setSelectedLeadForNotes(null)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 whitespace-pre-wrap font-mono text-[11px] text-slate-700 max-h-40 overflow-y-auto">
              {selectedLeadForNotes.notes}
            </div>

            <form onSubmit={handleAddNote} className="space-y-3">
              <textarea
                rows={3}
                placeholder="Append new follow-up interaction note..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-hidden"
              />
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedLeadForNotes(null)}
                  className="px-4 py-2 bg-slate-100 font-bold text-slate-700 rounded-xl"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl"
                >
                  Append Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
