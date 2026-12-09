import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileText,
  IndianRupee,
  Loader2,
  Megaphone,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { useCrm } from '../../../context/CrmContext';
import {
  SelfServiceDemoScreen,
  SelfServiceRequestType,
  TirupatiLocality,
} from '../../../types/crm';
import { TIRUPATI_LOCALITIES } from '../../../services/crmUtils';

interface ChatBubble {
  id: string;
  sender: 'guide' | 'visitor';
  textEn: string;
  textTe?: string;
  screenNote?: string;
}

const SCREEN_TABS: Array<{
  id: SelfServiceDemoScreen;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: Building2 },
  { id: 'ledger', label: 'Money Ledger', icon: IndianRupee },
  { id: 'notices', label: 'Notices & Polls', icon: Megaphone },
  { id: 'complaints', label: 'Complaints', icon: Wrench },
  { id: 'documents', label: 'Documents', icon: FileText },
];

const OPENING_MESSAGE_EN =
  'Welcome to Ivakus. How does your apartment currently manage communication, maintenance and day-to-day activities?';
const OPENING_MESSAGE_TE =
  'ఇవాకుస్ (Ivakus) కు స్వాగతం. మీ అపార్ట్‌మెంట్‌లో ప్రస్తుతం కమ్యూనికేషన్, మెయింటెనెన్స్ మరియు రోజువారీ విషయాలను ఎలా నిర్వహిస్తున్నారు?';

