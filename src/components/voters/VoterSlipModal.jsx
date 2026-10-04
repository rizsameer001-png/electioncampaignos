import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Download,
  Copy,
  Check,
  AlertTriangle,
  FileText,
  ShieldCheck,
  MapPin,
  Building,
  Globe,
  ChevronRight,
  UserCheck,
  Landmark,
  QrCode
} from 'lucide-react';

export default function VoterSlipModal({ voterId, epicNo, onClose }) {
  const [loading, setLoading] = useState(true);
  const [slipData, setSlipData] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function fetchVoterSlip() {
      setLoading(true);
      setErrorInfo(null);
      try {
        const queryParams = new URLSearchParams();
        if (voterId) queryParams.append('voterId', voterId);
        if (epicNo) queryParams.append('epic', epicNo);

        const res = await fetch(`/api/electoral/voter-slip?${queryParams.toString()}`);
        const json = await res.json();

        if (res.ok && json.success && json.data) {
          setSlipData(json.data);
        } else {
          setErrorInfo({
            missingField: json.missingField || 'Authoritative Relationship',
            message: json.message || 'The authoritative voter record could not be resolved completely from PostgreSQL database.'
          });
        }
      } catch (err) {
        console.error('Failed to fetch voter slip:', err);
        setErrorInfo({
          missingField: 'Server Connectivity / Database',
          message: 'Failed to connect to Universal Electoral Data Hub service.'
        });
      } finally {
        setLoading(false);
      }
    }

    if (voterId || epicNo) {
      fetchVoterSlip();
    }
  }, [voterId, epicNo]);

  const handleDownloadHtml = () => {
    if (!slipData) return;
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Official Voter Information Slip - ${slipData.electorName} (${slipData.epicNo})</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }
    .slip-container { max-width: 680px; margin: 0 auto; background: #ffffff; border: 2px solid #047857; border-radius: 16px; padding: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
    .header h1 { margin: 0; font-size: 18px; color: #047857; text-transform: uppercase; letter-spacing: 0.5px; }
    .header h2 { margin: 4px 0 0 0; font-size: 13px; color: #475569; font-weight: 600; }
    .serial-badge { display: inline-block; background: #d1fae5; color: #065f46; font-weight: 800; font-size: 11px; padding: 3px 12px; border-radius: 9999px; margin-top: 8px; border: 1px solid #a7f3d0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .card { background: #f8fafc; padding: 10px 14px; border-radius: 10px; border: 1px solid #e2e8f0; }
    .card-label { font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 2px; }
    .card-val { font-size: 13px; color: #0f172a; font-weight: 800; }
    .booth-card { background: #ecfdf5; border: 1.5px solid #6ee7b7; padding: 12px 14px; border-radius: 12px; margin-bottom: 14px; }
    .booth-title { font-size: 11px; color: #065f46; font-weight: 800; text-transform: uppercase; }
    .booth-name { font-size: 14px; color: #047857; font-weight: 800; margin: 2px 0; }
    .booth-addr { font-size: 11px; color: #334155; }
    .hierarchy-box { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 14px; font-size: 11px; margin-bottom: 14px; }
    .hierarchy-title { font-size: 10px; color: #475569; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; display: block; }
    .hierarchy-path { font-weight: 700; color: #0f172a; }
    .footer { text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; }
    @media print { body { background: none; padding: 0; } .slip-container { box-shadow: none; border-color: #000; } }
  </style>
</head>
<body>
  <div class="slip-container">
    <div class="header">
      <h1>Election Commission of India</h1>
      <h2>Official Elector Information Slip</h2>
      <div class="serial-badge">Electoral Roll Serial No. #${slipData.serialNo}</div>
    </div>

    <div class="grid">
      <div class="card">
        <span class="card-label">Elector Name</span>
        <div class="card-val">${slipData.electorName}</div>
        ${slipData.relativeName ? `<div style="font-size: 10px; color: #64748b;">S/O, W/O: ${slipData.relativeName}</div>` : ''}
      </div>
      <div class="card">
        <span class="card-label">EPIC / Voter ID</span>
        <div class="card-val" style="color: #047857; font-family: monospace;">${slipData.epicNo}</div>
      </div>
      <div class="card">
        <span class="card-label">Gender / Age</span>
        <div class="card-val">${slipData.gender} • Age ${slipData.age}</div>
      </div>
      <div class="card">
        <span class="card-label">Serial Number</span>
        <div class="card-val">#${slipData.serialNo}</div>
      </div>
      <div class="card">
        <span class="card-label">Assembly Constituency</span>
        <div class="card-val">${slipData.assemblyConstituency} (AC-${slipData.acNumber})</div>
      </div>
      <div class="card">
        <span class="card-label">Parliamentary Constituency</span>
        <div class="card-val">${slipData.parliamentaryConstituency} (PC-${slipData.pcNumber})</div>
      </div>
      <div class="card">
        <span class="card-label">Ward / Division</span>
        <div class="card-val">${slipData.ward} (#${slipData.wardNumber})</div>
      </div>
      <div class="card">
        <span class="card-label">District & State</span>
        <div class="card-val">${slipData.district}, ${slipData.state}</div>
      </div>
    </div>

    <div class="booth-card">
      <div class="booth-title">Assigned Polling Booth • Station #${slipData.boothNumber}</div>
      <div class="booth-name">${slipData.assignedBooth}</div>
      <div class="booth-addr">Location: ${slipData.boothLocationAddress}</div>
    </div>

    <div class="hierarchy-box">
      <span class="hierarchy-title">Authoritative Resolved Hierarchy (Voter → India)</span>
      <div class="hierarchy-path">${slipData.resolvedPath}</div>
    </div>

    <div class="footer">
      Generated from Universal Electoral Data Hub • Read-Only Public Citizen Service
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VoterSlip_${slipData.epicNo.replace(/[^a-zA-Z0-9-]/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (!slipData) return;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      handleDownloadHtml();
      return;
    }

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <title>Official Voter Information Slip - ${slipData.electorName} (${slipData.epicNo})</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; color: #0f172a; }
    .slip-container { max-width: 680px; margin: 0 auto; background: #ffffff; border: 2px solid #047857; border-radius: 16px; padding: 24px; }
    .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
    .header h1 { margin: 0; font-size: 18px; color: #047857; text-transform: uppercase; }
    .header h2 { margin: 4px 0 0 0; font-size: 13px; color: #475569; }
    .serial-badge { display: inline-block; background: #d1fae5; color: #065f46; font-weight: 800; font-size: 11px; padding: 3px 12px; border-radius: 9999px; margin-top: 8px; border: 1px solid #a7f3d0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .card { background: #f8fafc; padding: 10px 14px; border-radius: 10px; border: 1px solid #e2e8f0; }
    .card-label { font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 2px; }
    .card-val { font-size: 13px; color: #0f172a; font-weight: 800; }
    .booth-card { background: #ecfdf5; border: 1.5px solid #6ee7b7; padding: 12px 14px; border-radius: 12px; margin-bottom: 14px; }
    .booth-title { font-size: 11px; color: #065f46; font-weight: 800; text-transform: uppercase; }
    .booth-name { font-size: 14px; color: #047857; font-weight: 800; margin: 2px 0; }
    .booth-addr { font-size: 11px; color: #334155; }
    .hierarchy-box { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 14px; font-size: 11px; margin-bottom: 14px; }
    .hierarchy-title { font-size: 10px; color: #475569; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; display: block; }
    .hierarchy-path { font-weight: 700; color: #0f172a; }
    .footer { text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; }
    @media print { body { padding: 0; } .slip-container { border-color: #000; } }
  </style>
</head>
<body>
  <div class="slip-container">
    <div class="header">
      <h1>Election Commission of India</h1>
      <h2>Official Elector Information Slip</h2>
      <div class="serial-badge">Electoral Roll Serial No. #${slipData.serialNo}</div>
    </div>
    <div class="grid">
      <div class="card"><span class="card-label">Elector Name</span><div class="card-val">${slipData.electorName}</div></div>
      <div class="card"><span class="card-label">EPIC / Voter ID</span><div class="card-val" style="color: #047857; font-family: monospace;">${slipData.epicNo}</div></div>
      <div class="card"><span class="card-label">Gender / Age</span><div class="card-val">${slipData.gender} • Age ${slipData.age}</div></div>
      <div class="card"><span class="card-label">Serial Number</span><div class="card-val">#${slipData.serialNo}</div></div>
      <div class="card"><span class="card-label">Assembly Constituency</span><div class="card-val">${slipData.assemblyConstituency} (AC-${slipData.acNumber})</div></div>
      <div class="card"><span class="card-label">Parliamentary Constituency</span><div class="card-val">${slipData.parliamentaryConstituency} (PC-${slipData.pcNumber})</div></div>
      <div class="card"><span class="card-label">Ward / Division</span><div class="card-val">${slipData.ward} (#${slipData.wardNumber})</div></div>
      <div class="card"><span class="card-label">District & State</span><div class="card-val">${slipData.district}, ${slipData.state}</div></div>
    </div>
    <div class="booth-card">
      <div class="booth-title">Assigned Polling Booth • Station #${slipData.boothNumber}</div>
      <div class="booth-name">${slipData.assignedBooth}</div>
      <div class="booth-addr">Location: ${slipData.boothLocationAddress}</div>
    </div>
    <div class="hierarchy-box">
      <span class="hierarchy-title">Authoritative Resolved Hierarchy (Voter → India)</span>
      <div class="hierarchy-path">${slipData.resolvedPath}</div>
    </div>
    <div class="footer">Generated from Universal Electoral Data Hub • Read-Only Public Citizen Service</div>
  </div>
</body>
</html>`;

    doc.open();
    doc.write(htmlContent);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.warn('Print iframe fallback:', err);
      } finally {
        setTimeout(() => document.body.removeChild(iframe), 1000);
      }
    }, 250);
  };

  const handleDownloadJson = () => {
    if (!slipData) return;
    const blob = new Blob([JSON.stringify(slipData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VoterSlip_${slipData.epicNo.replace(/[^a-zA-Z0-9-]/g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyText = () => {
    if (!slipData) return;
    const text = `
ELECTION COMMISSION OF INDIA - VOTER INFORMATION SLIP
=====================================================
Elector Name: ${slipData.electorName}
EPIC / Voter ID: ${slipData.epicNo}
Gender / Age: ${slipData.gender} • ${slipData.age}
Serial No: #${slipData.serialNo}
Assembly Constituency: ${slipData.assemblyConstituency} (AC-${slipData.acNumber})
Parliamentary Constituency: ${slipData.parliamentaryConstituency} (PC-${slipData.pcNumber})
Ward: ${slipData.ward} (#${slipData.wardNumber})
District: ${slipData.district}
State: ${slipData.state}
Country: ${slipData.country}
Assigned Booth: ${slipData.assignedBooth} (Station #${slipData.boothNumber})
Booth Address: ${slipData.boothLocationAddress}
Canonical Hierarchy: ${slipData.resolvedPath}
=====================================================
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white max-w-2xl w-full rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-8 space-y-0">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 px-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-2xl flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-white flex items-center space-x-2">
                <span>Official ECI Voter Information Slip</span>
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] uppercase font-bold rounded-full border border-emerald-500/30">
                  Authoritative
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Resolved directly from PostgreSQL Universal Electoral Data Hub
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {loading ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                Performing Server-Side Voter Slip Resolution & Hierarchy Validation...
              </p>
              <span className="text-[10px] text-slate-400 font-mono block">
                PostgreSQL Universal Electoral Data Hub
              </span>
            </div>
          ) : errorInfo ? (
            <div className="p-6 bg-red-50 border border-red-200 rounded-2xl space-y-3 text-center">
              <div className="w-12 h-12 bg-red-100 text-red-700 rounded-2xl flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-red-950">
                  Cannot Generate Official Voter Slip
                </h3>
                <p className="text-xs text-red-800 mt-1 max-w-md mx-auto">
                  {errorInfo.message}
                </p>
              </div>
              <div className="p-3 bg-white/90 rounded-xl border border-red-200 text-left text-xs font-mono text-red-900 max-w-md mx-auto">
                <strong className="block text-[10px] uppercase text-red-700 font-sans">
                  Missing Hierarchy Relationship:
                </strong>
                <span>{errorInfo.missingField}</span>
              </div>
            </div>
          ) : slipData ? (
            <div className="space-y-5">
              
              {/* Official Slip Printable Card View */}
              <div className="bg-gradient-to-b from-emerald-50/50 to-slate-50 border-2 border-emerald-700/80 rounded-2xl p-6 space-y-4 shadow-sm relative">
                
                {/* ECI Header Badge */}
                <div className="text-center border-b border-emerald-200 pb-3 space-y-1">
                  <div className="flex items-center justify-center space-x-2 text-emerald-900 font-black text-sm uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Election Commission of India</span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-tight">
                    Official Voter Information Slip
                  </h3>
                  <span className="inline-block px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-mono text-[10px] font-black rounded-full border border-emerald-300">
                    Serial No. #{slipData.serialNo}
                  </span>
                </div>

                {/* Voter Primary Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  
                  {/* Name */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Elector Name
                    </span>
                    <strong className="text-slate-900 font-extrabold text-sm block">
                      {slipData.electorName}
                    </strong>
                    {slipData.relativeName && (
                      <span className="text-[11px] text-slate-500 block">
                        S/O, W/O: {slipData.relativeName}
                      </span>
                    )}
                  </div>

                  {/* EPIC No */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      EPIC / Voter ID Card No.
                    </span>
                    <strong className="text-emerald-700 font-mono font-black text-sm block">
                      {slipData.epicNo}
                    </strong>
                  </div>

                  {/* Gender / Age */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Gender & Age
                    </span>
                    <span className="text-slate-900 font-bold block">
                      {slipData.gender} • Age {slipData.age}
                    </span>
                  </div>

                  {/* Serial Number */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Electoral Roll Serial Number
                    </span>
                    <span className="text-slate-900 font-extrabold font-mono text-sm block">
                      #{slipData.serialNo}
                    </span>
                  </div>

                  {/* Assembly Constituency */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Assembly Constituency (AC)
                    </span>
                    <span className="text-slate-900 font-bold block">
                      {slipData.assemblyConstituency} (AC-{slipData.acNumber})
                    </span>
                  </div>

                  {/* Parliamentary Constituency */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Parliamentary Constituency (PC)
                    </span>
                    <span className="text-slate-900 font-bold block">
                      {slipData.parliamentaryConstituency} (PC-{slipData.pcNumber})
                    </span>
                  </div>

                  {/* Ward */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Ward / Municipal Level
                    </span>
                    <span className="text-slate-900 font-bold block">
                      {slipData.ward} (#Ward {slipData.wardNumber})
                    </span>
                  </div>

                  {/* District & State */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      District & State
                    </span>
                    <span className="text-slate-900 font-bold block">
                      {slipData.district}, {slipData.state}
                    </span>
                  </div>
                </div>

                {/* Assigned Polling Booth Card */}
                <div className="p-4 bg-emerald-100/70 border border-emerald-300 rounded-xl space-y-1 text-xs">
                  <div className="flex items-center space-x-1.5 font-black text-emerald-950 text-xs">
                    <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Assigned Polling Booth: Station #{slipData.boothNumber}</span>
                  </div>
                  <strong className="text-slate-900 font-extrabold text-sm block">
                    {slipData.assignedBooth}
                  </strong>
                  <div className="text-slate-700 text-xs mt-1">
                    <span className="font-semibold text-slate-500">Location/Address: </span>
                    <span>{slipData.boothLocationAddress}</span>
                  </div>
                </div>

                {/* Resolved Hierarchy Breadcrumb Chain */}
                <div className="p-3 bg-white rounded-xl border border-emerald-200/80 space-y-1.5 text-xs">
                  <span className="text-[10px] font-extrabold text-emerald-900 uppercase tracking-wider block">
                    Authoritative Resolved Hierarchy Chain (Voter → India):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-800">
                    {slipData.resolvedHierarchyChain.map((node, nIdx) => (
                      <React.Fragment key={nIdx}>
                        <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-900 font-bold border border-slate-200">
                          {node.label}
                        </span>
                        {nIdx < slipData.resolvedHierarchyChain.length - 1 && (
                          <ChevronRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          ) : null}
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-50 p-4 px-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>ECI Authoritative Discovery Hierarchy</span>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {slipData && (
              <>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download JSON</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="px-3.5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Slip</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-md transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Get Voter Slip (Print / PDF)</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
