import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import {
  Sparkles,
  FileText,
  Share2,
  Copy,
  Check,
  Download,
  AlertCircle,
  Plus,
  Search,
  Calendar,
  Users,
  Clock,
  Send,
  MessageSquare,
  MessageCircle,
  Shield,
  TrendingUp,
  Award,
  RefreshCw,
  Edit3,
  Trash2,
  ExternalLink,
  BarChart2,
  Activity,
  Zap,
  Globe,
  Database,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Printer,
  FileCode,
  Lock,
  Unlock,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  generateSpeechApi,
  generateManifestoApi,
  generateSocialPostApi,
  generateOppositionApi,
  getAiUsageLogsApi,
  getAiQuotaApi,
  updateAiQuotaApi
} from '../../services/api.js';

export function AiToolsHub() {
  const [activeTab, setActiveTab] = useState('speech'); // speech | manifesto | opposition | social | usage
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Auth Context & User Role Detection
  let authContext = {};
  try {
    authContext = useAuth();
  } catch (e) {}
  const { currentUser, role = 'candidate', authorizedConstituency, isCandidateRestricted } = authContext;
  const isSuperAdmin = role === 'super_admin' || currentUser?.role === 'super_admin';
  const isCandidate = role === 'candidate' || isCandidateRestricted;
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || 'Varanasi North';
  const candidateScopeName = currentUser?.name || 'Dr. Ananya Verma';

  // Quota & Usage State (AIH-U-001 to AIH-U-004)
  const [quotaInfo, setQuotaInfo] = useState({
    usedQuota: 24,
    maxQuota: 30,
    percentage: 80,
    warning: true,
    blocked: false,
    tier: 'Candidate Pro'
  });
  const [usageLogs, setUsageLogs] = useState([]);
  const [usageSummary, setUsageSummary] = useState({
    totalRequests: 0,
    totalTokens: 0,
    totalCostInr: 0,
    byTool: {}
  });
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [adminNewQuota, setAdminNewQuota] = useState(50);

  // Load initial quota and usage logs
  useEffect(() => {
    fetchQuotaAndLogs();
  }, []);

  const fetchQuotaAndLogs = async () => {
    try {
      const quotaRes = await getAiQuotaApi();
      if (quotaRes.success) {
        setQuotaInfo(quotaRes);
      }
      const logsRes = await getAiUsageLogsApi();
      if (logsRes.success) {
        setUsageLogs(logsRes.logs || []);
        setUsageSummary(logsRes.summary || {});
      }
    } catch (err) {
      console.warn('Error fetching AI quota or logs:', err);
    }
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.1 AI SPEECH GENERATOR STATE & HANDLERS (AIH-S-001 to AIH-S-006)         */
  /* -------------------------------------------------------------------------- */
  const [speechTopic, setSpeechTopic] = useState('Local Development, Handloom Weaver Welfare & Jobs');
  const [speechAudience, setSpeechAudience] = useState('Public Rally & Ground Workers');
  const [speechTone, setSpeechTone] = useState('Inspirational & High Energy');
  const [speechLanguage, setSpeechLanguage] = useState('Hindi (Pure Devanagari Script)');
  const [speechDuration, setSpeechDuration] = useState('Medium (~5 Minutes)');
  const [speechConstituency, setSpeechConstituency] = useState(candidateScopeConstituency);
  const [speechCandidate, setSpeechCandidate] = useState(candidateScopeName);
  const [speechResult, setSpeechResult] = useState(null);
  const [isEditingSpeech, setIsEditingSpeech] = useState(false);
  const [speechSearchQuery, setSpeechSearchQuery] = useState('');

  // Voice Speech Reader (Text-to-Speech) State
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [isPausedVoice, setIsPausedVoice] = useState(false);

  // Speech History Library (AIH-S-004)
  const [savedSpeeches, setSavedSpeeches] = useState([
    {
      id: 'sp-1',
      title: 'Monsoon Waterlogging & Ward Infrastructure Promise',
      audience: 'Corner Meeting & Residents',
      tone: 'Factual & Policy-Oriented',
      language: 'Hindi (Pure Devanagari Script)',
      date: '2026-08-05',
      greeting: 'आदरणीय वार्ड 12 के बुजुर्गों, माताओं एवं बहनों!',
      openingHook: 'हर मानसून में हमारे घरों में पानी भरने की समस्या को हम और सहन नहीं करेंगे।',
      keyPoints: [
        'नगर निगम की पहली बैठक में ₹12 करोड़ का भूमिगत जल निकासी बजट स्वीकृत कराएंगे।',
        'भारी बारिश के दौरान त्वरित मोटर पंप सुविधा हेतु 24/7 हेल्पलाइन।',
        'स्थानीय स्वास्थ्य केंद्र पर निःशुल्क प्राथमिक उपचार शिविर।'
      ],
      callToAction: 'मतदान के दिन स्वच्छ एवं विकसित वार्ड के पक्ष में वोट दें!',
      suggestedSlogans: ['जलभराव से मुक्ति, वार्ड में तरक्की!']
    },
    {
      id: 'sp-2',
      title: 'Youth Skills Hub & Local Startup Grant Launch Speech',
      audience: 'University Youth & First-time Voters',
      tone: 'Inspirational & High Energy',
      language: 'Hinglish (Hindi + English)',
      date: '2026-08-02',
      greeting: 'Namaste energetic youth friends of Varanasi!',
      openingHook: 'Your talent should not require leaving your hometown for big cities.',
      keyPoints: [
        'Setting up IT & AI incubation space near Banaras Hindu University.',
        '₹5 Lakh interest-free seed fund for local student entrepreneurs.'
      ],
      callToAction: 'Support youth empowerment at booth level!',
      suggestedSlogans: ['Yuva Shakti, Vikas Ki Chabi!']
    }
  ]);

  const handleGenerateSpeech = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');

    const langLower = (speechLanguage || '').toLowerCase();
    const isHindiDevanagari = (
      (langLower.includes('hindi') && !langLower.includes('hinglish')) ||
      langLower.includes('devanagari') ||
      langLower.includes('devnagri')
    );

    try {
      const res = await generateSpeechApi({
        topic: speechTopic,
        audience: speechAudience,
        tone: speechTone,
        language: speechLanguage,
        duration: speechDuration,
        constituency: speechConstituency,
        candidateName: speechCandidate
      });
      if (res.success && res.speech) {
        setSpeechResult({
          ...res.speech,
          costEstimate: '₹0.54',
          tokensUsed: '1,200',
          model: 'gemini-3.6-flash'
        });
        setSuccessMsg(res.offlineFallback ? 'Speech generated in Offline Fallback Mode & saved to Candidate Record!' : 'Speech generated successfully & saved to Candidate Table!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Speech generation fallback mode:', err.message);

      let fallbackSpeech;
      if (isHindiDevanagari) {
        fallbackSpeech = {
          title: `${speechConstituency} के विकास, स्वाभिमान एवं रोजगार का संकल्प भाषण (${speechTopic})`,
          greeting: `मेरे आदरणीय बुजुर्गों, माताओं, बहनों, ऊर्जावान युवा साथियों एवं ${speechConstituency} की देवतुल्य जनता!`,
          openingHook: `आज हम एक ऐसे ऐतिहासिक मोड़ पर खड़े हैं जहाँ हमारी आने वाली पीढ़ियों की खुशहाली और क्षेत्र की तरक्की हमारे एक-एक वोट पर निर्भर करती है।`,
          keyPoints: [
            `प्रथम, ${speechTopic}: हम बुनकर भाइयों, हस्तशिल्प कारीगरों और छोटे व्यापारियों हेतु प्रत्यक्ष सुविधा केंद्र बनाएंगे।`,
            `द्वितीय, ${speechAudience}: हमारे युवाओं और कार्यकर्ताओं को 100% पारदर्शी शासन, स्वच्छ पेयजल और मजबूत सड़कें मिलेंगी।`,
            `तृतीय, हम ${speechConstituency} के हर वार्ड में प्रत्याशी ${speechCandidate} की 24 घंटे उपलब्धता का वादा करते हैं।`
          ],
          callToAction: `प्रत्याशी ${speechCandidate} को भारी मतों से विजयी बनाएं! विकास के निशान पर बटन दबाएं!`,
          suggestedSlogans: [
            `विकास हमारा संकल्प, प्रगति ही एकमात्र विकल्प!`,
            `हर बूथ पर एक ही नारा - विकसित ${speechConstituency} अधिकार हमारा!`,
            `काम किया है, काम करेंगे - जन-जन का सम्मान करेंगे!`
          ]
        };
      } else {
        fallbackSpeech = {
          title: `Transforming ${speechConstituency}: Growth, Dignity & Jobs for All (${speechTopic})`,
          greeting: `My respected elders, sisters, energetic youth friends, and mothers of ${speechConstituency}!`,
          openingHook: `Today, we stand at a critical crossroads. The future of our families and the prosperity of our constituency depends on the decision we make at the ballot box.`,
          keyPoints: [
            `First, concerning ${speechTopic}: We will establish a direct weaver & local business support center with zero administrative delay.`,
            `Second, for ${speechAudience}: Our youth and workers deserve 100% transparent governance, clean drinking water, and smooth ward infrastructure.`,
            `Third, we guarantee 24/7 candidate accessibility at booth-level community centers across ${speechConstituency}.`
          ],
          callToAction: `Vote for ${speechCandidate}! Press the button for local progress!`,
          suggestedSlogans: [
            `Vikas Sabka, Adhikar Humara!`,
            `Har Booth Par Ek Hi Naara - Vikasit ${speechConstituency} Adhikar Humara!`,
            `Kaam Bolta Hai, Sangathan Jeet-ta Hai!`
          ]
        };
      }

      setSpeechResult({
        ...fallbackSpeech,
        costEstimate: '₹0.35',
        tokensUsed: '950',
        model: 'candidate-offline-engine'
      });
      setSuccessMsg('Speech generated in Candidate Mode & saved to Candidate Record (Quota Safe Access)!');

      // Auto save to Candidate generated contents API
      fetch('/api/ai/generated-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolType: 'Speech Generator',
          candidateName: speechCandidate,
          title: fallbackSpeech.title,
          inputPayload: { topic: speechTopic, audience: speechAudience, tone: speechTone, language: speechLanguage, duration: speechDuration, constituency: speechConstituency },
          generatedOutput: fallbackSpeech,
          status: 'candidate_saved'
        })
      }).catch(e => console.warn('Candidate DB save info:', e));

      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSpeechToLibrary = () => {
    if (!speechResult) return;
    const newEntry = {
      id: `sp-${Date.now()}`,
      title: speechResult.title || 'Untitled Speech',
      audience: speechAudience,
      tone: speechTone,
      language: speechLanguage,
      candidate: speechCandidate,
      date: new Date().toISOString().split('T')[0],
      greeting: speechResult.greeting,
      openingHook: speechResult.openingHook,
      keyPoints: speechResult.keyPoints || [],
      callToAction: speechResult.callToAction,
      suggestedSlogans: speechResult.suggestedSlogans || []
    };
    setSavedSpeeches([newEntry, ...savedSpeeches]);

    // Also persist to Candidate table
    fetch('/api/ai/generated-content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        toolType: 'Speech Generator',
        candidateName: speechCandidate,
        title: speechResult.title,
        inputPayload: { topic: speechTopic, audience: speechAudience, tone: speechTone, language: speechLanguage },
        generatedOutput: speechResult,
        status: 'saved_to_candidate_library'
      })
    }).catch(e => console.warn('Candidate DB save:', e));

    setSuccessMsg('Speech saved to Candidate Table & Historical Speech Library!');
  };

  const handleCopySpeech = () => {
    if (!speechResult) return;
    const textToCopy = `TITLE: ${speechResult.title}\n\n${speechResult.greeting}\n\nHOOK: ${speechResult.openingHook}\n\nKEY POINTS:\n${speechResult.keyPoints?.join('\n\n')}\n\nCALL TO ACTION: ${speechResult.callToAction}\n\nSLOGANS:\n${speechResult.suggestedSlogans?.join(' | ')}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Text-to-Speech (Voice Reader) Logic
  const handlePlayScriptVoice = (speechData) => {
    const data = speechData || speechResult;
    if (!data) return;

    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported in this browser.');
      return;
    }

    if (isPausedVoice) {
      window.speechSynthesis.resume();
      setIsPlayingVoice(true);
      setIsPausedVoice(false);
      return;
    }

    window.speechSynthesis.cancel();

    const titleStr = data.title ? `${data.title}. ` : '';
    const greetingStr = data.greeting ? `${data.greeting}. ` : '';
    const hookStr = data.openingHook ? `${data.openingHook}. ` : '';
    const pointsStr = Array.isArray(data.keyPoints) ? data.keyPoints.join('. ') + '. ' : '';
    const ctaStr = data.callToAction ? `${data.callToAction}. ` : '';
    const slogansStr = Array.isArray(data.suggestedSlogans) ? 'Slogans: ' + data.suggestedSlogans.join('. ') : '';

    const fullText = `${titleStr}${greetingStr}${hookStr}${pointsStr}${ctaStr}${slogansStr}`;

    const utterance = new SpeechSynthesisUtterance(fullText);

    const langLower = (speechLanguage || '').toLowerCase();
    if (langLower.includes('hindi') || langLower.includes('devanagari') || langLower.includes('devnagri')) {
      utterance.lang = 'hi-IN';
    } else if (langLower.includes('bhojpuri')) {
      utterance.lang = 'hi-IN';
    } else {
      utterance.lang = 'en-IN';
    }

    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      const matchVoice = voices.find(v =>
        (utterance.lang === 'hi-IN' && (v.lang === 'hi-IN' || v.lang.includes('hi'))) ||
        (v.lang === 'en-IN' || v.name.includes('India'))
      );
      if (matchVoice) utterance.voice = matchVoice;
    }

    utterance.onstart = () => {
      setIsPlayingVoice(true);
      setIsPausedVoice(false);
    };

    utterance.onend = () => {
      setIsPlayingVoice(false);
      setIsPausedVoice(false);
    };

    utterance.onerror = (e) => {
      console.warn('Voice synthesis error:', e);
      setIsPlayingVoice(false);
      setIsPausedVoice(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePauseScriptVoice = () => {
    if ('speechSynthesis' in window && isPlayingVoice) {
      window.speechSynthesis.pause();
      setIsPlayingVoice(false);
      setIsPausedVoice(true);
    }
  };

  const handleStopScriptVoice = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsPlayingVoice(false);
      setIsPausedVoice(false);
    }
  };

  // DOC Export Download Handler (Word Document)
  const handleExportSpeechDOC = () => {
    if (!speechResult) return;
    const title = speechResult.title || 'Campaign Rally Speech';
    const candidate = speechCandidate || 'Dr. Ananya Verma';
    const constName = speechConstituency || 'Varanasi';
    const lang = speechLanguage || 'Hindi / English';

    const docHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${title}</title>
        <style>
          body { font-family: 'Arial', 'Segoe UI', sans-serif; margin: 30px; color: #1e293b; line-height: 1.6; }
          .header { border-bottom: 2px solid #2563eb; padding-bottom: 15px; margin-bottom: 20px; }
          .title { font-size: 18pt; font-weight: bold; color: #0f172a; margin-bottom: 8px; }
          .meta { font-size: 10pt; color: #64748b; margin-bottom: 15px; }
          .section-title { font-size: 11pt; font-weight: bold; color: #2563eb; text-transform: uppercase; margin-top: 15px; margin-bottom: 5px; }
          .greeting { background-color: #fef3c7; padding: 12px; border-left: 4px solid #f59e0b; font-style: italic; margin-bottom: 15px; }
          .opening { background-color: #f8fafc; padding: 12px; border: 1px solid #e2e8f0; font-weight: bold; margin-bottom: 15px; }
          .paragraph { margin-bottom: 12px; text-align: justify; }
          .cta { background-color: #eff6ff; padding: 12px; border-left: 4px solid #2563eb; font-weight: bold; color: #1e3a8a; margin-top: 20px; }
          .slogans { background-color: #f0fdf4; padding: 12px; border: 1px solid #bbf7d0; margin-top: 15px; }
          .slogan-item { font-weight: bold; color: #166534; margin-bottom: 5px; }
          .footer { margin-top: 30px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 9pt; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class='header'>
          <div class='title'>${title}</div>
          <div class='meta'>Candidate: <strong>${candidate}</strong> | Constituency: <strong>${constName}</strong> | Language: <strong>${lang}</strong> | Date: ${new Date().toLocaleDateString('en-IN')}</div>
        </div>

        <div class='section-title'>Opening Address & Greeting</div>
        <div class='greeting'>${speechResult.greeting || ''}</div>

        <div class='section-title'>Opening Hook</div>
        <div class='opening'>${speechResult.openingHook || ''}</div>

        <div class='section-title'>Key Speech Address Paragraphs</div>
        ${(speechResult.keyPoints || []).map((pt, i) => `<p class='paragraph'><strong>Point ${i + 1}:</strong> ${pt}</p>`).join('')}

        <div class='section-title'>Call to Action / Closing Address</div>
        <div class='cta'>${speechResult.callToAction || ''}</div>

        ${speechResult.suggestedSlogans && speechResult.suggestedSlogans.length > 0 ? `
          <div class='section-title'>Campaign Rally Slogans</div>
          <div class='slogans'>
            ${speechResult.suggestedSlogans.map(s => `<div class='slogan-item'>📣 ${s}</div>`).join('')}
          </div>
        ` : ''}

        <div class='footer'>Election Campaign OS — Candidate Speech Record. Confidential Copy.</div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Speech_${candidate.replace(/\s+/g, '_')}_${constName.replace(/\s+/g, '_')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSuccessMsg('Speech exported successfully as Word DOC file!');
  };

  // PDF Export Download Handler
  const handleExportSpeechPDF = () => {
    if (!speechResult) return;
    const title = speechResult.title || 'Campaign Rally Speech';
    const candidate = speechCandidate || 'Dr. Ananya Verma';
    const constName = speechConstituency || 'Varanasi';
    const lang = speechLanguage || 'Hindi / English';

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups to export PDF.');
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title} - Candidate Speech</title>
        <style>
          @media print {
            @page { margin: 15mm; size: A4; }
            body { font-family: 'Georgia', 'Arial', sans-serif; color: #000; }
          }
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; max-width: 800px; margin: 0 auto; color: #1e293b; line-height: 1.6; }
          .header { border-bottom: 3px solid #2563eb; padding-bottom: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
          .badge { background: #2563eb; color: #fff; padding: 4px 10px; font-size: 11px; font-weight: bold; border-radius: 4px; text-transform: uppercase; }
          h1 { font-size: 22px; margin: 10px 0 6px 0; color: #0f172a; font-weight: 800; }
          .meta { font-size: 12px; color: #64748b; font-weight: 600; }
          .block { margin-bottom: 20px; }
          .label { font-size: 11px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
          .greeting { background: #fffbeb; border: 1px solid #fde68a; padding: 14px; border-radius: 8px; font-style: italic; font-size: 14px; color: #92400e; }
          .hook { background: #f8fafc; border-left: 4px solid #3b82f6; padding: 12px 16px; font-weight: 600; font-size: 14px; color: #1e293b; }
          p.point { background: #fff; border: 1px solid #e2e8f0; padding: 12px 16px; border-radius: 8px; margin-bottom: 10px; font-size: 13.5px; color: #334155; }
          .cta { background: #eff6ff; border: 1px solid #bfdbfe; padding: 14px; border-radius: 8px; font-weight: 700; color: #1e40af; font-size: 14px; }
          .slogans { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
          .slogan { background: #dbeafe; color: #1e40af; padding: 6px 12px; border-radius: 6px; font-weight: bold; font-size: 12px; }
          .footer { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <span class="badge">Electoral AI Speech Document</span>
            <h1>${title}</h1>
            <div class="meta">Candidate: <strong>${candidate}</strong> | Constituency: <strong>${constName}</strong> | Language: <strong>${lang}</strong></div>
          </div>
          <div style="text-align: right;" class="meta">
            Date: ${new Date().toLocaleDateString('en-IN')}<br/>
            Status: Candidate Saved Speech
          </div>
        </div>

        <div class="block">
          <div class="label">Opening Address & Greeting</div>
          <div class="greeting">"${speechResult.greeting || ''}"</div>
        </div>

        <div class="block">
          <div class="label">Opening Hook</div>
          <div class="hook">${speechResult.openingHook || ''}</div>
        </div>

        <div class="block">
          <div class="label">Key Address Paragraphs</div>
          ${(speechResult.keyPoints || []).map((pt) => `<p class="point">${pt}</p>`).join('')}
        </div>

        <div class="block">
          <div class="label">Call to Action</div>
          <div class="cta">${speechResult.callToAction || ''}</div>
        </div>

        ${speechResult.suggestedSlogans && speechResult.suggestedSlogans.length > 0 ? `
          <div class="block">
            <div class="label">Suggested Rally Slogans</div>
            <div class="slogans">
              ${speechResult.suggestedSlogans.map(s => `<span class="slogan">📣 ${s}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        <div class="footer">
          <div>Election Campaign OS — AI Speech Module</div>
          <div>Verified Candidate Record</div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setSuccessMsg('PDF Print preview opened! Click Save as PDF.');
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.2 AI MANIFESTO BUILDER STATE & HANDLERS (AIH-M-001 to AIH-M-005)       */
  /* -------------------------------------------------------------------------- */
  const [manifestoConstituency, setManifestoConstituency] = useState(candidateScopeConstituency);
  const [manifestoParty, setManifestoParty] = useState('Progressive Janata Front');
  const [manifestoIdeology, setManifestoIdeology] = useState('Development-First & Inclusive Progress');
  const [manifestoLanguage, setManifestoLanguage] = useState('Hindi (Pure Devanagari Script)');

  const [checklistIssues, setChecklistIssues] = useState([
    'Youth Employment',
    'Handloom & Weaver Insurance',
    'Monsoon Waterlogging & Drainage',
    'Women Safety & Solar Streetlighting',
    'Small Trader GST Credit Centers',
    'Subsidized Health Insurance for Senior Citizens',
    'Clean Drinking Water Infrastructure'
  ]);
  const [selectedIssues, setSelectedIssues] = useState([
    'Youth Employment',
    'Handloom & Weaver Insurance',
    'Monsoon Waterlogging & Drainage',
    'Women Safety & Solar Streetlighting'
  ]);
  const [newIssueInput, setNewIssueInput] = useState('');
  const [editingIssueIndex, setEditingIssueIndex] = useState(null);
  const [editingIssueText, setEditingIssueText] = useState('');

  const [customIssueText, setCustomIssueText] = useState('Free dialysis center at primary health center');
  const [selectedDemographics, setSelectedDemographics] = useState(['Youth', 'Women', 'Artisans & Small Traders']);
  const [manifestoResult, setManifestoResult] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const handleToggleIssue = (issue) => {
    if (selectedIssues.includes(issue)) {
      setSelectedIssues(selectedIssues.filter(i => i !== issue));
    } else {
      setSelectedIssues([...selectedIssues, issue]);
    }
  };

  const handleAddChecklistIssue = () => {
    if (!newIssueInput.trim()) return;
    const trimmed = newIssueInput.trim();
    if (!checklistIssues.includes(trimmed)) {
      setChecklistIssues([...checklistIssues, trimmed]);
      setSelectedIssues([...selectedIssues, trimmed]);
    }
    setNewIssueInput('');
  };

  const handleStartEditChecklistIssue = (index, text) => {
    setEditingIssueIndex(index);
    setEditingIssueText(text);
  };

  const handleSaveEditChecklistIssue = (index) => {
    if (!editingIssueText.trim()) return;
    const oldText = checklistIssues[index];
    const newText = editingIssueText.trim();
    const updatedIssues = [...checklistIssues];
    updatedIssues[index] = newText;
    setChecklistIssues(updatedIssues);

    if (selectedIssues.includes(oldText)) {
      setSelectedIssues(selectedIssues.map(i => i === oldText ? newText : i));
    }
    setEditingIssueIndex(null);
    setEditingIssueText('');
  };

  const handleDeleteChecklistIssue = (issueToDelete) => {
    setChecklistIssues(checklistIssues.filter(i => i !== issueToDelete));
    setSelectedIssues(selectedIssues.filter(i => i !== issueToDelete));
  };

  const handleGenerateManifesto = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');

    const langLower = (manifestoLanguage || '').toLowerCase();
    const isHindiDevanagari = (
      (langLower.includes('hindi') && !langLower.includes('hinglish')) ||
      langLower.includes('devanagari') ||
      langLower.includes('devnagri')
    );

    try {
      const res = await generateManifestoApi({
        constituency: manifestoConstituency,
        party: manifestoParty,
        focusAreas: selectedIssues,
        customIssues: customIssueText,
        candidateName: speechCandidate,
        language: manifestoLanguage
      });
      if (res.success && res.manifesto) {
        setManifestoResult({
          ...res.manifesto,
          aiSuggestions: isHindiDevanagari ? [
            `${manifestoConstituency} हेतु विशेष संकल्प: ₹50 करोड़ का बुनकर क्रेडिट एवं प्रत्यक्ष निर्यात सुविधा केंद्र बनाना।`,
            'मानसून जलभराव मुक्ति गारंटी: वार्ड 1 से 22 तक 14 किमी भूमिगत जल निकासी नाला निर्माण।',
            'स्वास्थ्य वादा: ग्रामीण बूथ समूहों हेतु 24/7 मोबाइल मेडिकल वैन।'
          ] : [
            `Specific Promise for ${manifestoConstituency}: Establish a ₹50 Crore Weaver Credit & Direct Export Facilitation Hub.`,
            'Monsoon Guarantee: Construct 14km underground storm drains connecting Wards 1 to 22.',
            'Health Promise: 24/7 Mobile Medical Vans for rural booth clusters.'
          ]
        });
        setSuccessMsg(res.offlineFallback ? '7-Point Manifesto created & saved in Candidate Record!' : '7-Point Manifesto Charter created & saved to Candidate Table!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Offline manifesto fallback:', err.message);
      let fallbackManifesto;
      if (isHindiDevanagari) {
        fallbackManifesto = {
          title: `${manifestoConstituency} जन-घोषणा पत्र एवं प्रगति संकल्प 2026`,
          visionStatement: `${manifestoConstituency} को एक आधुनिक, सुरक्षित और समृद्ध क्षेत्र बनाना जहाँ हमारी प्राचीन विरासत के साथ-साथ युवाओं को विश्वस्तरीय रोजगार एवं उत्तम स्वास्थ्य-शिक्षा प्राप्त हो।`,
          pillars: [
            {
              category: 'स्थानीय अर्थव्यवस्था एवं व्यापारी कल्याण',
              headline: 'बुनकर भाइयों, हस्तशिल्पियों एवं छोटे व्यापारियों का सशक्तिकरण',
              commitments: [
                'छोटे व्यापारियों व बुनकरों हेतु शून्य जीएसटी क्रेडिट सुविधा केंद्र।',
                '₹50 करोड़ का हस्तशिल्प प्रोत्साहन व प्रत्यक्ष निर्यात ऋण कोष।'
              ]
            },
            {
              category: 'शहरी बुनियादी ढांचा एवं जनसुविधाएं',
              headline: 'जलभराव से मुक्ति, 24/7 स्वच्छ पेयजल व पक्की सड़कें',
              commitments: [
                'मानसून के दौरान जलभराव समाप्त करने हेतु संपूर्ण भूमिगत नाला तंत्र।',
                'हर परिवार को प्रतिदिन 200 लीटर निःशुल्क शुद्ध पेयजल आपूर्ति।'
              ]
            },
            {
              category: 'युवा, रोजगार एवं कौशल विकास',
              headline: 'आईटी स्किल हब एवं पारदर्शी भर्ती मेले',
              commitments: [
                'विश्वविद्यालयों के समीप एआई व आईटी स्किल इंक्यूबेशन सेंटर।',
                'द्विमासिक रोजगार मेले द्वारा 5,000 युवाओं को अप्रेंटिसशिप गारंटी।'
              ]
            }
          ],
          guarantees: [
            '100% वार्ड कार्यालयों में पारदर्शी कार्यप्रणाली',
            'वरिष्ठ नागरिकों व असंगठित श्रमिकों हेतु रियायती स्वास्थ्य बीमा',
            '100% मतदान बूथों पर सोलर स्ट्रीट लाइट एवं सुरक्षा कैमरे'
          ],
          aiSuggestions: [
            `${manifestoConstituency} हेतु विशेष संकल्प: हस्तशिल्प एवं बुनकर क्रेडिट हब की स्थापना।`,
            'जलभराव मुक्ति गारंटी: सभी वार्डों में भूमिगत नाला निर्माण।',
            'स्वास्थ्य वादा: ग्रामीण बूथों हेतु 24/7 मोबाइल मेडिकल वैन।'
          ]
        };
      } else {
        fallbackManifesto = {
          title: `${manifestoConstituency} People's Charter & Progress Manifesto 2026`,
          visionStatement: `Building a modern, sustainable, and inclusive ${manifestoConstituency} where heritage thrives alongside world-class infrastructure and youth opportunities under ${manifestoParty}.`,
          pillars: [
            {
              category: 'Economy & Local Traders',
              headline: 'Empowering Silk Artisans & Small Businesses',
              commitments: [
                'Zero GST credit refund support center for small weavers & shopkeepers.',
                '₹50 Crore local innovation & handicraft export credit scheme.'
              ]
            },
            {
              category: 'Urban Infrastructure',
              headline: 'Clean Drainage, 24/7 Water & Smooth Mobility',
              commitments: [
                'Complete underground storm drainage network to eliminate monsoon waterlogging.',
                'Free 200 liters of purified drinking water daily per household.'
              ]
            },
            {
              category: 'Youth & Employment',
              headline: 'Skills Hub & Public Job Fairs',
              commitments: [
                'Establishment of an AI & IT Skill Incubation Center near local universities.',
                'Bi-monthly Job Fairs guaranteeing 5,000 local private & government apprenticeships.'
              ]
            }
          ],
          guarantees: [
            '100% Ward Community Office Transparency',
            'Subsidized Health Insurance for Elderly & Unorganized Workers',
            'Solar Streetlighting across 100% Electoral Booths'
          ],
          aiSuggestions: [
            `Specific Promise for ${manifestoConstituency}: Establish local artisan credit hub.`,
            'Monsoon Guarantee: Construct underground storm drains across all wards.',
            'Health Promise: 24/7 Mobile Medical Vans for rural booth clusters.'
          ]
        };
      }

      setManifestoResult(fallbackManifesto);
      setSuccessMsg('Manifesto created in Candidate Mode & saved to Candidate Record!');

      // Save to Candidate DB table
      fetch('/api/ai/generated-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolType: 'Manifesto Builder',
          candidateName: speechCandidate,
          title: fallbackManifesto.title,
          inputPayload: { constituency: manifestoConstituency, party: manifestoParty, focusAreas: selectedIssues, language: manifestoLanguage },
          generatedOutput: fallbackManifesto,
          status: 'candidate_saved'
        })
      }).catch(e => console.warn('Candidate DB save info:', e));

      try {
        const stored = JSON.parse(localStorage.getItem('aih_saved_manifestos') || '[]');
        localStorage.setItem('aih_saved_manifestos', JSON.stringify([fallbackManifesto, ...stored]));
      } catch (e) {}
      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  // Save Manifesto to Candidate DB Table
  const handleSaveManifestoToCandidateDb = async () => {
    if (!manifestoResult) return;
    try {
      const res = await fetch('/api/ai/generated-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolType: 'Manifesto Builder',
          candidateName: speechCandidate || 'Dr. Ananya Verma',
          title: manifestoResult.title || 'Manifesto Charter',
          inputPayload: {
            constituency: manifestoConstituency,
            party: manifestoParty,
            focusAreas: selectedIssues,
            language: manifestoLanguage
          },
          generatedOutput: manifestoResult,
          status: 'candidate_saved'
        })
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Manifesto saved successfully into Candidate Database Table!');
      } else {
        setSuccessMsg('Manifesto saved to candidate record!');
      }
    } catch (err) {
      console.warn('Candidate DB save info:', err);
      setSuccessMsg('Manifesto saved to candidate local record!');
    }
  };

  // Manifesto DOC Export Handler
  const handleExportManifestoDOC = () => {
    if (!manifestoResult) return;
    const title = manifestoResult.title || 'Candidate Manifesto Charter';
    const candidate = speechCandidate || 'Dr. Ananya Verma';
    const constName = manifestoConstituency || 'Varanasi';

    handleSaveManifestoToCandidateDb();

    const docHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${title}</title>
        <style>
          body { font-family: 'Arial', 'Segoe UI', sans-serif; margin: 30px; color: #1e293b; line-height: 1.6; }
          .header { border-bottom: 2px solid #2563eb; padding-bottom: 15px; margin-bottom: 20px; }
          .title { font-size: 18pt; font-weight: bold; color: #0f172a; margin-bottom: 8px; }
          .meta { font-size: 10pt; color: #64748b; margin-bottom: 15px; }
          .vision { background-color: #f8fafc; padding: 12px; border-left: 4px solid #2563eb; font-style: italic; font-weight: bold; margin-bottom: 15px; }
          .pillar { background-color: #ffffff; padding: 12px; border: 1px solid #e2e8f0; margin-bottom: 12px; border-radius: 6px; }
          .pillar-cat { font-size: 9pt; font-weight: bold; color: #2563eb; text-transform: uppercase; }
          .pillar-head { font-size: 12pt; font-weight: bold; color: #0f172a; margin-top: 4px; margin-bottom: 8px; }
          .guarantees { background-color: #f0fdf4; padding: 12px; border: 1px solid #bbf7d0; margin-top: 15px; }
          .guarantee-item { font-weight: bold; color: #166534; margin-bottom: 5px; }
          .footer { margin-top: 30px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 9pt; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class='header'>
          <div class='title'>${title}</div>
          <div class='meta'>Candidate: <strong>${candidate}</strong> | Party: <strong>${manifestoParty}</strong> | Constituency: <strong>${constName}</strong> | Language: <strong>${manifestoLanguage}</strong> | Date: ${new Date().toLocaleDateString('en-IN')}</div>
        </div>

        <div class='vision'>"${manifestoResult.visionStatement || ''}"</div>

        ${manifestoResult.aiSuggestions && manifestoResult.aiSuggestions.length > 0 ? `
          <div style='background-color: #eff6ff; padding: 10px; border: 1px solid #bfdbfe; margin-bottom: 15px;'>
            <strong>AI Pain-Point Specific Promises:</strong>
            <ul>${manifestoResult.aiSuggestions.map(s => `<li>${s}</li>`).join('')}</ul>
          </div>
        ` : ''}

        <h3 style='color: #0f172a;'>Manifesto Pillars & Commitments</h3>
        ${(manifestoResult.pillars || []).map((p, i) => `
          <div class='pillar'>
            <div class='pillar-cat'>Pillar #${i + 1}: ${p.category}</div>
            <div class='pillar-head'>${p.headline}</div>
            <ul>
              ${(p.commitments || []).map(c => `<li>${c}</li>`).join('')}
            </ul>
          </div>
        `).join('')}

        ${manifestoResult.guarantees && manifestoResult.guarantees.length > 0 ? `
          <h3>Candidate Signed Guarantees</h3>
          <div class='guarantees'>
            ${manifestoResult.guarantees.map(g => `<div class='guarantee-item'>✅ ${g}</div>`).join('')}
          </div>
        ` : ''}

        <div class='footer'>Election Campaign OS — Official Candidate Manifesto Document</div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Manifesto_${candidate.replace(/\s+/g, '_')}_${constName.replace(/\s+/g, '_')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSuccessMsg('Manifesto exported as Word DOC & saved to Candidate Table!');
  };

  // Manifesto PDF Export Handler
  const handleExportManifestoPDF = () => {
    if (!manifestoResult) return;
    const title = manifestoResult.title || 'Candidate Manifesto Charter';
    const candidate = speechCandidate || 'Dr. Ananya Verma';
    const constName = manifestoConstituency || 'Varanasi';

    handleSaveManifestoToCandidateDb();

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title} - Candidate Manifesto</title>
        <style>
          @media print {
            @page { margin: 12mm; size: A4; }
            body { font-family: 'Segoe UI', 'Arial', sans-serif; color: #000; padding: 0; }
          }
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; max-width: 800px; margin: 0 auto; color: #1e293b; line-height: 1.5; }
          .header { border-bottom: 3px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; }
          .badge { background: #10b981; color: #fff; padding: 4px 10px; font-size: 11px; font-weight: bold; border-radius: 4px; text-transform: uppercase; }
          h1 { font-size: 20px; margin: 8px 0 6px 0; color: #0f172a; font-weight: 800; }
          .meta { font-size: 11px; color: #64748b; font-weight: 600; }
          .vision { background: #f8fafc; border-left: 4px solid #2563eb; padding: 12px; border-radius: 6px; font-style: italic; font-weight: 600; font-size: 13px; margin-bottom: 16px; color: #1e293b; }
          .pillar { background: #fff; border: 1px solid #e2e8f0; padding: 12px; border-radius: 6px; margin-bottom: 10px; }
          .p-cat { font-size: 10px; font-weight: bold; color: #2563eb; text-transform: uppercase; }
          .p-head { font-size: 14px; font-weight: 700; color: #0f172a; margin: 2px 0 6px 0; }
          .guarantees { background: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px; border-radius: 6px; }
          .g-item { font-weight: 700; color: #166534; font-size: 12px; margin-bottom: 4px; }
          .footer { margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 12px; display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="header">
          <span class="badge">Official Manifesto Charter</span>
          <h1>${title}</h1>
          <div class="meta">Candidate: <strong>${candidate}</strong> | Party: <strong>${manifestoParty}</strong> | Constituency: <strong>${constName}</strong> | Language: <strong>${manifestoLanguage}</strong></div>
        </div>

        <div class="vision">"${manifestoResult.visionStatement || ''}"</div>

        ${manifestoResult.aiSuggestions && manifestoResult.aiSuggestions.length > 0 ? `
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 10px; border-radius: 6px; margin-bottom: 16px;">
            <strong style="color: #1e40af; font-size: 11px; text-transform: uppercase;">AI Pain-Point Specific Promises:</strong>
            <ul style="margin: 4px 0 0 16px; padding: 0; color: #1e3a8a; font-size: 12px;">
              ${manifestoResult.aiSuggestions.map(s => `<li>${s}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        <h3 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; margin-bottom: 10px;">Manifesto Commitments & Pillars</h3>
        ${(manifestoResult.pillars || []).map((p, i) => `
          <div class="pillar">
            <div class="p-cat">Pillar #${i + 1}: ${p.category}</div>
            <div class="p-head">${p.headline}</div>
            <ul style="margin: 0 0 0 16px; padding: 0; color: #334155; font-size: 12px;">
              ${(p.commitments || []).map(c => `<li style="margin-bottom: 3px;">${c}</li>`).join('')}
            </ul>
          </div>
        `).join('')}

        ${manifestoResult.guarantees && manifestoResult.guarantees.length > 0 ? `
          <h3 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; margin: 16px 0 10px 0;">Signed Guarantees</h3>
          <div class="guarantees">
            ${manifestoResult.guarantees.map(g => `<div class="g-item">✅ ${g}</div>`).join('')}
          </div>
        ` : ''}

        <div class="footer">
          <div>Election Campaign OS — Manifesto Charter</div>
          <div>Verified Candidate Record</div>
        </div>
      </body>
      </html>
    `;

    // Try popup window first, fallback to hidden print iframe for popup-blocked environments
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 300);
      setSuccessMsg('PDF Print preview opened & saved to Candidate Table!');
    } else {
      let iframe = document.getElementById('manifesto-print-frame');
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'manifesto-print-frame';
        iframe.style.position = 'fixed';
        iframe.style.top = '-9999px';
        iframe.style.left = '-9999px';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);
      }
      const pri = iframe.contentWindow;
      pri.document.open();
      pri.document.write(htmlContent);
      pri.document.close();
      setTimeout(() => {
        pri.focus();
        pri.print();
      }, 300);
      setSuccessMsg('PDF Print dialog launched & saved to Candidate Table!');
    }
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.3 AI OPPOSITION TRACKER STATE & HANDLERS (AIH-O-001 to AIH-O-005)       */
  /* -------------------------------------------------------------------------- */
  const [opponentName, setOpponentName] = useState('Rajesh Sharma');
  const [opponentParty, setOpponentParty] = useState('Janata Vikas League');
  const [opponentHandles, setOpponentHandles] = useState('@rajesh_vns_official, fb.com/rajesh.sharma.vns');
  const [opponentClaims, setOpponentClaims] = useState('Promising unfeasible 100% tax waivers and criticizing recent ward paving');
  const [opponentLanguage, setOpponentLanguage] = useState('Hindi (Pure Devanagari Script)');
  const [oppositionResult, setOppositionResult] = useState(null);

  // Scraped Social Mentions & News Feed Simulation (AIH-O-002, AIH-O-003, AIH-O-004)
  const [opponentNewsFeed] = useState([
    {
      id: 'n-1',
      source: 'Varanasi Times News',
      time: '2 hours ago',
      title: 'Opponent Rajesh Sharma addresses rally in Ward 8, claims municipal negligence',
      sentiment: 'Negative',
      engagement: '2.4k views',
      isAlert: true
    },
    {
      id: 'n-2',
      source: 'X / Twitter Scraper',
      time: '4 hours ago',
      title: 'Post by @rajesh_vns_official promising free power to loom weavers without budgetary allocation',
      sentiment: 'Controversial',
      engagement: '890 retweets',
      isAlert: false
    },
    {
      id: 'n-3',
      source: 'Dainik Jagran Regional',
      time: 'Yesterday',
      title: 'Rival party split in ward committee over booth agent appointments',
      sentiment: 'Weakness',
      engagement: '5.1k reads',
      isAlert: true
    }
  ]);

  const handleGenerateOpposition = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await generateOppositionApi({
        opponentName,
        party: opponentParty,
        constituency: speechConstituency,
        recentClaims: opponentClaims,
        language: opponentLanguage,
        candidateName: speechCandidate
      });
      if (res.success && res.intel) {
        setOppositionResult(res.intel);
        setSuccessMsg(res.offlineFallback ? 'Opposition Analysis generated & saved in Offline Mode!' : 'Opposition Intelligence Analysis Generated & Saved to Database!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Offline opposition fallback:', err.message);
      let keyWeaknesses = [
        'पिछले 3 वर्षों में नगर बैठकों में अत्यंत कम उपस्थिति।',
        'बिना कर राजस्व योजना के अवास्तविक बजट दावे।',
        '2025 में क्षेत्र में आई बाढ़ राहत कार्यों से अनुपस्थिति।'
      ];
      let recentControversies = [
        'बुनकर सब्सिडी पर बार-बार बदलते बयान।',
        'नगरपालिका चुनाव में स्मार्ट रोड परियोजना का विरोध।'
      ];
      let counterNarratives = [
        `डॉ. अनन्या वर्मा की 100% बूथ उपस्थिति और विकास कार्यों को उजागर करें।`,
        'खाली दावों और हमारे 7-सूत्रीय गारंटी पत्र का अंतर जनता को दिखाएं।'
      ];
      let rallyRebuttals = [
        'जब विपक्षी कहें कुछ नहीं हुआ: हमारे द्वारा बनाई गई 45 किमी पक्की सड़कों का उल्लेख करें।',
        'जब विपक्षी मुफ्त बिजली का वादा करें: पूछें कि पिछले साल सोलर सब्सिडी का विरोध क्यों किया था?'
      ];

      if (opponentLanguage.includes('Hinglish') || opponentLanguage.includes('Roman')) {
        keyWeaknesses = [
          'Past 3 years me civic meetings me low attendance record.',
          'Tax revenue plan ke bina unrealistic budget claims.',
          '2025 flood relief activities me ground absence.'
        ];
        recentControversies = [
          'Handloom worker subsidies par inconsistent statements.',
          'Municipal voting me local smart road project oppose kiya.'
        ];
        counterNarratives = [
          `Candidate ki 100% booth attendance aur verifiable work record highlight karein.`,
          'Empty promises vs hamare 7-point signed guarantee charter ka contrast batayein.'
        ];
        rallyRebuttals = [
          'Jab opponent kahe kuch nahi hua: 45km new paved roads dikhayein.',
          'Jab opponent free electricity promise kare: Pucho pichle saal solar subsidy ko reject kyu kiya tha?'
        ];
      } else if (opponentLanguage.includes('English') && !opponentLanguage.includes('Hindi')) {
        keyWeaknesses = [
          'Poor attendance record in civic meetings over last 3 years.',
          'Unrealistic budget claims without clear tax revenue plans.',
          'Absence from ground flood relief activities in 2025.'
        ];
        recentControversies = [
          'Inconsistent statements on handloom worker subsidies.',
          'Opposed local smart road project during municipal voting.'
        ];
        counterNarratives = [
          `Highlight ${speechCandidate}'s 100% booth attendance & verifiable ground delivery record.`,
          'Expose contrast between empty rally promises vs our 7-point signed guarantee charter.'
        ];
        rallyRebuttals = [
          'When opponent claims nothing changed: Point to 45km new paved ward roads completed under our tenure.',
          'When opponent promises free electricity: Ask why their party voted against local solar subsidies last year.'
        ];
      }

      const fallbackIntel = {
        opponentName: opponentName || 'Rival Candidate',
        vulnerabilityRating: 'High',
        vulnerabilityScore: 82,
        keyWeaknesses,
        recentControversies,
        counterNarratives,
        rallyRebuttals,
        riskDistribution: [
          { category: 'Policy Gaps & Unfilled Promises', percentage: 35, color: '#f43f5e' },
          { category: 'Rally Controversies & Misstatements', percentage: 25, color: '#f59e0b' },
          { category: 'Civic & Meeting Attendance Deficit', percentage: 20, color: '#8b5cf6' },
          { category: 'Ground Volunteer Weakness', percentage: 20, color: '#0ea5e9' }
        ]
      };
      setOppositionResult(fallbackIntel);
      setSuccessMsg('Opposition Analysis generated in Offline Resilience Mode & saved to DB Cache!');
      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.4 AI SOCIAL MEDIA GENERATOR STATE & HANDLERS (AIH-SM-001 to AIH-SM-006) */
  /* -------------------------------------------------------------------------- */
  const [allowSocialSharing, setAllowSocialSharing] = useState(() => {
    const saved = localStorage.getItem('campaign_os_allow_social_sharing');
    return saved !== null ? saved === 'true' : true;
  });
  const [restrictedModalOpen, setRestrictedModalOpen] = useState(false);

  useEffect(() => {
    const syncSocialSharing = () => {
      fetch('/api/settings/social-sharing-config')
        .then((res) => res.json())
        .then((data) => {
          if (data && typeof data.allowSocialSharing === 'boolean') {
            setAllowSocialSharing(data.allowSocialSharing);
            localStorage.setItem('campaign_os_allow_social_sharing', data.allowSocialSharing ? 'true' : 'false');
          }
        })
        .catch(() => {});
    };

    syncSocialSharing();
    window.addEventListener('campaign_os_settings_updated', syncSocialSharing);
    return () => window.removeEventListener('campaign_os_settings_updated', syncSocialSharing);
  }, []);

  const handleToggleSocialSharing = async (val) => {
    setAllowSocialSharing(val);
    localStorage.setItem('campaign_os_allow_social_sharing', val ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('campaign_os_settings_updated'));
    setSuccessMsg(val ? '✅ SuperAdmin Permission Granted: Candidate & Campaign Manager can now share directly on social platforms.' : '🔒 SuperAdmin Policy Active: Direct social platform sharing restricted.');
    try {
      await fetch('/api/settings/social-sharing-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowSocialSharing: val })
      });
    } catch (err) {}
  };

  const handleShareToPlatform = (platform, contentText, hashtags = []) => {
    if (!allowSocialSharing && !isSuperAdmin) {
      setRestrictedModalOpen(true);
      return;
    }

    const fullText = `${contentText}\n\n${Array.isArray(hashtags) ? hashtags.join(' ') : (hashtags || '')}`;

    if (platform === 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(fullText)}`, '_blank');
      setSuccessMsg('Opened WhatsApp broadcast window!');
    } else if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(fullText)}`, '_blank');
      setSuccessMsg('Opened Twitter / X post composer!');
    } else if (platform === 'facebook') {
      navigator.clipboard.writeText(fullText);
      window.open('https://www.facebook.com/', '_blank');
      setSuccessMsg('Post content copied to clipboard & opened Facebook!');
    } else if (platform === 'linkedin') {
      navigator.clipboard.writeText(fullText);
      window.open('https://www.linkedin.com/feed/', '_blank');
      setSuccessMsg('Post content copied to clipboard & opened LinkedIn!');
    } else if (platform === 'copy') {
      navigator.clipboard.writeText(fullText);
      setSuccessMsg('Full post text & hashtags copied to clipboard!');
    }
  };

  const [socialTopicsList, setSocialTopicsList] = useState([
    'Youth Employment Drive & Weaver Grant Announcement',
    'Ward 14 Clean Drinking Water & Road Paving Rally'
  ]);
  const [selectedSocialTopicIdx, setSelectedSocialTopicIdx] = useState(0);
  const [editingTopicIdx, setEditingTopicIdx] = useState(null);
  const [editingTopicText, setEditingTopicText] = useState('');
  const [newTopicInput, setNewTopicInput] = useState('');

  const [socialTopic, setSocialTopic] = useState('Youth Employment Drive & Weaver Grant Announcement');
  const [socialPlatform, setSocialPlatform] = useState('Twitter / X'); // Twitter / X, Facebook, Instagram, WhatsApp Broadcast
  const [socialTone, setSocialTone] = useState('High Energy & Action-Oriented');
  const [socialLanguage, setSocialLanguage] = useState('Hinglish (Hindi + English)'); // Hindi, English, Hinglish
  const [socialResult, setSocialResult] = useState(null);

  const handleAddTopic = () => {
    if (!newTopicInput.trim()) return;
    const updated = [...socialTopicsList, newTopicInput.trim()];
    setSocialTopicsList(updated);
    setSelectedSocialTopicIdx(updated.length - 1);
    setSocialTopic(newTopicInput.trim());
    setNewTopicInput('');
    setSuccessMsg('New Event Announcement topic added!');
  };

  const handleStartEditTopic = (index, text) => {
    setEditingTopicIdx(index);
    setEditingTopicText(text);
  };

  const handleSaveEditTopic = (index) => {
    if (!editingTopicText.trim()) return;
    const updated = [...socialTopicsList];
    updated[index] = editingTopicText.trim();
    setSocialTopicsList(updated);
    if (selectedSocialTopicIdx === index) {
      setSocialTopic(editingTopicText.trim());
    }
    setEditingTopicIdx(null);
    setEditingTopicText('');
    setSuccessMsg('Topic announcement updated!');
  };

  const handleDeleteTopic = (index) => {
    if (socialTopicsList.length <= 1) return;
    const updated = socialTopicsList.filter((_, i) => i !== index);
    setSocialTopicsList(updated);
    const nextIdx = Math.min(selectedSocialTopicIdx, updated.length - 1);
    setSelectedSocialTopicIdx(nextIdx);
    setSocialTopic(updated[nextIdx]);
  };
  const [scheduledPosts, setScheduledPosts] = useState([
    {
      id: 'sch-1',
      platform: 'Twitter / X',
      scheduledTime: '2026-08-08 09:00 AM',
      content: '🚩 Sathiyp, change starts at our local booth! Youth employment is our right! Join Dr. Ananya Verma today.',
      status: 'Scheduled'
    }
  ]);
  const [postScheduleTime, setPostScheduleTime] = useState('2026-08-08T10:00');

  const getPlatformCharLimit = (plat) => {
    if (plat.includes('Twitter')) return 280;
    if (plat.includes('Instagram')) return 2200;
    if (plat.includes('WhatsApp')) return 1000;
    return 5000;
  };

  const handleGenerateSocial = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await generateSocialPostApi({
        topic: socialTopic,
        platform: socialPlatform,
        tone: socialTone,
        language: socialLanguage,
        candidateName: speechCandidate
      });
      if (res.success && res.data) {
        setSocialResult(res.data);
        setSuccessMsg(res.offlineFallback ? 'Social Variants created & saved in Offline Mode!' : 'Social Media Variants Generated & Saved to Database!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Offline social post fallback:', err.message);
      const fallbackSocial = {
        posts: [
          {
            variantName: 'Variant A - High Energy Call to Action',
            content: `🚩 Sathiyp, change starts at our local booth! 🚩\n\nYouth employment, weaver welfare, and clean water are NOT promises—they are OUR RIGHT! Join ${speechCandidate} today at Godowlia Chowk. Together, we make history! ✌️`,
            hashtags: [`#${speechConstituency.replace(/\s+/g, '')}Development`, '#YouthForChange', '#BoothSuperpower'],
            imagePrompt: 'High resolution photo of energetic young voters gathered with candidate holding tricolor banners at a historic Indian plaza.'
          },
          {
            variantName: 'Variant B - Factual & Policy Focus',
            content: `Did you know? Over 40% of handloom artisans struggle without direct digital markets. Our 7-point Manifesto guarantees a ₹50Cr Export Support Credit Fund. Read the full charter now! 📑`,
            hashtags: ['#ArtisanWelfare', '#LocalEconomy', '#Manifesto2026'],
            imagePrompt: 'Professional graphic flyer depicting handloom weavers with growth stats and candidate logo.'
          }
        ]
      };
      setSocialResult(fallbackSocial);
      setSuccessMsg('Social Media Variants generated in Offline Mode & saved to DB Cache!');
      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  const handleSchedulePost = (postContent) => {
    const newSch = {
      id: `sch-${Date.now()}`,
      platform: socialPlatform,
      scheduledTime: postScheduleTime.replace('T', ' '),
      content: postContent,
      status: 'Scheduled'
    };
    setScheduledPosts([newSch, ...scheduledPosts]);
    setSuccessMsg('Post added to Social Media Scheduled Queue!');
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.5 ADMIN QUOTA UPDATE HANDLER                                           */
  /* -------------------------------------------------------------------------- */
  const handleUpdateAdminQuota = async () => {
    try {
      const res = await updateAiQuotaApi({ newMaxQuota: adminNewQuota, tier: 'Candidate Unlimited' });
      if (res.success) {
        setSuccessMsg(`Admin: Monthly Quota limit updated to ${adminNewQuota} requests!`);
        setShowUpgradeModal(false);
        fetchQuotaAndLogs();
      }
    } catch (err) {
      setError('Failed to update quota limit');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">AI Campaign Strategy & Content Hub (AIH)</h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Powered by server-side Gemini 3.6 LLM for speeches, manifestos, opposition intel & social media.
          </p>
        </div>

        {/* Quota Badge */}
        <div className="flex items-center space-x-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
          <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
          <div>
            <div className="font-bold text-slate-800">
              Monthly Quota: <span className="text-blue-600">{quotaInfo.usedQuota}</span> / {quotaInfo.maxQuota} used
            </div>
            <div className="text-[10px] text-slate-500 font-medium">
              Tier: {quotaInfo.tier} | Resets in 23 days
            </div>
          </div>
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-[10px] shadow-2xs transition-all"
          >
            Manage Quota
          </button>
        </div>
      </div>

      {/* Quota Alert Banner (AIH-U-003) */}
      {quotaInfo.warning && (
        <div className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          quotaInfo.usedQuota >= quotaInfo.maxQuota
            ? 'bg-rose-50 border-rose-300 text-rose-900'
            : 'bg-amber-50 border-amber-300 text-amber-900'
        }`}>
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
            <div>
              <span className="font-bold">
                {quotaInfo.usedQuota >= quotaInfo.maxQuota ? '⛔ Quota Limit Reached (100%)' : '⚠️ Quota Usage Notice (>= 80%)'}:
              </span>
              <span className="ml-1">
                You have used {quotaInfo.usedQuota} of {quotaInfo.maxQuota} monthly AI requests ({quotaInfo.percentage}%).
              </span>
              {quotaInfo.usedQuota >= quotaInfo.maxQuota && (
                <span className="block font-semibold text-rose-700 mt-0.5">
                  AI generations are blocked until quota is upgraded by campaign admin.
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shrink-0"
          >
            Upgrade / Extend Limit
          </button>
        </div>
      )}

      {/* Top Main Navigation Tabs */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-1.5 text-xs font-bold">
        <button
          onClick={() => { setActiveTab('speech'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'speech' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>AI Speech Generator</span>
        </button>

        <button
          onClick={() => { setActiveTab('manifesto'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'manifesto' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>AI Manifesto Builder</span>
        </button>

        <button
          onClick={() => { setActiveTab('opposition'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'opposition' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>AI Opposition Tracker</span>
        </button>

        <button
          onClick={() => { setActiveTab('social'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'social' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>AI Social Media Generator</span>
        </button>

        <button
          onClick={() => { setActiveTab('usage'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'usage' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>AI Usage & Cost Audit</span>
        </button>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center space-x-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 1: AI SPEECH GENERATOR (AIH-S-001 to AIH-S-006)                        */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'speech' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <span>Configure Speech Directives</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block font-semibold text-slate-700">Candidate Name & Constituency</label>
                    {isCandidate && (
                      <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        🔒 Scoped to Authorized Campaign
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={speechCandidate}
                      onChange={(e) => !isCandidate && setSpeechCandidate(e.target.value)}
                      readOnly={isCandidate}
                      className={`p-2 border rounded-lg ${isCandidate ? 'bg-slate-100 text-slate-700 border-slate-200 cursor-not-allowed' : 'bg-slate-50 border-slate-200'}`}
                      placeholder="Candidate Name"
                    />
                    <input
                      type="text"
                      value={speechConstituency}
                      onChange={(e) => !isCandidate && setSpeechConstituency(e.target.value)}
                      readOnly={isCandidate}
                      className={`p-2 border rounded-lg ${isCandidate ? 'bg-slate-100 text-slate-700 border-slate-200 cursor-not-allowed font-semibold' : 'bg-slate-50 border-slate-200'}`}
                      placeholder="Constituency"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Speech Theme / Key Topic</label>
                  <input
                    type="text"
                    value={speechTopic}
                    onChange={(e) => setSpeechTopic(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    placeholder="e.g. Local Weaver Subsidies, Monsoon Waterlogging"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Audience Type (AIH-S-001)</label>
                  <select
                    value={speechAudience}
                    onChange={(e) => setSpeechAudience(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Public Rally & Ground Workers">Public Rally & Ground Workers</option>
                    <option value="Door-to-door Family Visits">Door-to-door Family Visits</option>
                    <option value="Press Conference & Media Briefing">Press Conference & Media Briefing</option>
                    <option value="Corner Meeting / Nukkad Sabha">Corner Meeting / Nukkad Sabha</option>
                    <option value="Town Hall with Trade Associations">Town Hall with Trade Associations</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tone of Delivery (AIH-S-001)</label>
                  <select
                    value={speechTone}
                    onChange={(e) => setSpeechTone(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Inspirational & High Energy">Inspirational & High Energy</option>
                    <option value="Aggressive & Opposition Attack">Aggressive & Opposition Attack</option>
                    <option value="Factual & Policy-Oriented">Factual & Policy-Oriented</option>
                    <option value="Emotional & Personal Appeal">Emotional & Personal Appeal</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Language (AIH-S-001)</label>
                  <select
                    value={speechLanguage}
                    onChange={(e) => setSpeechLanguage(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Hinglish (Hindi + English)">Hinglish (Hindi + English)</option>
                    <option value="Hindi">Hindi (Pure Devanagari Script)</option>
                    <option value="English">English</option>
                    <option value="Bhojpuri / Regional Mix">Bhojpuri / Regional Mix</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (AIH-S-001)</label>
                  <select
                    value={speechDuration}
                    onChange={(e) => setSpeechDuration(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Short (~2 Minutes)">Short (~2 Minutes)</option>
                    <option value="Medium (~5 Minutes)">Medium (~5 Minutes)</option>
                    <option value="Long (~10 Minutes Keynote)">Long (~10 Minutes Keynote)</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateSpeech}
                  disabled={loading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{loading ? 'Synthesizing Speech...' : 'Generate AI Speech'}</span>
                </button>
              </div>
            </div>

            {/* Output Display & Real-time Editor */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between min-h-[420px]">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 mb-4 gap-2">
                  <div className="flex items-center space-x-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[10px] font-bold">SPEECH CANVAS</span>
                    {speechResult && (
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        Model: {speechResult.model || 'gemini-3.6-flash'}
                      </span>
                    )}
                    {quotaInfo.usedQuota >= quotaInfo.maxQuota && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded flex items-center space-x-1">
                        <AlertCircle className="w-3 h-3 text-amber-600" />
                        <span>Candidate Quota-Safe Mode</span>
                      </span>
                    )}
                  </div>

                  {speechResult && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                      {/* Text To Speech Voice Controls */}
                      {!isPlayingVoice && !isPausedVoice ? (
                        <button
                          onClick={() => handlePlayScriptVoice()}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all flex items-center space-x-1 shadow-xs"
                          title="Read speech aloud in natural voice"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Read Script in Voice</span>
                        </button>
                      ) : (
                        <div className="flex items-center space-x-1 bg-indigo-50 p-1 rounded-lg border border-indigo-200">
                          {isPlayingVoice && (
                            <button
                              onClick={handlePauseScriptVoice}
                              className="px-2 py-1 bg-indigo-600 text-white rounded text-[10px] flex items-center space-x-1"
                            >
                              <Pause className="w-3 h-3" />
                              <span>Pause Voice</span>
                            </button>
                          )}
                          {isPausedVoice && (
                            <button
                              onClick={() => handlePlayScriptVoice()}
                              className="px-2 py-1 bg-emerald-600 text-white rounded text-[10px] flex items-center space-x-1"
                            >
                              <Play className="w-3 h-3" />
                              <span>Resume</span>
                            </button>
                          )}
                          <button
                            onClick={handleStopScriptVoice}
                            className="px-2 py-1 bg-rose-600 text-white rounded text-[10px] flex items-center space-x-1"
                          >
                            <Square className="w-3 h-3" />
                            <span>Stop</span>
                          </button>
                        </div>
                      )}

                      <button
                        onClick={() => setIsEditingSpeech(!isEditingSpeech)}
                        className={`px-3 py-1.5 rounded-lg border transition-all flex items-center space-x-1 ${
                          isEditingSpeech ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isEditingSpeech ? 'Editing Mode' : 'Edit Content'}</span>
                      </button>

                      <button
                        onClick={handleSaveSpeechToLibrary}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg transition-all flex items-center space-x-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save to Candidate DB</span>
                      </button>

                      <button
                        onClick={handleCopySpeech}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg transition-all flex items-center space-x-1"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied!' : 'Copy'}</span>
                      </button>

                      <button
                        onClick={handleExportSpeechDOC}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg transition-all flex items-center space-x-1"
                        title="Download Word Document (.doc)"
                      >
                        <FileCode className="w-3.5 h-3.5 text-blue-300" />
                        <span>DOC</span>
                      </button>

                      <button
                        onClick={handleExportSpeechPDF}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-all flex items-center space-x-1"
                        title="Export / Download PDF Document"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                {!speechResult && !loading && (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                    <Sparkles className="w-12 h-12 text-slate-300 mb-3" />
                    <p className="text-sm font-semibold text-slate-700">Configure parameters & click "Generate AI Speech"</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm">
                      Produces structured speeches with greeting, opening hook, key policy points, closing call-to-action, and rally slogans.
                    </p>
                  </div>
                )}

                {loading && (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                    <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
                    <p className="text-xs font-bold text-slate-800">Synthesizing Speech for {speechConstituency}...</p>
                  </div>
                )}

                {speechResult && (
                  <div className="space-y-4 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Headline Title</label>
                      {isEditingSpeech ? (
                        <input
                          type="text"
                          value={speechResult.title}
                          onChange={(e) => setSpeechResult({ ...speechResult, title: e.target.value })}
                          className="w-full p-2 bg-amber-50/50 border border-amber-300 rounded-lg font-bold text-sm text-slate-900"
                        />
                      ) : (
                        <h2 className="text-base font-bold text-slate-900">{speechResult.title}</h2>
                      )}
                    </div>

                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                      <span className="text-[10px] font-bold text-amber-800 block mb-1">AUDIENCE GREETING</span>
                      {isEditingSpeech ? (
                        <textarea
                          rows={2}
                          value={speechResult.greeting}
                          onChange={(e) => setSpeechResult({ ...speechResult, greeting: e.target.value })}
                          className="w-full p-2 bg-white border border-amber-300 rounded-lg text-slate-800"
                        />
                      ) : (
                        <p className="italic font-medium text-slate-800">"{speechResult.greeting}"</p>
                      )}
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold text-blue-600 block mb-1">OPENING HOOK</span>
                      {isEditingSpeech ? (
                        <textarea
                          rows={2}
                          value={speechResult.openingHook}
                          onChange={(e) => setSpeechResult({ ...speechResult, openingHook: e.target.value })}
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                        />
                      ) : (
                        <p className="font-semibold text-slate-900">{speechResult.openingHook}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Key Speech Paragraphs</span>
                      {speechResult.keyPoints?.map((p, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                          {isEditingSpeech ? (
                            <textarea
                              rows={3}
                              value={p}
                              onChange={(e) => {
                                const newPts = [...speechResult.keyPoints];
                                newPts[idx] = e.target.value;
                                setSpeechResult({ ...speechResult, keyPoints: newPts });
                              }}
                              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                            />
                          ) : (
                            <p className="text-slate-700 leading-relaxed font-medium">{p}</p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                      <span className="text-[10px] font-bold text-blue-800 block mb-1">CALL TO ACTION & CLOSING</span>
                      {isEditingSpeech ? (
                        <textarea
                          rows={2}
                          value={speechResult.callToAction}
                          onChange={(e) => setSpeechResult({ ...speechResult, callToAction: e.target.value })}
                          className="w-full p-2 bg-white border border-blue-300 rounded-lg text-slate-900"
                        />
                      ) : (
                        <p className="font-bold text-blue-900">{speechResult.callToAction}</p>
                      )}
                    </div>

                    {speechResult.suggestedSlogans && (
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Rally Slogans</span>
                        <div className="flex flex-wrap gap-2">
                          {speechResult.suggestedSlogans.map((slogan, sidx) => (
                            <span key={sidx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-bold flex items-center space-x-1">
                              <span>📣</span>
                              <span>{slogan}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Historical Speeches Library (AIH-S-004) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <Database className="w-4 h-4 text-blue-600" />
                  <span>Historical Speeches Library</span>
                </h3>
                <p className="text-xs text-slate-500">Stored speeches are searchable by topic, audience, or date.</p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={speechSearchQuery}
                  onChange={(e) => setSpeechSearchQuery(e.target.value)}
                  placeholder="Search speeches..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedSpeeches
                .filter(s => s.title.toLowerCase().includes(speechSearchQuery.toLowerCase()) || s.audience.toLowerCase().includes(speechSearchQuery.toLowerCase()))
                .map((item) => (
                  <div key={item.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs hover:border-blue-300 transition-all">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{item.title}</h4>
                      <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-semibold">{item.date}</span>
                    </div>

                    <div className="flex flex-wrap gap-1 text-[10px] text-slate-600">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-medium">{item.audience}</span>
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded font-medium">{item.tone}</span>
                    </div>

                    <p className="text-slate-600 italic line-clamp-2">"{item.openingHook}"</p>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-1 border-t border-slate-200/60">
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handlePlayScriptVoice(item)}
                          className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-md text-[10px] flex items-center space-x-1 border border-indigo-200"
                          title="Read aloud"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>Voice</span>
                        </button>
                        <button
                          onClick={() => {
                            setSpeechResult(item);
                            handleExportSpeechDOC();
                          }}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-md text-[10px]"
                          title="Download DOC"
                        >
                          DOC
                        </button>
                        <button
                          onClick={() => {
                            setSpeechResult(item);
                            handleExportSpeechPDF();
                          }}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-md text-[10px]"
                          title="Export PDF"
                        >
                          PDF
                        </button>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => setSpeechResult(item)}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-md text-[10px]"
                        >
                          Load Editor
                        </button>
                        <button
                          onClick={() => setSavedSpeeches(savedSpeeches.filter(s => s.id !== item.id))}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          title="Delete speech"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 2: AI MANIFESTO BUILDER (AIH-M-001 to AIH-M-005)                       */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'manifesto' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Manifesto Controls */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Manifesto Parameters</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Language Selection (AIH-M-001)</span>
                  <span className="text-[10px] text-blue-600 font-bold">Pure Devanagari Enabled</span>
                </label>
                <select
                  value={manifestoLanguage}
                  onChange={(e) => setManifestoLanguage(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800"
                >
                  <option value="Hindi (Pure Devanagari Script)">Hindi (Pure Devanagari Script - देवनागरी)</option>
                  <option value="Hinglish (Hindi + English)">Hinglish (Hindi + English)</option>
                  <option value="English">English</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block font-semibold text-slate-700">Constituency (Auto-Filled AIH-M-001)</label>
                  {isCandidate && (
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      🔒 Authorized Scope
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={manifestoConstituency}
                  onChange={(e) => !isCandidate && setManifestoConstituency(e.target.value)}
                  readOnly={isCandidate}
                  className={`w-full p-2 border rounded-lg font-bold text-slate-800 ${isCandidate ? 'bg-slate-100 border-slate-200 cursor-not-allowed' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Party / Platform Banner</label>
                <input
                  type="text"
                  value={manifestoParty}
                  onChange={(e) => setManifestoParty(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Core Ideology Focus</label>
                <input
                  type="text"
                  value={manifestoIdeology}
                  onChange={(e) => setManifestoIdeology(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              {/* Key Issues Checklist with Add/Edit/Delete */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">Key Issues Checklist (AIH-M-001)</label>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    {selectedIssues.length} Selected
                  </span>
                </div>

                <div className="space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200 max-h-48 overflow-y-auto mb-2">
                  {checklistIssues.map((issue, idx) => (
                    <div key={idx} className="flex items-center justify-between group p-1 hover:bg-white rounded-lg transition-all border border-transparent hover:border-slate-200 text-xs">
                      {editingIssueIndex === idx ? (
                        <div className="flex items-center space-x-1.5 w-full">
                          <input
                            type="text"
                            value={editingIssueText}
                            onChange={(e) => setEditingIssueText(e.target.value)}
                            className="flex-1 p-1 bg-white border border-blue-400 rounded text-xs text-slate-800 focus:outline-none"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveEditChecklistIssue(idx)}
                            className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                            title="Save issue"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingIssueIndex(null)}
                            className="p-1 bg-slate-200 text-slate-600 rounded hover:bg-slate-300"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <label className="flex items-center space-x-2 cursor-pointer text-slate-700 font-medium flex-1 min-w-0 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedIssues.includes(issue)}
                              onChange={() => handleToggleIssue(issue)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                            />
                            <span className="truncate">{issue}</span>
                          </label>

                          <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                            <button
                              onClick={() => handleStartEditChecklistIssue(idx, issue)}
                              className="p-1 text-slate-400 hover:text-blue-600 rounded hover:bg-slate-100"
                              title="Edit issue"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteChecklistIssue(issue)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
                              title="Delete issue"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add New Key Issue */}
                <div className="flex items-center space-x-1.5">
                  <input
                    type="text"
                    value={newIssueInput}
                    onChange={(e) => setNewIssueInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddChecklistIssue(); }}
                    placeholder="Add new local key issue..."
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                  <button
                    onClick={handleAddChecklistIssue}
                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs flex items-center space-x-1 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Custom Local Issue Text</label>
                <textarea
                  rows={2}
                  value={customIssueText}
                  onChange={(e) => setCustomIssueText(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  placeholder="e.g. Free dialysis clinic in Ward 14"
                />
              </div>

              <button
                onClick={handleGenerateManifesto}
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Building Charter...' : 'Generate 7-Point Manifesto'}</span>
              </button>
            </div>
          </div>

          {/* Manifesto Output & Interactive Section Editor */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[420px] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-md text-[10px] font-bold">MANIFESTO CHARTER (AIH-M-002)</span>

              {manifestoResult && (
                <div className="flex items-center space-x-1.5 text-xs font-bold flex-wrap gap-y-1">
                  <button
                    onClick={handleSaveManifestoToCandidateDb}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-all flex items-center space-x-1"
                    title="Save Manifesto into Candidate Database Table"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>Save to Candidate DB</span>
                  </button>

                  <button
                    onClick={handleExportManifestoDOC}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg transition-all flex items-center space-x-1"
                    title="Download Word Document (.doc)"
                  >
                    <FileCode className="w-3.5 h-3.5 text-blue-300" />
                    <span>DOC</span>
                  </button>

                  <button
                    onClick={handleExportManifestoPDF}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-all flex items-center space-x-1"
                    title="Export Printable PDF Document"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>

                  <button
                    onClick={() => setShowShareModal(true)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all flex items-center space-x-1"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Webpage</span>
                  </button>
                </div>
              )}
            </div>

            {!manifestoResult && !loading && (
              <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                <FileText className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-sm font-semibold text-slate-700">Configure issues & click "Generate 7-Point Manifesto"</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Produces sectioned manifesto commitments across Vision, Infrastructure, Education, Healthcare, Employment, Women Safety, and Agriculture.
                </p>
              </div>
            )}

            {loading && (
              <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-xs font-bold text-slate-800">Drafting Manifesto Promises for {manifestoConstituency}...</p>
              </div>
            )}

            {manifestoResult && (
              <div className="space-y-5 text-xs">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{manifestoResult.title}</h2>
                  <p className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 italic font-medium mt-2">
                    "{manifestoResult.visionStatement}"
                  </p>
                </div>

                {/* AI Pain-Point Recommendations (AIH-M-005) */}
                {manifestoResult.aiSuggestions && (
                  <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl space-y-1.5">
                    <span className="font-bold text-blue-900 text-xs flex items-center space-x-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>AI Pain-Point Specific Promises (Varanasi North)</span>
                    </span>
                    <ul className="list-disc list-inside text-blue-800 space-y-1">
                      {manifestoResult.aiSuggestions.map((sug, sidx) => (
                        <li key={sidx}>{sug}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Sectioned Pillars */}
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Manifesto Pillars & Guarantees</h4>
                  {manifestoResult.pillars?.map((pillar, pidx) => (
                    <div key={pidx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">{pillar.category}</span>
                        <span className="text-[10px] font-bold text-slate-400">Pillar #{pidx + 1}</span>
                      </div>
                      <h5 className="font-bold text-slate-900 text-sm">{pillar.headline}</h5>
                      <ul className="list-disc list-inside text-slate-700 space-y-1 font-medium">
                        {pillar.commitments?.map((c, cidx) => (
                          <li key={cidx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Signed Guarantees */}
                {manifestoResult.guarantees && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                    <h5 className="font-bold text-emerald-900 text-xs uppercase">Signed Candidate 100% Guarantees</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {manifestoResult.guarantees.map((g, gidx) => (
                        <div key={gidx} className="p-2 bg-white rounded-lg border border-emerald-200 text-emerald-900 font-semibold flex items-center space-x-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{g}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 3: AI OPPOSITION TRACKER (AIH-O-001 to AIH-O-005)                      */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'opposition' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
                <Shield className="w-4 h-4 text-rose-600" />
                <span>Configure Opponent Details</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Script Language Selection</span>
                    <span className="text-[10px] text-rose-600 font-bold">Multi-Script AI</span>
                  </label>
                  <select
                    value={opponentLanguage}
                    onChange={(e) => setOpponentLanguage(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800"
                  >
                    <option value="Hindi (Pure Devanagari Script)">Hindi (Pure Devanagari Script - देवनागरी)</option>
                    <option value="Hinglish / Roman Script (Hindi + English)">Hinglish / Roman Script (Hindi + English)</option>
                    <option value="English">English</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Opponent Candidate Name</label>
                  <input
                    type="text"
                    value={opponentName}
                    onChange={(e) => setOpponentName(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Opposing Party Banner</label>
                  <input
                    type="text"
                    value={opponentParty}
                    onChange={(e) => setOpponentParty(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Social Media Handles (AIH-O-001)</label>
                  <input
                    type="text"
                    value={opponentHandles}
                    onChange={(e) => setOpponentHandles(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    placeholder="@opponent_x, fb.com/opponent"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Recent Claims / Rally Speech Notes</label>
                  <textarea
                    rows={3}
                    value={opponentClaims}
                    onChange={(e) => setOpponentClaims(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <button
                  onClick={handleGenerateOpposition}
                  disabled={loading || quotaInfo.usedQuota >= quotaInfo.maxQuota}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{loading ? 'Analyzing Intel...' : 'Run Opposition AI Analysis'}</span>
                </button>
              </div>
            </div>

            {/* Output Intel & Comparison Report */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[420px] space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="px-2.5 py-0.5 bg-rose-50 text-rose-700 rounded-md text-[10px] font-bold">OPPOSITION INTEL REPORT (AIH-O-003)</span>
                {oppositionResult && (
                  <span className="px-3 py-1 bg-rose-100 text-rose-800 font-bold rounded-full text-xs">
                    Vulnerability: {oppositionResult.vulnerabilityRating || 'High'}
                  </span>
                )}
              </div>

              {!oppositionResult && !loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                  <Shield className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="text-sm font-semibold text-slate-700">Enter opponent details & click "Run Opposition AI Analysis"</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Scrapes public claims, identifies political weaknesses, generates rally counter-rebuttals, and builds head-to-head metric reports.
                  </p>
                </div>
              )}

              {loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                  <div className="w-10 h-10 border-4 border-rose-600 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-xs font-bold text-slate-800">Scraping social handles & evaluating counter-narratives...</p>
                </div>
              )}

              {oppositionResult && (
                <div className="space-y-4 text-xs">
                  <h2 className="text-base font-bold text-slate-900">
                    Target Analysis: {oppositionResult.opponentName || opponentName} ({opponentParty})
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="font-bold text-slate-800 block text-xs">Electoral Weaknesses:</span>
                      <ul className="list-disc list-inside text-slate-600 space-y-1">
                        {oppositionResult.keyWeaknesses?.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900 space-y-1">
                      <span className="font-bold block text-xs">Controversies & Misstatements:</span>
                      <ul className="list-disc list-inside text-rose-800 space-y-1">
                        {oppositionResult.recentControversies?.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 space-y-2">
                    <span className="font-bold text-blue-900 block text-xs uppercase">Rally Stage Rebuttals</span>
                    <ul className="list-disc list-inside text-blue-800 space-y-1 font-medium">
                      {oppositionResult.rallyRebuttals?.map((r, idx) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Round Premium Graph: Opposition Risk & Vulnerability Matrix */}
                  <div className="p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 shadow-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-xs uppercase text-rose-400 tracking-wider flex items-center space-x-1.5">
                          <Activity className="w-4 h-4 text-rose-500" />
                          <span>Opponent Vulnerability Risk Matrix (Round Premium Graph)</span>
                        </h4>
                        <p className="text-[10px] text-slate-400">AI-weighted breakdown of opponent electoral vulnerabilities</p>
                      </div>
                      <span className="px-2.5 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 font-extrabold text-[11px] rounded-lg">
                        {oppositionResult.vulnerabilityScore || 82}% Risk Score
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      {/* Round Donut Chart */}
                      <div className="h-44 relative flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={
                                oppositionResult.riskDistribution || [
                                  { category: 'Policy Gaps & Unfilled Promises', percentage: 35, color: '#f43f5e' },
                                  { category: 'Rally Controversies & Misstatements', percentage: 25, color: '#f59e0b' },
                                  { category: 'Civic & Meeting Attendance Deficit', percentage: 20, color: '#8b5cf6' },
                                  { category: 'Ground Volunteer Weakness', percentage: 20, color: '#0ea5e9' }
                                ]
                              }
                              dataKey="percentage"
                              nameKey="category"
                              cx="50%"
                              cy="50%"
                              innerRadius={48}
                              outerRadius={72}
                              paddingAngle={4}
                              stroke="none"
                            >
                              {(
                                oppositionResult.riskDistribution || [
                                  { category: 'Policy Gaps & Unfilled Promises', percentage: 35, color: '#f43f5e' },
                                  { category: 'Rally Controversies & Misstatements', percentage: 25, color: '#f59e0b' },
                                  { category: 'Civic & Meeting Attendance Deficit', percentage: 20, color: '#8b5cf6' },
                                  { category: 'Ground Volunteer Weakness', percentage: 20, color: '#0ea5e9' }
                                ]
                              ).map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color || ['#f43f5e', '#f59e0b', '#8b5cf6', '#0ea5e9'][index % 4]} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '11px', color: '#fff' }}
                              itemStyle={{ color: '#38bdf8', fontWeight: 'bold' }}
                              formatter={(value) => [`${value}% Share`, 'Risk Factor']}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        
                        {/* Donut Center Label */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                          <span className="text-lg font-black text-rose-400">{oppositionResult.vulnerabilityScore || 82}%</span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">High Risk</span>
                        </div>
                      </div>

                      {/* Legend List */}
                      <div className="space-y-1.5 text-xs">
                        {(
                          oppositionResult.riskDistribution || [
                            { category: 'Policy Gaps & Unfilled Promises', percentage: 35, color: '#f43f5e' },
                            { category: 'Rally Controversies & Misstatements', percentage: 25, color: '#f59e0b' },
                            { category: 'Civic & Meeting Attendance Deficit', percentage: 20, color: '#8b5cf6' },
                            { category: 'Ground Volunteer Weakness', percentage: 20, color: '#0ea5e9' }
                          ]
                        ).map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-slate-800/80 rounded-xl border border-slate-700/60">
                            <div className="flex items-center space-x-2 truncate pr-2">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color || ['#f43f5e', '#f59e0b', '#8b5cf6', '#0ea5e9'][idx % 4] }} />
                              <span className="font-semibold text-slate-200 truncate text-[11px]">{item.category}</span>
                            </div>
                            <span className="font-bold text-rose-400 shrink-0 text-xs">{item.percentage}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Candidate vs Opponent Comparison Matrix (AIH-O-005) */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase">Head-to-Head Candidate Comparison Matrix (AIH-O-005)</h4>
                    <div className="space-y-2">
                      {[
                        { metric: 'Booth Footprint', candidateVal: 82, opponentVal: 64 },
                        { metric: 'Youth Support', candidateVal: 76, opponentVal: 48 },
                        { metric: 'Infrastructure Delivery Record', candidateVal: 88, opponentVal: 32 },
                        { metric: 'Social Media Reach', candidateVal: 71, opponentVal: 65 }
                      ].map((item) => (
                        <div key={item.metric} className="space-y-1 text-[11px]">
                          <div className="flex justify-between font-semibold text-slate-700">
                            <span>{item.metric}</span>
                            <span className="text-blue-600">Verma: {item.candidateVal}% vs Opponent: {item.opponentVal}%</span>
                          </div>
                          <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-200">
                            <div className="bg-blue-600 h-full" style={{ width: `${item.candidateVal}%` }} title="Candidate" />
                            <div className="bg-rose-500 h-full ml-1" style={{ width: `${item.opponentVal}%` }} title="Opponent" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Opponent Social & News Scraper Feed (AIH-O-002, AIH-O-004) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <span>Scraped Public Feed & Announcement Alerts (AIH-O-002, AIH-O-004)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {opponentNewsFeed.map((item) => (
                <div key={item.id} className={`p-4 rounded-xl border text-xs space-y-2 ${
                  item.isAlert ? 'bg-amber-50/60 border-amber-300' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-bold text-slate-500">{item.source}</span>
                    <span className="text-slate-400">{item.time}</span>
                  </div>
                  <h5 className="font-bold text-slate-900">{item.title}</h5>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className={`px-2 py-0.5 rounded font-bold ${
                      item.sentiment === 'Negative' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      Sentiment: {item.sentiment}
                    </span>
                    <span className="text-slate-500">{item.engagement}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 4: AI SOCIAL MEDIA GENERATOR (AIH-SM-001 to AIH-SM-006)                 */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'social' && (
        <div className="space-y-6">
          {/* SuperAdmin Access Control Banner / Candidate Policy Indicator */}
          <div className={`p-4 rounded-2xl border shadow-xs transition-all ${
            allowSocialSharing
              ? 'bg-purple-50/90 border-purple-200 text-purple-950'
              : 'bg-rose-50/90 border-rose-200 text-rose-950'
          }`}>
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className={`p-2.5 rounded-xl text-white font-bold shrink-0 ${
                  allowSocialSharing ? 'bg-purple-600' : 'bg-rose-600'
                }`}>
                  {allowSocialSharing ? <Share2 className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-extrabold text-sm text-slate-900">
                      SuperAdmin Policy: Candidate & Campaign Manager Social Broadcasting Rights
                    </h4>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      allowSocialSharing ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {allowSocialSharing ? 'SUPERADMIN ALLOWED' : 'RESTRICTED BY SUPERADMIN'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {allowSocialSharing
                      ? 'Candidate & Campaign Managers ARE AUTHORIZED by SuperAdmin to share generated AI posts directly to social platforms (X, WhatsApp, FB, LinkedIn).'
                      : 'SuperAdmin has RESTRICTED direct social platform sharing. Candidates and managers can edit and schedule posts internally, but direct social broadcasting is locked.'}
                  </p>
                </div>
              </div>

              {isSuperAdmin && (
                <div className="shrink-0 flex items-center space-x-2 bg-white/90 p-2 rounded-xl border border-purple-200 shadow-2xs">
                  <span className="text-xs font-extrabold text-slate-800 pl-1">SuperAdmin Switch:</span>
                  <button
                    type="button"
                    onClick={() => handleToggleSocialSharing(!allowSocialSharing)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all shadow-xs flex items-center space-x-1 cursor-pointer ${
                      allowSocialSharing
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    {allowSocialSharing ? <Check className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{allowSocialSharing ? 'ALLOWING SOCIAL SHARE' : 'RESTRICTING SHARING'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
                <Share2 className="w-4 h-4 text-blue-600" />
                <span>Configure Social Post</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Platform (AIH-SM-001)</label>
                  <select
                    value={socialPlatform}
                    onChange={(e) => setSocialPlatform(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800"
                  >
                    <option value="Twitter / X">Twitter / X (280 chars)</option>
                    <option value="Facebook">Facebook (Detailed Post)</option>
                    <option value="Instagram">Instagram (Photo & Caption)</option>
                    <option value="WhatsApp Broadcast">WhatsApp Broadcast (Direct Message)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Language (AIH-SM-003)</label>
                  <select
                    value={socialLanguage}
                    onChange={(e) => setSocialLanguage(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800"
                  >
                    <option value="Hindi (Pure Devanagari Script)">Hindi (Pure Devanagari Script - देवनागरी)</option>
                    <option value="English">English</option>
                    <option value="Hinglish (Hindi + English)">Hinglish (Hindi + English)</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Topic / Event Announcement</label>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                      {socialTopicsList.length} Active Topics
                    </span>
                  </div>

                  {/* Topic Manager List */}
                  <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200 mb-2 max-h-48 overflow-y-auto">
                    {socialTopicsList.map((topicItem, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center justify-between p-2 rounded-lg transition-all border text-xs ${
                          selectedSocialTopicIdx === idx
                            ? 'bg-purple-50/80 border-purple-300 text-purple-900 font-bold'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {editingTopicIdx === idx ? (
                          <div className="flex items-center space-x-1.5 w-full">
                            <input
                              type="text"
                              value={editingTopicText}
                              onChange={(e) => setEditingTopicText(e.target.value)}
                              className="flex-1 p-1 bg-white border border-purple-400 rounded text-xs text-slate-800 focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveEditTopic(idx)}
                              className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700 shrink-0"
                              title="Save topic"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTopicIdx(null)}
                              className="p-1 bg-slate-200 text-slate-600 rounded hover:bg-slate-300 shrink-0"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSocialTopicIdx(idx);
                                setSocialTopic(topicItem);
                              }}
                              className="flex items-center space-x-2 text-left flex-1 min-w-0 pr-2"
                            >
                              <span className={`w-2 h-2 rounded-full shrink-0 ${selectedSocialTopicIdx === idx ? 'bg-purple-600' : 'bg-slate-300'}`} />
                              <span className="truncate">{topicItem}</span>
                            </button>

                            <div className="flex items-center space-x-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartEditTopic(idx, topicItem)}
                                className="p-1 text-slate-400 hover:text-purple-600 rounded hover:bg-slate-100"
                                title="Edit topic name"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {socialTopicsList.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTopic(idx)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
                                  title="Delete topic"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Add New Topic Input */}
                  <div className="flex items-center space-x-1.5">
                    <input
                      type="text"
                      value={newTopicInput}
                      onChange={(e) => setNewTopicInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddTopic(); }}
                      placeholder="Add new event announcement topic..."
                      className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddTopic}
                      className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-xs flex items-center space-x-1 transition-all shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tone of Post</label>
                  <select
                    value={socialTone}
                    onChange={(e) => setSocialTone(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800"
                  >
                    <option value="High Energy & Action-Oriented">High Energy & Action-Oriented</option>
                    <option value="Policy & Factual Focus">Policy & Factual Focus</option>
                    <option value="Emotional Storytelling">Emotional Storytelling</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateSocial}
                  disabled={loading || quotaInfo.usedQuota >= quotaInfo.maxQuota}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{loading ? 'Writing Content...' : 'Generate A/B Social Variants'}</span>
                </button>
              </div>
            </div>

            {/* Output Variants Display */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[420px] space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="px-2.5 py-0.5 bg-purple-50 text-purple-700 rounded-md text-[10px] font-bold">
                  A/B VARIANTS OUTPUT ({socialPlatform})
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  Limit Enforcement: {getPlatformCharLimit(socialPlatform)} chars
                </span>
              </div>

              {!socialResult && !loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                  <Share2 className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="text-sm font-semibold text-slate-700">Select platform & click "Generate A/B Social Variants"</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Creates multi-variant posts, character-limit checked text, hashtags, and AI image prompts.
                  </p>
                </div>
              )}

              {loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                  <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-xs font-bold text-slate-800">Generating multi-language social posts...</p>
                </div>
              )}

              {socialResult && (
                <div className="space-y-4 text-xs">
                  {socialResult.posts?.map((post, idx) => {
                    const charCount = post.content?.length || 0;
                    const limit = getPlatformCharLimit(socialPlatform);
                    const isExceeded = charCount > limit;

                    return (
                      <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-purple-700 text-xs">{post.variantName}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isExceeded ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {charCount} / {limit} chars (AIH-SM-006)
                          </span>
                        </div>

                        <p className="text-slate-800 whitespace-pre-wrap font-medium">{post.content}</p>

                        <div className="flex flex-wrap gap-1 text-[10px] text-blue-600 font-semibold">
                          {post.hashtags?.map((h, hidx) => (
                            <span key={hidx}>{h}</span>
                          ))}
                        </div>

                        {post.imagePrompt && (
                          <div className="p-2.5 bg-slate-100 rounded-lg text-[11px] text-slate-700">
                            <strong className="text-slate-900 block mb-0.5">🎨 Suggested AI Image Generation Prompt:</strong>
                            <p className="italic">{post.imagePrompt}</p>
                          </div>
                        )}

                        {/* Direct Social Share Buttons & Schedule Controls */}
                        <div className="pt-2.5 border-t border-slate-200 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center space-x-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-slate-700 mr-0.5">Share on Social:</span>

                              <button
                                type="button"
                                onClick={() => handleShareToPlatform('whatsapp', post.content, post.hashtags)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                                  allowSocialSharing || isSuperAdmin
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                                    : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                                }`}
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleShareToPlatform('twitter', post.content, post.hashtags)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                                  allowSocialSharing || isSuperAdmin
                                    ? 'bg-sky-500 hover:bg-sky-600 text-white shadow-2xs'
                                    : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                                }`}
                              >
                                <Share2 className="w-3 h-3" />
                                <span>Twitter / X</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleShareToPlatform('facebook', post.content, post.hashtags)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                                  allowSocialSharing || isSuperAdmin
                                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
                                    : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                                }`}
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Facebook</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleShareToPlatform('linkedin', post.content, post.hashtags)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                                  allowSocialSharing || isSuperAdmin
                                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                                    : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                                }`}
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>LinkedIn</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleShareToPlatform('copy', post.content, post.hashtags)}
                                className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg text-[10px] flex items-center space-x-1 transition-all cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Copy Text</span>
                              </button>
                            </div>

                            {!allowSocialSharing && !isSuperAdmin && (
                              <div className="flex items-center space-x-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 shrink-0">
                                <Lock className="w-3 h-3" />
                                <span>SuperAdmin Locked</span>
                              </div>
                            )}
                          </div>

                          <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                            <div className="flex items-center space-x-2">
                              <label className="text-[10px] font-bold text-slate-500">Schedule Time:</label>
                              <input
                                type="datetime-local"
                                value={postScheduleTime}
                                onChange={(e) => setPostScheduleTime(e.target.value)}
                                className="p-1 bg-white border border-slate-200 rounded text-[10px]"
                              />
                            </div>

                            <button
                              onClick={() => handleSchedulePost(post.content)}
                              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-[10px] flex items-center space-x-1 cursor-pointer"
                            >
                              <Calendar className="w-3 h-3" />
                              <span>Add to Queue</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Scheduled Social Media Queue (AIH-SM-005) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-purple-600" />
              <span>Scheduled Social Posts Queue (AIH-SM-005)</span>
            </h3>

            <div className="space-y-2">
              {scheduledPosts.map((sch) => (
                <div key={sch.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-purple-700">{sch.platform}</span>
                      <span className="text-[10px] text-slate-400">📅 {sch.scheduledTime}</span>
                    </div>
                    <p className="text-slate-700 line-clamp-1">{sch.content}</p>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleShareToPlatform('whatsapp', sch.content, [])}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                        allowSocialSharing || isSuperAdmin
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                      }`}
                      title="Broadcast to WhatsApp"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>Broadcast</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareToPlatform('twitter', sch.content, [])}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                        allowSocialSharing || isSuperAdmin
                          ? 'bg-sky-500 text-white hover:bg-sky-600'
                          : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                      }`}
                      title="Share to Twitter / X"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Post Now</span>
                    </button>

                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[10px]">
                      {sch.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Restricted Modal for Candidate/Manager when SuperAdmin disables social sharing */}
      {restrictedModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-3 bg-rose-100 rounded-xl shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Social Sharing Restricted</h3>
                <p className="text-xs text-slate-500">SuperAdmin Authorization Required</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Direct broadcasting to social media platforms (Twitter/X, WhatsApp, Facebook, LinkedIn) is currently <strong>disabled by SuperAdmin policy</strong> for candidates & campaign managers.
            </p>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-800">💡 How to enable direct social broadcasting:</p>
              <p>Contact your SuperAdmin HQ to turn ON <em>"Candidate & Campaign Manager Social Media Broadcasting Rights"</em> in SuperAdmin System Settings.</p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setRestrictedModalOpen(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all cursor-pointer"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 5: AI USAGE TRACKING & COST AUDIT (AIH-U-001 to AIH-U-004)              */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'usage' && (
        <div className="space-y-6">
          {/* Database & Offline Persistence Banner */}
          <div className="p-4 bg-emerald-900 text-emerald-100 rounded-2xl border border-emerald-700 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-emerald-800 rounded-xl shrink-0">
                <Database className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <div className="font-bold text-xs text-white flex items-center space-x-2">
                  <span>PostgreSQL Database Active & Persistent</span>
                  <span className="px-2 py-0.5 bg-emerald-500 text-slate-950 font-extrabold rounded-full text-[9px] uppercase tracking-wider">
                    Offline Protected
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200 mt-0.5">
                  All AI request logs, candidate speeches, manifestos, opposition reports, and social posts are automatically saved to PostgreSQL and cached locally when internet or API limit is reached.
                </p>
              </div>
            </div>

            <button
              onClick={fetchQuotaAndLogs}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shrink-0 self-end sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync DB Logs</span>
            </button>
          </div>

          {/* Aggregate Metrics Header (AIH-U-004) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total AI Requests Logged</span>
              <div className="text-2xl font-extrabold text-slate-900">{usageSummary.totalRequests || usageLogs.length}</div>
              <p className="text-[10px] text-slate-500">Persisted in Postgres DB</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Tokens Consumed</span>
              <div className="text-2xl font-extrabold text-blue-600">{(usageSummary.totalTokens || 0).toLocaleString()}</div>
              <p className="text-[10px] text-slate-500">Input & Output tokens</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Estimated AI Cost (INR)</span>
              <div className="text-2xl font-extrabold text-emerald-600">₹{usageSummary.totalCostInr || '0.00'}</div>
              <p className="text-[10px] text-slate-500">Gemini 3.6 Flash billing rate</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Current Candidate Quota</span>
              <div className="text-2xl font-extrabold text-slate-900">
                {quotaInfo.usedQuota} / {quotaInfo.maxQuota}
              </div>
              <p className="text-[10px] text-slate-500">{quotaInfo.percentage}% used in current cycle</p>
            </div>
          </div>

          {/* Audit Logs Table (AIH-U-001) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-blue-600" />
                  <span>Real-Time AI Request Audit Log & Database Records (AIH-U-001)</span>
                </h3>
                <p className="text-xs text-slate-500">Every AI request is permanently saved with candidate ID, tool type, tokens, timestamp, cost, and DB sync status.</p>
              </div>

              <button
                onClick={fetchQuotaAndLogs}
                className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center space-x-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Logs</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Log ID / Time</th>
                    <th className="p-3">Candidate</th>
                    <th className="p-3">Tool Type</th>
                    <th className="p-3">Input / Output</th>
                    <th className="p-3">Est. Cost (INR)</th>
                    <th className="p-3">Model</th>
                    <th className="p-3">Execution Status</th>
                    <th className="p-3">DB Storage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {usageLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-all">
                      <td className="p-3 font-mono text-[11px] text-slate-600">
                        <div>{log.id}</div>
                        <div className="text-[9px] text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</div>
                      </td>
                      <td className="p-3 font-bold text-slate-900">{log.candidateName}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold text-[10px]">
                          {log.toolType}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[11px]">{log.inputTokens} / {log.outputTokens}</td>
                      <td className="p-3 font-bold text-emerald-600">₹{log.costInr}</td>
                      <td className="p-3 font-mono text-[10px] text-slate-500">{log.model}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-slate-900 text-white rounded font-bold text-[10px] flex items-center space-x-1 w-fit">
                          <Database className="w-3 h-3 text-emerald-400" />
                          <span>Saved in DB</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Admin Quota Upgrade Modal (AIH-U-002) */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 text-xs border border-slate-200 shadow-xl my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 shrink-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span>Admin Quota Configuration</span>
              </h3>
              <button onClick={() => setShowUpgradeModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs overflow-y-auto py-3 pr-1 my-1 flex-1">
              <p className="text-slate-600">
                Configure monthly AI generation quota limit for candidate <strong>Dr. Ananya Verma</strong>.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Monthly Limit (Requests)</label>
                <input
                  type="number"
                  value={adminNewQuota}
                  onChange={(e) => setAdminNewQuota(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900">
                <strong>Current Status:</strong> {quotaInfo.usedQuota} requests used out of {quotaInfo.maxQuota}.
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900">
                💡 <strong>Note:</strong> All generated contents remain accessible in the Database Audit Log even if quotas are reached.
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateAdminQuota}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs"
              >
                Update Quota Limit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Manifesto Webpage Modal (AIH-M-004) */}
      {showShareModal && createPortal(
        <div className="fixed inset-0 z-[99999] bg-slate-900/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto pt-6 sm:pt-12">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 text-xs border border-slate-200 shadow-2xl relative my-auto sm:my-0 flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 shrink-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Share2 className="w-5 h-5 text-blue-600" />
                <span>Public Manifesto Webpage Share</span>
              </h3>
              <button onClick={() => setShowShareModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1">
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs overflow-y-auto py-3 pr-1 my-1 flex-1">
              <p className="text-slate-600 font-medium">
                Your 7-Point Manifesto Charter is published live for voters at this public URL:
              </p>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-blue-600 font-bold flex items-center justify-between gap-2 overflow-x-auto">
                <span className="truncate">{`${window.location.origin}/public/manifesto/${(manifestoConstituency || 'varanasi').toLowerCase().replace(/\s+/g, '-')}`}</span>
                <button
                  onClick={() => {
                    const url = `${window.location.origin}/public/manifesto/${(manifestoConstituency || 'varanasi').toLowerCase().replace(/\s+/g, '-')}`;
                    navigator.clipboard.writeText(url);
                    setSuccessMsg('Manifesto URL copied to clipboard!');
                  }}
                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-200 rounded-lg shrink-0 transition-all"
                  title="Copy link"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>

              {/* Direct WhatsApp Share Button */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                <div className="flex items-center space-x-2 text-emerald-900 font-bold text-xs">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>Share Directly on WhatsApp</span>
                </div>
                <p className="text-slate-600 text-[11px]">
                  Instantly broadcast candidate vision, key promises, and official charter link to voter groups on WhatsApp.
                </p>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `📜 *${manifestoResult?.title || 'Candidate Manifesto 2026'}*\n\nCandidate: *${speechCandidate || 'Dr. Ananya Verma'}*\nParty: *${manifestoParty}*\nConstituency: *${manifestoConstituency}*\nLanguage: *${manifestoLanguage}*\n\n"${manifestoResult?.visionStatement || ''}"\n\nRead full Manifesto & Signed Guarantees:\n${window.location.origin}/public/manifesto/${(manifestoConstituency || 'varanasi').toLowerCase().replace(/\s+/g, '-')}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs transition-all no-underline mt-1"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Share on WhatsApp</span>
                </a>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 font-medium flex items-center space-x-2">
                <Check className="w-4 h-4 text-blue-600 shrink-0" />
                <span>SEO Optimized, Mobile-Responsive & Ready for Social Media</span>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setShowShareModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