const DETERMINISTIC_DEMO_FALLBACK = (
  msg: string
): {
  replyEn: string;
  replyTe: string;
  recommendedScreen: SelfServiceDemoScreen;
  screenHighlightNote: string;
  suggestedQuickReplies: string[];
  suggestConversionCta: boolean;
} => {
  const lower = msg.toLowerCase();
  if (lower.includes('money') || lower.includes('ledger') || lower.includes('upi') || lower.includes('maint')) {
    return {
      replyEn:
        'In Ivakus Money Ledger, residents upload their monthly UPI screenshot directly against their flat. The Treasurer verifies and approves it with one tap, generating clear receipts and an Excel-ready export without exposing private flat payments publicly.',
      replyTe:
        'ఇవాకుస్ మనీ లెడ్జర్‌లో నివాసితులు నెలవారీ UPI స్క్రీన్‌షాట్‌ను నేరుగా అప్‌లోడ్ చేయవచ్చు. కోశాధికారి ఒక్క ట్యాప్‌తో ఆమోదిస్తే రసీదు సిద్ధమవుతుంది మరియు ఎక్సెల్ ఎక్స్‌పోర్ట్ కూడా లభిస్తుంది.',
      recommendedScreen: 'ledger',
      screenHighlightNote: 'Try clicking "Approve Receipt" on Sample Flat 204 on the right.',
      suggestedQuickReplies: [
        'How do official notices & voting work?',
        'How do residents raise maintenance complaints?',
        'We want a live demo for our apartment',
      ],
      suggestConversionCta: false,
    };
  }
  if (lower.includes('notice') || lower.includes('poll') || lower.includes('vote') || lower.includes('whatsapp')) {
    return {
      replyEn:
        'Committee notices stay in a clean, permanent notice board separated from noisy WhatsApp chat forwards, with optional polls so residents can vote on building decisions without endless scrolling.',
      replyTe:
        'కమిటీ నోటీసులు వాట్సాప్ మెసేజ్‌ల మధ్య తప్పిపోకుండా విడిగా స్పష్టంగా ఉంటాయి. అవసరమైతే ఓటింగ్ పోల్స్ కూడా సులభంగా పెట్టవచ్చు.',
      recommendedScreen: 'notices',
      screenHighlightNote: 'Try casting a sample vote on the Water Tank Cleaning poll.',
      suggestedQuickReplies: [
        'Show Money Ledger & UPI verification',
        'Can senior citizens use it easily?',
        'Book a Physical Demo for our committee',
      ],
      suggestConversionCta: false,
    };
  }
  if (lower.includes('complaint') || lower.includes('lift') || lower.includes('water') || lower.includes('repair')) {
    return {
      replyEn:
        'Residents log water, lift, or common-area maintenance requests in seconds with photo and flat reference, while committee members track Open vs Resolved status cleanly.',
      replyTe:
        'లిఫ్ట్, నీరు లేదా క్లీనింగ్ సమస్యలను నివాసితులు ఫ్లాట్ నంబర్‌తో సెకన్లలో నమోదు చేయవచ్చు; కమిటీ సభ్యులు పరిష్కార స్థితిని సులభంగా చూడగలరు.',
      recommendedScreen: 'complaints',
      screenHighlightNote: 'Try logging a sample complaint in the sandbox panel.',
      suggestedQuickReplies: [
        'Show Documents & Flat Directory',
        'Is Ivakus core app free forever?',
        'Request a callback for our apartment',
      ],
      suggestConversionCta: true,
    };
  }
  if (lower.includes('doc') || lower.includes('audit') || lower.includes('bylaw') || lower.includes('directory')) {
    return {
      replyEn:
        'Important bylaws, annual audit sheets, and committee resolutions sit inside the Documents Vault along with a clean flat directory so new residents never ask the secretary for old PDFs repeatedly.',
      replyTe:
        'బైలాస్, ఆడిట్ షీట్లు మరియు ఫ్లాట్ డైరెక్టరీ అన్నీ డాక్యుమెంట్స్ వాల్ట్‌లో సురక్షితంగా ఉంటాయి.',
      recommendedScreen: 'documents',
      screenHighlightNote: 'Inspect simulated bylaws, audit sheet & sample flat directory.',
      suggestedQuickReplies: [
        'Show Money Ledger & UPI receipts',
        'Schedule a Remote Demo with our Secretary',
      ],
      suggestConversionCta: true,
    };
  }
  return {
    replyEn:
      'Many Tirupati apartments start with WhatsApp groups and paper registers, which makes payment tracking and old notices hard to trace. Ivakus replaces that clutter with a structured, Telugu + English apartment workspace that is free forever for standalone apartments.',
    replyTe:
      'చాలా అపార్ట్‌మెంట్లు వాట్సాప్ గ్రూపులు మరియు పుస్తకాలతో నడుస్తున్నాయి. ఇవాకుస్ తెలుగు మరియు ఇంగ్లీష్‌లో శాశ్వతంగా ఉచితమైన స్పష్టమైన అపార్ట్‌మెంట్ వర్క్‌స్పేస్‌ను అందిస్తుంది.',
    recommendedScreen: 'overview',
    screenHighlightNote: 'Explore simulated Sri Venkateswara Towers (36 flats) workspace.',
    suggestedQuickReplies: [
      'Show Money Ledger & UPI proof approval',
      'How do notices & polls stay separate from WhatsApp?',
      'Can residents log maintenance complaints?',
    ],
    suggestConversionCta: false,
  };
};

