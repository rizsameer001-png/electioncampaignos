import React, { useState, useEffect, useRef } from 'react';
import {
  Megaphone,
  MessageSquare,
  Send,
  Users,
  CheckCircle2,
  Phone,
  Radio,
  Plus,
  Shield,
  Smartphone,
  ExternalLink,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  Play,
  Pause,
  HelpCircle,
  Settings,
  Save
} from 'lucide-react';
import {
  fetchCommunicationConfigApi,
  saveCommunicationConfigApi
} from '../../services/candidateDashboardService.js';

function getAuthHeaders(includeJson = false) {
  const token =
    localStorage.getItem('campaign_os_token') ||
    localStorage.getItem('auth_token') ||
    localStorage.getItem('token') ||
    '';
  const headers = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

function parseValidPositiveInt(val) {
  if (val === undefined || val === null || val === '') return null;
  const str = String(val).trim();
  if (!/^[1-9]\d*$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export const CampaignAdminCommunicationView = ({ campaign, onConfigUpdated }) => {
  const [channel, setChannel] = useState('SMS'); // 'SMS' or 'WhatsApp'
  const [operatingMode, setOperatingMode] = useState('Pay-as-you-go'); // 'Free Testing', 'Pay-as-you-go', 'Manual Share'
  const [targetAudience, setTargetAudience] = useState('all_volunteers');
  const [messageText, setMessageText] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [apiKey, setApiKey] = useState('');

  // Persisted Communication Gateway Configuration (Step 10)
  const [commConfig, setCommConfig] = useState({
    smsProvider: 'Fast2SMS',
    senderId: '',
    dltEntityId: '',
    whatsappMode: 'Manual Share',
    whatsappBusinessNumber: '',
    defaultOperatingMode: 'Pay-as-you-go',
    dailySmsLimit: 5000,
    authKey: '',
    hasAuthKey: false,
    isConfigured: false
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // Audience preview state
  const [previewLoading, setPreviewLoading] = useState(false);
  const [audienceData, setAudienceData] = useState({ eligibleCount: 0, excludedCount: 0, eligible: [], excluded: [] });

  // Dispatch history state
  const [dispatches, setDispatches] = useState([]);
  const [isLoadingDispatches, setIsLoadingDispatches] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // WhatsApp sequential sharing queue state
  const [activeQueue, setActiveQueue] = useState(null); // { dispatchId, messageContent, recipients, currentIndex, paused }
  const [queueModalOpen, setQueueModalOpen] = useState(false);

  const idempotencyKeyRef = useRef(`idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Resolve authoritative candidate string ID and integer campaigns.id (dbId)
  const candidateId =
    campaign?.candidate?.id ||
    campaign?.candidateId ||
    campaign?.candidate_id ||
    '';
  const campaignId = parseValidPositiveInt(campaign?.dbId) ?? parseValidPositiveInt(campaign?.id);

  // Rotate idempotency key when message or target changes
  useEffect(() => {
    idempotencyKeyRef.current = `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }, [messageText, channel, operatingMode, targetAudience, candidateId, campaignId]);

  // Load audience preview when target audience changes
  const fetchAudience = async () => {
    if (!candidateId) return;
    setPreviewLoading(true);
    try {
      const res = await fetch(
        `/api/communication/audience-preview?candidateId=${encodeURIComponent(candidateId)}&category=${encodeURIComponent(targetAudience)}`,
        { headers: getAuthHeaders() }
      );
      const json = await res.json();
      if (json.success) {
        setAudienceData(json);
      } else {
        setAudienceData({ eligibleCount: 0, excludedCount: 0, eligible: [], excluded: [] });
      }
    } catch (err) {
      console.error('Audience fetch error:', err);
    } finally {
      setPreviewLoading(false);
    }
  };

  // Load dispatches
  const loadDispatches = async () => {
    if (!candidateId) return;
    setIsLoadingDispatches(true);
    try {
      const qs = new URLSearchParams({ candidateId });
      if (campaignId) qs.set('campaignId', String(campaignId));
      const res = await fetch(`/api/communication/dispatches?${qs.toString()}`, {
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (json.success) {
        setDispatches(json.data || []);
      }
    } catch (err) {
      console.error('Dispatch fetch error:', err);
    } finally {
      setIsLoadingDispatches(false);
    }
  };

  const loadConfig = async () => {
    if (!candidateId) return;
    try {
      const cfg = await fetchCommunicationConfigApi(candidateId, campaignId);
      if (cfg) {
        setCommConfig({
          smsProvider: cfg.smsProvider || cfg.providerName || 'Fast2SMS',
          senderId: cfg.senderId || '',
          dltEntityId: cfg.dltEntityId || '',
          whatsappMode: cfg.whatsappMode || 'Manual Share',
          whatsappBusinessNumber: cfg.whatsappBusinessNumber || '',
          defaultOperatingMode: cfg.defaultOperatingMode || 'Pay-as-you-go',
          dailySmsLimit: Number(cfg.dailySmsLimit) || 5000,
          authKey: '',
          hasAuthKey: Boolean(cfg.hasAuthKey),
          isConfigured: Boolean(cfg.isConfigured ?? cfg.isActive)
        });
        if (cfg.defaultOperatingMode && channel === 'SMS') {
          setOperatingMode(cfg.defaultOperatingMode);
        }
      }
    } catch (_) {}
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!candidateId || savingConfig) return;
    setSavingConfig(true);
    try {
      const saved = await saveCommunicationConfigApi({
        candidateId,
        campaignId,
        providerName: commConfig.smsProvider,
        smsProvider: commConfig.smsProvider,
        senderId: commConfig.senderId,
        dltEntityId: commConfig.dltEntityId,
        whatsappMode: commConfig.whatsappMode,
        authKey: commConfig.authKey?.trim() || undefined
      });
      const configured = Boolean(saved?.isConfigured ?? saved?.isActive);
      setCommConfig((prev) => ({
        ...prev,
        ...(saved || {}),
        smsProvider: saved?.smsProvider || saved?.providerName || prev.smsProvider,
        authKey: '',
        hasAuthKey: Boolean(saved?.hasAuthKey ?? prev.hasAuthKey),
        isConfigured: configured
      }));
      showToast(
        configured
          ? 'Communication gateway verified and activated in PostgreSQL.'
          : 'Configuration draft saved in PostgreSQL (still incomplete for Gate 10).',
        configured ? 'success' : 'error'
      );
      if (typeof onConfigUpdated === 'function') {
        onConfigUpdated();
      }
    } catch (err) {
      showToast(err.message || 'Failed to save communication configuration', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  useEffect(() => {
    if (!candidateId) return;
    fetchAudience();
    loadDispatches();
    loadConfig();
  }, [targetAudience, candidateId, campaignId]);

  // Handle Dispatch Submission
  const handleDispatch = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!candidateId) {
      showToast('Candidate scope is unavailable. Please reload campaign data.', 'error');
      return;
    }
    if (!campaignId) {
      showToast('Valid integer Campaign ID (dbId) is missing. Cannot prepare dispatch.', 'error');
      return;
    }
    if (!messageText.trim()) {
      showToast('Please enter message text before dispatching.', 'error');
      return;
    }
    if (audienceData.eligible.length === 0) {
      showToast('No eligible recipients found in selected audience.', 'error');
      return;
    }

    const effectiveMode = channel === 'WhatsApp' ? 'Manual Share' : operatingMode;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/communication/dispatches', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          candidateId,
          campaignId,
          channel,
          operatingMode: effectiveMode,
          messageContent: messageText,
          templateId,
          recipients: audienceData.eligible,
          apiKey: apiKey.trim() || undefined,
          idempotencyKey: idempotencyKeyRef.current
        })
      });

      const json = await res.json();
      if (json.success) {
        const preparedText = json.data?.messageContent || messageText;
        showToast(json.message || 'Dispatch completed successfully!');
        setMessageText('');
        idempotencyKeyRef.current = `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        loadDispatches();

        if (channel === 'WhatsApp') {
          const queueRecipients = Array.isArray(json.data?.recipients) ? json.data.recipients : [];
          if (queueRecipients.length > 0) {
            setActiveQueue({
              dispatchId: json.data.dispatchId,
              messageContent: preparedText,
              recipients: queueRecipients,
              currentIndex: 0,
              paused: false
            });
            setQueueModalOpen(true);
          }
        }
      } else {
        showToast(json.error || 'Dispatch failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Dispatch error', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Track WhatsApp share click using authoritative DB row ID
  const handleTrackWhatsappShare = async (recipientRowId, status) => {
    const validRowId = parseValidPositiveInt(recipientRowId);
    if (!validRowId) {
      console.warn('Invalid recipientRowId for WhatsApp tracking:', recipientRowId);
      return;
    }
    try {
      await fetch('/api/communication/whatsapp/track', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ recipientRowId: validRowId, whatsappStatus: status })
      });
    } catch (err) {
      console.error('WhatsApp track error:', err);
    }
  };

  const handleCancelQueue = async () => {
    if (activeQueue && activeQueue.currentIndex < activeQueue.recipients.length) {
      const currentRec = activeQueue.recipients[activeQueue.currentIndex];
      const rowId = currentRec?.rowId ?? currentRec?.id;
      if (rowId) {
        await handleTrackWhatsappShare(rowId, 'CANCELLED');
      }
    }
    setQueueModalOpen(false);
    setActiveQueue(null);
    loadDispatches();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-xs font-bold flex items-center space-x-2 ${toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'}`}>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header & Mode Selectors */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Direct Outreach & Broadcaster</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Fast2SMS Enterprise & WhatsApp Messenger</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Communications</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Provider-independent SMS dispatch via Fast2SMS and user-initiated compliant WhatsApp outreach with PostgreSQL audit persistence.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                setChannel('SMS');
                if (operatingMode === 'Manual Share') setOperatingMode('Pay-as-you-go');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${channel === 'SMS' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>SMS Gateway</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setChannel('WhatsApp');
                setOperatingMode('Manual Share');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${channel === 'WhatsApp' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp Share</span>
            </button>
          </div>
        </div>

        {/* Operating Mode Bar */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <span className="font-bold text-slate-700">Operating Mode:</span>
            <select
              value={operatingMode}
              onChange={(e) => setOperatingMode(e.target.value)}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium text-slate-900 focus:ring-2 focus:ring-blue-500"
            >
              {channel === 'SMS' ? (
                <>
                  <option value="Pay-as-you-go">Pay-as-you-go (Live Fast2SMS API)</option>
                  <option value="Free Testing">Free Testing Mode (Sandbox / Credits)</option>
                </>
              ) : (
                <option value="Manual Share">Sequential User-Initiated Share</option>
              )}
            </select>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center space-x-2">
            <Shield className="w-3.5 h-3.5 text-blue-600" />
            <span>TRAI/DLT Compliant • Secure Server Key Storage</span>
          </div>
        </div>

        {/* Gateway Configuration (PostgreSQL Persisted) */}
        <form onSubmit={handleSaveConfig} className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2 font-black text-slate-800">
              <Settings className="w-4 h-4 text-blue-600" />
              <span>Campaign Gateway & DLT / WhatsApp Configuration</span>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${commConfig.isConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {commConfig.isConfigured ? 'Configured in PostgreSQL' : 'Not Configured'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">SMS Provider</label>
              <select
                value={commConfig.smsProvider}
                onChange={(e) => setCommConfig({ ...commConfig, smsProvider: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium"
              >
                <option value="Fast2SMS">Fast2SMS</option>
                <option value="MSG91">MSG91</option>
                <option value="Twilio">Twilio</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">DLT Sender ID</label>
              <input
                type="text"
                placeholder="e.g. VTRISE"
                value={commConfig.senderId}
                onChange={(e) => setCommConfig({ ...commConfig, senderId: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">DLT Entity ID</label>
              <input
                type="text"
                placeholder="TRAI DLT Principal ID"
                value={commConfig.dltEntityId}
                onChange={(e) => setCommConfig({ ...commConfig, dltEntityId: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">WhatsApp Mode</label>
              <select
                value={commConfig.whatsappMode}
                onChange={(e) => setCommConfig({ ...commConfig, whatsappMode: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium"
              >
                <option value="Manual Share">Sequential Manual Share</option>
                <option value="Business API">WhatsApp Business API</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Gateway API / Auth Key {commConfig.hasAuthKey ? '(Stored)' : ''}
              </label>
              <input
                type="password"
                placeholder={commConfig.hasAuthKey ? 'Stored securely (leave blank to keep)' : 'Provider API Key'}
                value={commConfig.authKey}
                onChange={(e) => setCommConfig({ ...commConfig, authKey: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="w-full px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingConfig ? 'Saving...' : 'Save Config'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Quick Dispatch Composer Form */}
        <form onSubmit={handleDispatch} className="pt-2 border-t border-slate-100 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Target Audience Group</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
              >
                <option value="all_volunteers">All Active Volunteers ({audienceData.eligibleCount || 0})</option>
                <option value="managers">Campaign Managers</option>
                <option value="booth_presidents">Booth Presidents</option>
                <option value="survey_teams">Survey & Research Team</option>
              </select>
              <div className="text-[11px] text-slate-500 mt-1">
                {previewLoading ? 'Checking database records...' : `✅ ${audienceData.eligibleCount} eligible recipients ready (${audienceData.excludedCount} suppressed/invalid)`}
              </div>
            </div>

            {channel === 'SMS' && operatingMode === 'Pay-as-you-go' && (
              <div>
                <label className="block text-slate-700 font-bold mb-1">Fast2SMS API Key (Optional Override)</label>
                <input
                  type="password"
                  placeholder="Leave blank to use server environment key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                />
              </div>
            )}

            <div className={channel === 'SMS' && operatingMode === 'Pay-as-you-go' ? 'sm:col-span-3' : 'sm:col-span-2'}>
              <label className="block text-slate-700 font-bold mb-1">
                {channel === 'SMS' ? 'Broadcast SMS Text (DLT Approved Template)' : 'WhatsApp Prepared Message Text'}
              </label>
              <textarea
                rows={3}
                placeholder={channel === 'SMS' ? 'Type SMS message (max 160 chars per segment)...' : 'Type WhatsApp announcement with links or emojis...'}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              <div className="flex justify-between items-center mt-1 text-[11px] text-slate-500">
                <span>Characters: {messageText.length} {channel === 'SMS' ? `(~${Math.ceil(messageText.length / 160 || 1)} SMS segment)` : ''}</span>
                <span className="text-emerald-600 font-bold">PostgreSQL Audit & Opt-Out Enforced</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-3 rounded-xl font-bold shadow-xs text-white flex items-center space-x-2 transition-colors cursor-pointer disabled:opacity-60 ${channel === 'SMS' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Processing Dispatch...' : (channel === 'SMS' ? `Send SMS via ${operatingMode}` : 'Prepare WhatsApp Sharing Queue')}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Recent Dispatches History */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h3 className="font-bold text-slate-900 text-xs">Recent Broadcast Dispatches (PostgreSQL Backed)</h3>
            <button type="button" onClick={loadDispatches} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDispatches ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <span className="text-xs text-slate-500">Database Persistent Audit Trail</span>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {dispatches.length === 0 ? (
            <div className="p-8 text-center text-slate-400">No dispatches recorded yet. Use the composer above to initiate outreach.</div>
          ) : (
            dispatches.map((disp) => (
              <div key={disp.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/85 transition-colors">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900 flex items-center space-x-2">
                    <span>{disp.dispatch_uuid}</span>
                    <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${disp.channel === 'SMS' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {disp.channel}
                    </span>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-medium rounded-md text-[10px]">
                      {disp.operating_mode}
                    </span>
                  </div>
                  <p className="text-slate-600 line-clamp-1 max-w-xl">{disp.message_content}</p>
                  <div className="text-[11px] text-slate-400">
                    Created: {new Date(disp.created_at).toLocaleString()} • {disp.channel === 'WhatsApp' ? 'Prepared' : 'Submitted'}: {disp.submitted_count} recipients
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    {disp.channel === 'WhatsApp' ? (
                      <div className="font-bold text-slate-600 text-xs">Manual Sequential Share</div>
                    ) : (
                      <>
                        <div className="font-bold text-emerald-700 text-xs">{disp.delivered_count} Delivered</div>
                        <div className="text-[10px] text-red-600">{disp.failed_count} Failed</div>
                      </>
                    )}
                  </div>
                  <span className={`px-2.5 py-1 font-bold rounded-md text-[11px] ${disp.status === 'DELIVERED' || disp.status === 'SUBMITTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {disp.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* WhatsApp Sequential Sharing Queue Modal */}
      {queueModalOpen && activeQueue && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-sm flex items-center space-x-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp Sequential Sharing Queue</span>
              </h3>
              <button type="button" onClick={handleCancelQueue} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeQueue.currentIndex < activeQueue.recipients.length ? (
              <div className="space-y-4 text-xs">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-emerald-900 space-y-1">
                  <div className="font-bold">Recipient {activeQueue.currentIndex + 1} of {activeQueue.recipients.length}</div>
                  <div className="text-sm font-black">{activeQueue.recipients[activeQueue.currentIndex].name} ({activeQueue.recipients[activeQueue.currentIndex].phone})</div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700 max-h-32 overflow-y-auto whitespace-pre-wrap">
                  {activeQueue.messageContent}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <a
                    href={`https://wa.me/${activeQueue.recipients[activeQueue.currentIndex].phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(activeQueue.messageContent || '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleTrackWhatsappShare(activeQueue.recipients[activeQueue.currentIndex].rowId ?? activeQueue.recipients[activeQueue.currentIndex].id, 'SHARE_OPENED')}
                    className={`px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center space-x-2 shadow-xs ${activeQueue.paused ? 'pointer-events-none opacity-50' : ''}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open WhatsApp for Recipient</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setActiveQueue((prev) => prev ? { ...prev, paused: !prev.paused } : prev)}
                    className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center space-x-1 cursor-pointer"
                  >
                    {activeQueue.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{activeQueue.paused ? 'Resume' : 'Pause'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={activeQueue.paused}
                    onClick={async () => {
                      const rec = activeQueue.recipients[activeQueue.currentIndex];
                      await handleTrackWhatsappShare(rec.rowId ?? rec.id, 'USER_CONFIRMED');
                      setActiveQueue((prev) => prev ? { ...prev, currentIndex: prev.currentIndex + 1 } : prev);
                      loadDispatches();
                    }}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center space-x-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>User Confirmed & Next</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-slate-900 text-sm">WhatsApp Sharing Queue Finished</h4>
                <p className="text-slate-500 text-xs">User-confirmed actions recorded in audit history (not independent delivery receipts).</p>
                <button
                  type="button"
                  onClick={() => {
                    setQueueModalOpen(false);
                    setActiveQueue(null);
                  }}
                  className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Close Queue
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