export const SelfServiceDemoTab: React.FC = () => {
  const { recordSelfServiceDemoSession, convertSelfServiceDemoToLead } = useCrm();

  const [sessionId] = useState<string>(() => `ssd_live_${Date.now()}`);
  const [language, setLanguage] = useState<'Telugu + English' | 'English' | 'Telugu'>(
    'Telugu + English'
  );
  const [currentScreen, setCurrentScreen] = useState<SelfServiceDemoScreen>('overview');
  const [featuresExplored, setFeaturesExplored] = useState<SelfServiceDemoScreen[]>(['overview']);
  const [questionsAsked, setQuestionsAsked] = useState<string[]>([]);
  const [currentProcess, setCurrentProcess] = useState<string>('');
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      id: 'welcome_1',
      sender: 'guide',
      textEn: OPENING_MESSAGE_EN,
      textTe: OPENING_MESSAGE_TE,
      screenNote: 'Simulated Sample Apartment: Sri Venkateswara Towers · 36 Flats (Tirupati)',
    },
  ]);
  const [quickReplies, setQuickReplies] = useState<string[]>([
    'We use WhatsApp group & notebook register',
    'Show Money Ledger & UPI screenshot approval',
    'How do official notices & voting work?',
  ]);
  const [inputText, setInputText] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [showConversionCta, setShowConversionCta] = useState(false);

  // Simulated Interactive Sandbox Local State (100% Isolated from Production CRM)
  const [sampleLedgerRows, setSampleLedgerRows] = useState([
    { flat: '101', resident: 'Sample Resident A', amount: 1800, status: 'Approved', ref: 'UPI-8821' },
    { flat: '204', resident: 'Sample Resident B', amount: 1800, status: 'Pending Verification', ref: 'UPI-9410' },
    { flat: '302', resident: 'Sample Resident C', amount: 1800, status: 'Due', ref: '—' },
  ]);
  const [samplePollVotes, setSamplePollVotes] = useState<{ yes: number; no: number; voted: boolean }>({
    yes: 19,
    no: 3,
    voted: false,
  });
  const [sampleComplaints, setSampleComplaints] = useState([
    { id: 'c1', flat: '304', title: 'Terrace sump float valve inspection', status: 'In Progress' },
    { id: 'c2', flat: '102', title: 'Staircase LED tube replacement (2nd floor)', status: 'Resolved' },
  ]);
  const [newSampleComplaint, setNewSampleComplaint] = useState('');

  // Conversion Form State
  const [conversionOpen, setConversionOpen] = useState(false);
  const [requestType, setRequestType] = useState<Exclude<SelfServiceRequestType, 'None'>>(
    'Physical Demo'
  );
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorBuilding, setVisitorBuilding] = useState('');
  const [visitorLocality, setVisitorLocality] = useState<TirupatiLocality>('Tiruchanur');
  const [visitorFlats, setVisitorFlats] = useState('32');
  const [preferredSlotNote, setPreferredSlotNote] = useState('');
  const [consentGranted, setConsentGranted] = useState(false);
  const [conversionDoneMsg, setConversionDoneMsg] = useState('');

  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const trackScreenVisit = (screen: SelfServiceDemoScreen) => {
    setCurrentScreen(screen);
    setFeaturesExplored((prev) => (prev.includes(screen) ? prev : [...prev, screen]));
  };

  const speakReply = (textEn: string, textTe?: string) => {
    if (!voiceOutputEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const textToSpeak = language === 'Telugu' && textTe ? textTe : textEn;
    const utter = new SpeechSynthesisUtterance(textToSpeak);
    utter.lang = language === 'Telugu' ? 'te-IN' : 'en-IN';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const sendVisitorMessage = async (rawMsg: string) => {
    const clean = rawMsg.trim();
    if (!clean || busy) return;

    const detectedProcess =
      !currentProcess && (clean.toLowerCase().includes('whatsapp') || clean.toLowerCase().includes('excel') || clean.toLowerCase().includes('register') || clean.toLowerCase().includes('book'))
        ? clean
        : currentProcess;
    if (detectedProcess && detectedProcess !== currentProcess) {
      setCurrentProcess(detectedProcess);
    }

    const nextQuestions = [...questionsAsked, clean];
    setQuestionsAsked(nextQuestions);
    setInputText('');
    setMessages((prev) => [
      ...prev,
      { id: `v_${Date.now()}`, sender: 'visitor', textEn: clean },
    ]);
    setBusy(true);

    try {
      let guide: {
        replyEn: string;
        replyTe: string;
        recommendedScreen: SelfServiceDemoScreen;
        screenHighlightNote: string;
        suggestedQuickReplies: string[];
        suggestConversionCta: boolean;
      };

      const res = await fetch('/api/gemini/interactive-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          languagePreference: language,
          currentScreen,
          currentProcess: detectedProcess || 'Exploring Ivakus',
          historySummary: nextQuestions.slice(-3).join(' | '),
        }),
      });

      if (res.ok) {
        const json = await res.json();
        const g = json.guide || {};
        const validScreens: SelfServiceDemoScreen[] = [
          'overview',
          'ledger',
          'notices',
          'complaints',
          'documents',
        ];
        guide = {
          replyEn: g.replyEn || DETERMINISTIC_DEMO_FALLBACK(clean).replyEn,
          replyTe: g.replyTe || DETERMINISTIC_DEMO_FALLBACK(clean).replyTe,
          recommendedScreen: validScreens.includes(g.recommendedScreen)
            ? g.recommendedScreen
            : 'overview',
          screenHighlightNote: g.screenHighlightNote || 'Explore the simulated sample screen on the right.',
          suggestedQuickReplies:
            Array.isArray(g.suggestedQuickReplies) && g.suggestedQuickReplies.length > 0
              ? g.suggestedQuickReplies
              : ['Show Money Ledger & UPI', 'Book a live demo'],
          suggestConversionCta: Boolean(g.suggestConversionCta),
        };
      } else {
        guide = DETERMINISTIC_DEMO_FALLBACK(clean);
      }

      trackScreenVisit(guide.recommendedScreen);
      setQuickReplies(guide.suggestedQuickReplies);
      if (guide.suggestConversionCta) setShowConversionCta(true);

      setMessages((prev) => [
        ...prev,
        {
          id: `g_${Date.now()}`,
          sender: 'guide',
          textEn: guide.replyEn,
          textTe: guide.replyTe,
          screenNote: guide.screenHighlightNote,
        },
      ]);

      speakReply(guide.replyEn, guide.replyTe);

      recordSelfServiceDemoSession({
        id: sessionId,
        visitorName: visitorName.trim() || 'Website Visitor',
        visitorPhone: visitorPhone.trim() || undefined,
        buildingName: visitorBuilding.trim() || undefined,
        language,
        currentProcess: detectedProcess || 'Self-service exploration',
        featuresExplored: Array.from(new Set([...featuresExplored, guide.recommendedScreen])),
        questionsAsked: nextQuestions,
        outcome: 'Active',
        requestType: 'None',
        consentGranted: false,
        isSimulatedData: true,
      });
    } catch {
      const fb = DETERMINISTIC_DEMO_FALLBACK(clean);
      trackScreenVisit(fb.recommendedScreen);
      setQuickReplies(fb.suggestedQuickReplies);
      setMessages((prev) => [
        ...prev,
        {
          id: `g_${Date.now()}`,
          sender: 'guide',
          textEn: fb.replyEn,
          textTe: fb.replyTe,
          screenNote: fb.screenHighlightNote,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const toggleVoiceInput = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote('Browser voice input is not supported on this device — type below instead.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === 'Telugu' ? 'te-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInputText(transcript);
        void sendVisitorMessage(transcript);
      }
    };
    rec.onerror = () => {
      setVoiceNote('Microphone access cancelled or unavailable.');
      setIsListening(false);
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setVoiceNote('Listening... speak your apartment question.');
    setIsListening(true);
    rec.start();
  };

  const handleResetDemo = () => {
    setMessages([
      {
        id: 'welcome_reset',
        sender: 'guide',
        textEn: OPENING_MESSAGE_EN,
        textTe: OPENING_MESSAGE_TE,
        screenNote: 'Simulated Sample Apartment: Sri Venkateswara Towers · 36 Flats (Tirupati)',
      },
    ]);
    setCurrentScreen('overview');
    setFeaturesExplored(['overview']);
    setQuestionsAsked([]);
    setCurrentProcess('');
    setShowConversionCta(false);
    setConversionDoneMsg('');
  };

  const handleSubmitConversion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim() || !visitorBuilding.trim() || !consentGranted) {
      return;
    }
    const res = convertSelfServiceDemoToLead({
      sessionId,
      visitorName: visitorName.trim(),
      visitorPhone: visitorPhone.trim(),
      buildingName: visitorBuilding.trim(),
      locality: visitorLocality,
      estimatedFlats: Number(visitorFlats) || 30,
      requestType,
      consentGranted,
      preferredSlotNote: preferredSlotNote.trim() || undefined,
      language,
      currentProcess: currentProcess || 'Self-service AI demo',
      featuresExplored,
      questionsAsked,
    });
    if (res) {
      setConversionDoneMsg(
        `Request saved! Appointment Coordinator will reach out to confirm your ${requestType} for ${res.building.name}.`
      );
      setConversionOpen(false);
    }
  };

  const approvedSampleTotal = useMemo(
    () =>
      sampleLedgerRows
        .filter((r) => r.status === 'Approved')
        .reduce((s, r) => s + r.amount, 0),
    [sampleLedgerRows]
  );

  return (
    <div className="space-y-4">
      {/* Strict Isolation Notice Banner */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-burgundy-700" />
            <h2 className="text-sm font-semibold text-zinc-900">
              Self-Service AI Interactive Product Demo (Public Website Sandbox)
            </h2>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Strictly isolated simulated workspace (<span className="font-medium text-zinc-700">Sri Venkateswara Towers · 36 Flats</span>) · Zero CRM customer records exposed · Conversational EN + Telugu guide
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={language}
            onChange={(e) =>
              setLanguage(e.target.value as 'Telugu + English' | 'English' | 'Telugu')
            }
            className="h-8 px-2.5 text-xs border border-zinc-200 rounded-md bg-white font-medium"
          >
            <option value="Telugu + English">Telugu + English</option>
            <option value="English">English Only</option>
            <option value="Telugu">Telugu Only</option>
          </select>

          <button
            type="button"
            onClick={() => setVoiceOutputEnabled((v) => !v)}
            className={`h-8 px-2.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 ${
              voiceOutputEnabled
                ? 'border-burgundy-300 bg-burgundy-50 text-burgundy-800'
                : 'border-zinc-200 bg-white text-zinc-700'
            }`}
            title="Toggle browser voice read-aloud"
          >
            {voiceOutputEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{voiceOutputEnabled ? 'Voice On' : 'Voice Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetDemo}
            className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={() => setConversionOpen(true)}
            className="h-8 px-3 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-semibold"
          >
            Book Demo for Your Apartment
          </button>
        </div>
      </div>

      {conversionDoneMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex items-center justify-between gap-3 text-xs text-emerald-900">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{conversionDoneMsg}</span>
          </span>
          <span className="text-[11px] text-emerald-700">No external WhatsApp auto-sent</span>
        </div>
      )}

      {/* Split Screen: Conversational Guide + Live Simulated Product UI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: AI Conversational Product Guide */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg flex flex-col min-h-[540px]">
          <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-zinc-900">Ivakus Interactive Guide</div>
              <div className="text-[11px] text-zinc-500">
                Explored: {featuresExplored.join(', ')}
              </div>
            </div>
            <span className="text-[10px] font-mono text-zinc-500">Simulated Sandbox</span>
          </div>

          <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'visitor' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-lg p-3 text-xs space-y-1.5 ${
                    m.sender === 'visitor'
                      ? 'bg-burgundy-700 text-white'
                      : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                >
                  {(language !== 'Telugu' || m.sender === 'visitor') && (
                    <div className="leading-relaxed">{m.textEn}</div>
                  )}
                  {m.textTe && language !== 'English' && (
                    <div
                      className={`leading-relaxed ${
                        language === 'Telugu + English' ? 'pt-1.5 border-t border-zinc-200 text-zinc-700' : ''
                      }`}
                    >
                      {m.textTe}
                    </div>
                  )}
                  {m.screenNote && (
                    <div className="text-[10px] font-medium text-burgundy-700 pt-0.5">
                      {m.screenNote}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy-700" />
                <span>Preparing guided preview...</span>
              </div>
            )}
          </div>

          {/* Quick Replies */}
          <div className="px-4 py-2.5 border-t border-zinc-100 bg-zinc-50/70 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {quickReplies.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  disabled={busy}
                  onClick={() => void sendVisitorMessage(qr)}
                  className="px-2.5 py-1 rounded border border-zinc-200 bg-white hover:border-burgundy-300 text-[11px] text-zinc-700 text-left transition-colors"
                >
                  {qr}
                </button>
              ))}
            </div>

            {showConversionCta && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setConversionOpen(true)}
                  className="w-full h-8 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
                >
                  Request Physical Demo / Remote Demo / Callback for Your Apartment
                </button>
              </div>
            )}
          </div>

          {/* Composer + Voice Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendVisitorMessage(inputText);
            }}
            className="p-3 border-t border-zinc-200 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`h-9 w-9 rounded-md border flex items-center justify-center shrink-0 ${
                isListening
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
              }`}
              title="Speak question via browser microphone"
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about UPI receipts, Telugu notices, complaints..."
              className="flex-1 h-9 px-3 text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-burgundy-700"
            />
            <button
              type="submit"
              disabled={busy || !inputText.trim()}
              className="h-9 px-3 rounded-md bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-medium inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask</span>
            </button>
          </form>
          {voiceNote && (
            <div className="px-3 pb-2 text-[10px] text-zinc-500">{voiceNote}</div>
          )}
        </div>

        {/* Right: Simulated Live Product Workspace */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-zinc-900">
                Simulated Sample Workspace · Sri Venkateswara Towers (36 Flats)
              </div>
              <div className="text-[11px] text-zinc-500">
                Interactive sample data only — switches automatically with AI Guide or manually below
              </div>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700">
              Core App: Free Forever
            </span>
          </div>

          {/* Screen Switcher Bar */}
          <div className="px-4 py-2 border-b border-zinc-200 flex flex-wrap gap-1.5 bg-white">
            {SCREEN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = currentScreen === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => trackScreenVisit(tab.id)}
                  className={`h-8 px-2.5 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-burgundy-50 text-burgundy-800 border border-burgundy-200'
                      : 'text-zinc-600 hover:bg-zinc-50 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dynamic Screen Body */}
          <div className="p-5 flex-1 space-y-4">
            {currentScreen === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="border border-zinc-200 rounded-lg p-3">
                    <div className="text-[11px] text-zinc-500">Flats Joined (Sample)</div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-zinc-900 mt-0.5">
                      28 / 36
                    </div>
                  </div>
                  <div className="border border-zinc-200 rounded-lg p-3">
                    <div className="text-[11px] text-zinc-500">Dec Maintenance Collected</div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                      ₹{(50400 + approvedSampleTotal).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="border border-zinc-200 rounded-lg p-3">
                    <div className="text-[11px] text-zinc-500">Committee Roles</div>
                    <div className="text-xs font-semibold text-zinc-900 mt-1.5">
                      President · Secretary · Treasurer
                    </div>
                  </div>
                </div>

                <div className="border border-zinc-200 rounded-lg p-4 space-y-2">
                  <div className="text-xs font-semibold text-zinc-900">
                    Why Standalone Apartments Switch from WhatsApp + Registers
                  </div>
                  <ul className="text-xs text-zinc-600 space-y-1.5 list-disc pl-4">
                    <li>Monthly maintenance UPI receipts verified once — zero duplicate screenshots in chat.</li>
                    <li>Individual flat dues remain private; residents see overall apartment summary &amp; their own receipt.</li>
                    <li>Bilingual Telugu + clear English interface designed for senior citizens and busy committee treasurers.</li>
                    <li>100% Free Forever core apartment management (no per-flat or annual SaaS subscription).</li>
                  </ul>
                </div>
              </div>
            )}

            {currentScreen === 'ledger' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-900">
                      Sample December Maintenance Ledger (₹1,800 / flat)
                    </h4>
                    <p className="text-[11px] text-zinc-500">
                      Interactive demo: approve Flat 204&apos;s uploaded UPI proof to see Treasurer workflow
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-emerald-700">
                    Verified Sample: ₹{approvedSampleTotal.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="border border-zinc-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
                        <th className="py-2 px-3">Flat</th>
                        <th className="py-2 px-3">Amount</th>
                        <th className="py-2 px-3">UPI Proof Ref</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3 text-right">Treasurer Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {sampleLedgerRows.map((row) => (
                        <tr key={row.flat}>
                          <td className="py-2.5 px-3 font-mono font-semibold text-zinc-900">
                            Flat {row.flat}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            ₹{row.amount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-zinc-600">{row.ref}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`font-medium ${
                                row.status === 'Approved'
                                  ? 'text-emerald-700'
                                  : row.status === 'Pending Verification'
                                    ? 'text-amber-700'
                                    : 'text-rose-700'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {row.status === 'Pending Verification' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setSampleLedgerRows((prev) =>
                                    prev.map((r) =>
                                      r.flat === row.flat ? { ...r, status: 'Approved' } : r
                                    )
                                  )
                                }
                                className="h-7 px-2.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-medium"
                              >
                                Approve Receipt
                              </button>
                            ) : (
                              <span className="text-[11px] text-zinc-400">
                                {row.status === 'Approved' ? 'Receipt Ready' : 'Reminder Pending'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {currentScreen === 'notices' && (
              <div className="space-y-3">
                <div className="border border-zinc-200 rounded-lg p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span className="font-semibold text-burgundy-700">Official Committee Notice</span>
                    <span className="font-mono">05 Dec 2026</span>
                  </div>
                  <div className="text-xs font-semibold text-zinc-900">
                    Overhead Water Tank Cleaning &amp; Borewell Schedule
                  </div>
                  <p className="text-xs text-zinc-600">
                    ఓవర్‌హెడ్ వాటర్ ట్యాంక్ క్లీనింగ్ ఆదివారం ఉదయం 9:00 నుండి మధ్యాహ్నం 1:00 వరకు జరుగుతుంది. దయచేసి ముందుగానే నీటిని నిల్వ చేసుకోండి.
                  </p>
                </div>

                <div className="border border-zinc-200 rounded-lg p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-zinc-900">
                    Association Poll: Install Solar Common-Area Corridor Lights?
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      disabled={samplePollVotes.voted}
                      onClick={() =>
                        setSamplePollVotes((v) => ({ ...v, yes: v.yes + 1, voted: true }))
                      }
                      className="h-8 px-3 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 font-medium disabled:opacity-70"
                    >
                      Yes ({samplePollVotes.yes} flats)
                    </button>
                    <button
                      type="button"
                      disabled={samplePollVotes.voted}
                      onClick={() =>
                        setSamplePollVotes((v) => ({ ...v, no: v.no + 1, voted: true }))
                      }
                      className="h-8 px-3 rounded border border-zinc-200 bg-white text-zinc-700 font-medium disabled:opacity-70"
                    >
                      Need Quote First ({samplePollVotes.no})
                    </button>
                    {samplePollVotes.voted && (
                      <span className="text-[11px] text-emerald-700 font-medium">
                        Sample vote counted
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {currentScreen === 'complaints' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSampleComplaint}
                    onChange={(e) => setNewSampleComplaint(e.target.value)}
                    placeholder="Try typing a sample issue (e.g. Basement parking light dim)..."
                    className="flex-1 h-9 px-3 text-xs border border-zinc-200 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newSampleComplaint.trim()) return;
                      setSampleComplaints((prev) => [
                        {
                          id: `sc_${Date.now()}`,
                          flat: '201',
                          title: newSampleComplaint.trim(),
                          status: 'Open',
                        },
                        ...prev,
                      ]);
                      setNewSampleComplaint('');
                    }}
                    className="h-9 px-3 rounded-md bg-burgundy-700 text-white text-xs font-medium whitespace-nowrap"
                  >
                    Log Sample Issue
                  </button>
                </div>

                <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-lg">
                  {sampleComplaints.map((c) => (
                    <div key={c.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono text-zinc-500 mr-2">Flat {c.flat}</span>
                        <span className="font-medium text-zinc-900">{c.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSampleComplaints((prev) =>
                            prev.map((x) =>
                              x.id === c.id
                                ? { ...x, status: x.status === 'Resolved' ? 'Open' : 'Resolved' }
                                : x
                            )
                          )
                        }
                        className={`text-[11px] font-semibold ${
                          c.status === 'Resolved' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {c.status}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentScreen === 'documents' && (
              <div className="space-y-3">
                <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-lg">
                  {[
                    { name: 'Apartment Association Bylaws & Rules.pdf', meta: 'Verified Secretary Upload · 1.2 MB' },
                    { name: 'FY 2025-26 Annual Maintenance Audit Sheet.xlsx', meta: 'Treasurer Archive · 420 KB' },
                    { name: 'Emergency Electrician, Plumber & Sump Technician Contacts', meta: 'Pinned for All Flats' },
                  ].map((doc) => (
                    <div key={doc.name} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-medium text-zinc-900">{doc.name}</div>
                        <div className="text-[11px] text-zinc-500">{doc.meta}</div>
                      </div>
                      <span className="text-[11px] font-medium text-burgundy-700">Preview</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Persistent Conversion Footer */}
          <div className="px-4 py-3 border-t border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-600">
              Want Ivakus set up free for your apartment association?
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['Physical Demo', 'Remote Demo', 'Callback', 'Team Follow-up'] as const).map(
                (reqType) => (
                  <button
                    key={reqType}
                    type="button"
                    onClick={() => {
                      setRequestType(reqType);
                      setConversionOpen(true);
                    }}
                    className="h-7 px-2.5 rounded border border-zinc-200 bg-white hover:border-burgundy-300 text-[11px] font-medium text-zinc-800"
                  >
                    {reqType}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Consented Conversion Modal */}
      {conversionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40">
          <form
            onSubmit={handleSubmitConversion}
            className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  Request {requestType} for Your Apartment
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Your details go to our Coordinator team to confirm an appointment — no auto-spam sent.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConversionOpen(false)}
                className="text-xs text-zinc-500 hover:text-zinc-900"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Request Type
                </label>
                <select
                  value={requestType}
                  onChange={(e) =>
                    setRequestType(e.target.value as Exclude<SelfServiceRequestType, 'None'>)
                  }
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                >
                  <option value="Physical Demo">Physical Demo (At Your Apartment)</option>
                  <option value="Remote Demo">Remote Demo (Phone / Video)</option>
                  <option value="Callback">Callback from Coordinator</option>
                  <option value="Team Follow-up">Team Follow-up with Committee</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="e.g. Murali Krishna"
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="+91 9848..."
                    className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Apartment Building Name *
                </label>
                <input
                  type="text"
                  required
                  value={visitorBuilding}
                  onChange={(e) => setVisitorBuilding(e.target.value)}
                  placeholder="e.g. Sri Sai Residency"
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Locality
                  </label>
                  <select
                    value={visitorLocality}
                    onChange={(e) => setVisitorLocality(e.target.value as TirupatiLocality)}
                    className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md bg-white"
                  >
                    {TIRUPATI_LOCALITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Approx. Flats
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={visitorFlats}
                    onChange={(e) => setVisitorFlats(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono border border-zinc-200 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Preferred Day / Time Note
                </label>
                <input
                  type="text"
                  value={preferredSlotNote}
                  onChange={(e) => setPreferredSlotNote(e.target.value)}
                  placeholder="e.g. Saturday evening 5:30 PM with Treasurer"
                  className="w-full h-9 px-2.5 text-xs border border-zinc-200 rounded-md"
                />
              </div>

              <label className="flex items-start gap-2 text-[11px] text-zinc-700 bg-zinc-50 border border-zinc-200 rounded p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={consentGranted}
                  onChange={(e) => setConsentGranted(e.target.checked)}
                  className="mt-0.5 rounded border-zinc-300"
                />
                <span>
                  <ShieldCheck className="w-3.5 h-3.5 inline text-emerald-700 mr-1" />
                  I consent to the Ivakus Tirupati team contacting me via phone or WhatsApp to coordinate this {requestType}.
                </span>
              </label>
            </div>

            <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConversionOpen(false)}
                className="h-8 px-3 rounded border border-zinc-200 bg-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!consentGranted}
                className="h-8 px-4 rounded bg-burgundy-700 hover:bg-burgundy-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                Submit Request to Coordinator
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
