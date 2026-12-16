import { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  Layers,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  authFetch,
  connectGoogleChatAccess,
  getChatAccessToken,
} from '../lib/firebase.ts';
import {
  type Examination,
  type InvestigationRequest,
  type MedicalRecord,
  type Patient,
  type RecordType,
} from '../types/hospital.ts';

interface AiAssistantViewProps {
  patients: Patient[];
  examinations: Examination[];
  medicalRecords: MedicalRecord[];
  investigations: InvestigationRequest[];
  initialPatientId: string | null;
  clinicianName: string;
  onSaveDraftToRecords: (data: {
    patientId: string;
    patientName: string;
    recordType: RecordType;
    title: string;
    summary: string;
    clinician: string;
    recordedDate: string;
  }) => Promise<void>;
}

type AiTaskId =
  | 'structure_notes'
  | 'summarize_records'
  | 'organize_investigations'
  | 'draft_progress_note'
  | 'audit_documentation'
  | 'handover_summary';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface GoogleChatSpace {
  name: string;
  displayName?: string;
  spaceType?: string;
}

interface GoogleChatMsg {
  name: string;
  text?: string;
  createTime?: string;
  sender?: { displayName?: string; name?: string };
}

interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
}

interface SvgTextItem {
  index: number;
  text: string;
}

const AI_TASKS: { id: AiTaskId; label: string; description: string }[] = [
  {
    id: 'structure_notes',
    label: 'Structure Rough Notes',
    description: 'Convert rough clinical notes into organized SOAP documentation.',
  },
  {
    id: 'summarize_records',
    label: 'Summarize Patient Records',
    description: 'Create a chronological summary of history, notes, and visits.',
  },
  {
    id: 'organize_investigations',
    label: 'Organize Investigations',
    description: 'Group ordered tests, pending authorizations, and completed results.',
  },
  {
    id: 'draft_progress_note',
    label: 'Draft Daily Progress Note',
    description: 'Generate a ward progress note draft from vitals and observations.',
  },
  {
    id: 'audit_documentation',
    label: 'Highlight Missing Docs',
    description: 'Identify incomplete chart fields, missing vitals, or pending sign-offs.',
  },
  {
    id: 'handover_summary',
    label: 'Patient Handover (SBAR)',
    description: 'Generate a shift handover summary for incoming ward staff.',
  },
];

const DEFAULT_SVG_DIAGRAM = `<svg viewBox="0 0 900 500" xmlns="http://www.w3.org/2000/svg">
  <g id="layer-backdrop" data-layer-name="Clinical Grid & Frame">
    <rect width="900" height="500" rx="16" fill="#F8FAFC"/>
    <rect x="24" y="24" width="852" height="452" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  </g>
  <g id="layer-workflow" data-layer-name="Ward Assessment Pathway">
    <rect x="64" y="130" width="175" height="96" rx="10" fill="#1976D2"/>
    <text x="151" y="172" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="700">1. Triage &amp; Vitals</text>
    <text x="151" y="196" text-anchor="middle" fill="#DBEAFE" font-size="12">BP · HR · Temp · SpO2</text>
    <rect x="280" y="130" width="175" height="96" rx="10" fill="#14B8A6"/>
    <text x="367" y="172" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="700">2. Intern Exam</text>
    <text x="367" y="196" text-anchor="middle" fill="#CCFBF1" font-size="12">HPI &amp; Systemic Review</text>
    <rect x="496" y="130" width="175" height="96" rx="10" fill="#0F172A"/>
    <text x="583" y="172" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="700">3. Attending Sign-Off</text>
    <text x="583" y="196" text-anchor="middle" fill="#CBD5E1" font-size="12">Authorize Investigations</text>
    <rect x="712" y="130" width="128" height="96" rx="10" fill="#1976D2"/>
    <text x="776" y="172" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="700">4. Lab / Rad</text>
    <text x="776" y="196" text-anchor="middle" fill="#DBEAFE" font-size="12">Results Sync</text>
  </g>
  <g id="layer-annotations" data-layer-name="Connectors & Governance Note">
    <line x1="239" y1="178" x2="280" y2="178" stroke="#64748B" stroke-width="2.5"/>
    <line x1="455" y1="178" x2="496" y2="178" stroke="#64748B" stroke-width="2.5"/>
    <line x1="671" y1="178" x2="712" y2="178" stroke="#64748B" stroke-width="2.5"/>
    <rect x="64" y="290" width="776" height="120" rx="10" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
    <text x="88" y="330" fill="#0F172A" font-size="15" font-weight="700">Clinical Governance &amp; Handover Notes</text>
    <text x="88" y="360" fill="#475569" font-size="13">All diagnostic orders require qualified clinician authorization before dispatch.</text>
    <text x="88" y="385" fill="#475569" font-size="13">Edit any label or toggle layers on the right to customize this ward visual aid.</text>
  </g>
</svg>`;

export function AiAssistantView({
  patients,
  examinations,
  medicalRecords,
  investigations,
  initialPatientId,
  clinicianName,
  onSaveDraftToRecords,
}: AiAssistantViewProps) {
  const [subTab, setSubTab] = useState<'documentation' | 'chat' | 'diagrams' | 'google-chat'>(
    'documentation',
  );
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialPatientId || patients[0]?.id || '',
  );

  // Documentation Assistant State
  const [activeTask, setActiveTask] = useState<AiTaskId>('structure_notes');
  const [roughNotes, setRoughNotes] = useState('');
  const [aiOutput, setAiOutput] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isQuickRunning, setIsQuickRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedToTimeline, setSavedToTimeline] = useState(false);

  // Multi-turn Chat State
  const [chatSessionId] = useState(() => `sess_${Date.now()}`);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am your Hospital Assist documentation assistant. Select a patient above or paste clinical notes, and I can help structure SOAP notes, SBAR handovers, or check for missing documentation. All outputs require clinician verification.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Editable SVG Diagram Studio State
  const [diagramTopic, setDiagramTopic] = useState('Acute Chest Pain Ward Triage & ECG Pathway');
  const [diagramAspect, setDiagramAspect] = useState<'16:9' | '4:3' | '1:1' | '3:2'>('16:9');
  const [svgSource, setSvgSource] = useState<string>(DEFAULT_SVG_DIAGRAM);
  const [svgError, setSvgError] = useState<string | null>(null);
  const [isGeneratingSvg, setIsGeneratingSvg] = useState(false);
  const [primaryStrokeAccent, setPrimaryStrokeAccent] = useState('#1976D2');

  // Google Chat Integration State
  const [chatToken, setChatToken] = useState<string | null>(() => getChatAccessToken());
  const [isConnectingChat, setIsConnectingChat] = useState(false);
  const [chatSpaces, setChatSpaces] = useState<GoogleChatSpace[]>([]);
  const [selectedSpaceName, setSelectedSpaceName] = useState<string>('');
  const [spaceMessages, setSpaceMessages] = useState<GoogleChatMsg[]>([]);
  const [outgoingChatMsg, setOutgoingChatMsg] = useState('');
  const [pendingConfirmMsg, setPendingConfirmMsg] = useState<string | null>(null);
  const [googleChatError, setGoogleChatError] = useState<string | null>(null);
  const [isLoadingChatApi, setIsLoadingChatApi] = useState(false);

  useEffect(() => {
    if (initialPatientId) {
      setSelectedPatientId(initialPatientId);
    } else if (!selectedPatientId && patients[0]?.id) {
      setSelectedPatientId(patients[0].id);
    }
  }, [initialPatientId, patients, selectedPatientId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const activePatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  const patientContextString = useMemo(() => {
    if (!activePatient) return '';
    const ptExams = examinations.filter((e) => e.patientId === activePatient.id);
    const ptRecords = medicalRecords.filter((r) => r.patientId === activePatient.id);
    const ptInv = investigations.filter((i) => i.patientId === activePatient.id);

    const latestExam = ptExams[0];
    return [
      `Patient: ${activePatient.name} (${activePatient.regNumber}), ${activePatient.age}y ${activePatient.gender}`,
      `Ward/Bed: ${activePatient.ward} Bed ${activePatient.bedNumber} | Dept: ${activePatient.department} | Status: ${activePatient.status}`,
      `Attending: ${activePatient.attendingDoctor} | Admission Date: ${activePatient.admissionDate}`,
      `Recorded Diagnosis: ${activePatient.diagnosis || 'None recorded'}`,
      `Contact: ${activePatient.contact || 'Missing'} | Emergency Contact: ${activePatient.emergencyContact || 'Missing'}`,
      latestExam
        ? `Latest Vitals: BP ${latestExam.bpSystolic}/${latestExam.bpDiastolic}, HR ${latestExam.pulse}, Temp ${latestExam.temperature}C, RR ${latestExam.respiratoryRate}, SpO2 ${latestExam.spo2}%\nChief Complaints: ${latestExam.chiefComplaints}\nHPI: ${latestExam.hpi}\nPast Medical History: ${latestExam.pastMedicalHistory}\nSystemic Exam: ${latestExam.systemicExam}\nFindings: ${latestExam.clinicalFindings}\nProgress Notes: ${latestExam.dailyProgressNotes}`
        : 'Latest Examination: None recorded yet.',
      ptRecords.length > 0
        ? `Medical Records (${ptRecords.length}):\n` +
          ptRecords
            .slice(0, 8)
            .map((r) => `- [${r.recordedDate}] ${r.recordType}: ${r.title} — ${r.summary}`)
            .join('\n')
        : 'Medical Records: None logged yet.',
      ptInv.length > 0
        ? `Investigations (${ptInv.length}):\n` +
          ptInv
            .map(
              (i) =>
                `- [${i.urgency}] ${i.tests.join(', ')} | Status: ${i.status} | Indication: ${i.clinicalIndication}${i.resultsSummary ? ` | Results: ${i.resultsSummary}` : ''}`,
            )
            .join('\n')
        : 'Investigations: None ordered.',
    ].join('\n');
  }, [activePatient, examinations, medicalRecords, investigations]);

  const handleRunDocumentationAi = async () => {
    setAiError(null);
    setSavedToTimeline(false);
    setIsGenerating(true);
    try {
      const res = await authFetch('/api/ai/assist', {
        method: 'POST',
        body: JSON.stringify({
          task: activeTask,
          notes: roughNotes,
          patientContext: patientContextString,
        }),
      });
      const data = (await res.json()) as { output?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'AI documentation request failed.');
      }
      setAiOutput(data.output || '');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI documentation service.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleQuickFormat = async (mode: 'expand_abbreviations' | 'bullets') => {
    if (!roughNotes.trim()) return;
    setAiError(null);
    setIsQuickRunning(true);
    try {
      const res = await authFetch('/api/ai/quick-assist', {
        method: 'POST',
        body: JSON.stringify({ text: roughNotes, mode }),
      });
      const data = (await res.json()) as { output?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Quick assist failed.');
      setAiOutput(data.output || '');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Quick assist failed.');
    } finally {
      setIsQuickRunning(false);
    }
  };

  const handleSaveAiDraftToPatient = async () => {
    if (!activePatient || !aiOutput.trim()) return;
    const label = AI_TASKS.find((t) => t.id === activeTask)?.label || 'AI Documentation Draft';
    await onSaveDraftToRecords({
      patientId: activePatient.id,
      patientName: activePatient.name,
      recordType: 'Doctor Note',
      title: `Draft: ${label} (Pending Clinician Review)`,
      summary: aiOutput.slice(0, 3900),
      clinician: `${clinicianName} (AI-Assisted Draft)`,
      recordedDate: new Date().toISOString().slice(0, 10),
    });
    setSavedToTimeline(true);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isSendingChat) return;

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', text: trimmed };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setIsSendingChat(true);

    try {
      const res = await authFetch('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          sessionId: chatSessionId,
          patientContext: patientContextString,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Chat request failed.');
      setChatMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', text: data.reply || 'No reply received.' },
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: `Error: ${err instanceof Error ? err.message : 'Could not complete chat request.'}`,
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  // Sanitized SVG Parsing & Layer Controls
  const sanitizedSvg = useMemo(() => {
    return DOMPurify.sanitize(svgSource, { USE_PROFILES: { svg: true } });
  }, [svgSource]);

  const { layers, textItems } = useMemo(() => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitizedSvg, 'image/svg+xml');
    const gElements = Array.from(doc.querySelectorAll('svg > g'));
    const extractedLayers: SvgLayerInfo[] = gElements.map((g, idx) => ({
      id: g.getAttribute('id') || `layer-${idx}`,
      label: g.getAttribute('data-layer-name') || g.getAttribute('id') || `Layer ${idx + 1}`,
      visible: g.getAttribute('display') !== 'none',
    }));
    const tElements = Array.from(doc.querySelectorAll('text'));
    const extractedTexts: SvgTextItem[] = tElements.map((t, index) => ({
      index,
      text: t.textContent || '',
    }));
    return { layers: extractedLayers, textItems: extractedTexts };
  }, [sanitizedSvg]);

  const toggleSvgLayer = (layerId: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitizedSvg, 'image/svg+xml');
    const g = doc.getElementById(layerId);
    if (!g) return;
    const isHidden = g.getAttribute('display') === 'none';
    if (isHidden) {
      g.removeAttribute('display');
    } else {
      g.setAttribute('display', 'none');
    }
    setSvgSource(new XMLSerializer().serializeToString(doc.documentElement));
  };

  const updateSvgText = (targetIndex: number, newValue: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitizedSvg, 'image/svg+xml');
    const tElements = Array.from(doc.querySelectorAll('text'));
    if (tElements[targetIndex]) {
      tElements[targetIndex].textContent = newValue;
      setSvgSource(new XMLSerializer().serializeToString(doc.documentElement));
    }
  };

  const applyAccentColor = (newColor: string) => {
    setPrimaryStrokeAccent(newColor);
    const updated = sanitizedSvg.replace(/#1976D2/gi, newColor);
    setSvgSource(updated);
  };

  const handleGenerateDiagram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagramTopic.trim()) return;
    setSvgError(null);
    setIsGeneratingSvg(true);
    try {
      const res = await authFetch('/api/ai/diagram', {
        method: 'POST',
        body: JSON.stringify({ topic: diagramTopic, aspectRatio: diagramAspect }),
      });
      const data = (await res.json()) as { svg?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not generate clinical diagram.');
      if (data.svg && data.svg.includes('<svg')) {
        setSvgSource(data.svg);
      } else {
        throw new Error('Diagram response did not contain valid SVG markup.');
      }
    } catch (err) {
      setSvgError(err instanceof Error ? err.message : 'Diagram generation failed.');
    } finally {
      setIsGeneratingSvg(false);
    }
  };

  const handleExportSvg = () => {
    const blob = new Blob([sanitizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hospital-assist-diagram.svg';
    link.click();
    URL.revokeObjectURL(url);
  };

  // Google Chat API Handlers
  const loadGoogleChatSpaces = async (token: string) => {
    setIsLoadingChatApi(true);
    setGoogleChatError(null);
    try {
      const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=25', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        spaces?: GoogleChatSpace[];
        error?: { code?: number; message?: string };
      };
      if (!res.ok) {
        if (res.status === 401) {
          setChatToken(null);
        }
        throw new Error(
          data.error?.message || `Google Chat API error (HTTP ${res.status}).`,
        );
      }
      const list = data.spaces || [];
      setChatSpaces(list);
      if (list[0]?.name) {
        setSelectedSpaceName(list[0].name);
        await loadSpaceMessages(list[0].name, token);
      }
    } catch (err) {
      setGoogleChatError(
        err instanceof Error ? err.message : 'Failed to load Google Chat spaces.',
      );
    } finally {
      setIsLoadingChatApi(false);
    }
  };

  const loadSpaceMessages = async (spaceName: string, overrideToken?: string) => {
    const activeToken = overrideToken || chatToken;
    if (!activeToken || !spaceName) return;
    setIsLoadingChatApi(true);
    setGoogleChatError(null);
    try {
      const res = await fetch(
        `https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=20`,
        {
          headers: { Authorization: `Bearer ${activeToken}` },
        },
      );
      const data = (await res.json()) as {
        messages?: GoogleChatMsg[];
        error?: { message?: string };
      };
      if (!res.ok) {
        throw new Error(data.error?.message || `Unable to load messages (HTTP ${res.status}).`);
      }
      setSpaceMessages(data.messages || []);
    } catch (err) {
      setGoogleChatError(err instanceof Error ? err.message : 'Failed to load messages.');
    } finally {
      setIsLoadingChatApi(false);
    }
  };

  const handleConnectGoogleChat = async () => {
    setIsConnectingChat(true);
    setGoogleChatError(null);
    try {
      const { accessToken } = await connectGoogleChatAccess();
      setChatToken(accessToken);
      await loadGoogleChatSpaces(accessToken);
    } catch (err) {
      setGoogleChatError(
        err instanceof Error
          ? err.message
          : 'Google Chat sign-in was cancelled or requires a Workspace account.',
      );
    } finally {
      setIsConnectingChat(false);
    }
  };

  const confirmAndSendGoogleChat = async () => {
    if (!chatToken || !selectedSpaceName || !pendingConfirmMsg) return;
    setIsLoadingChatApi(true);
    setGoogleChatError(null);
    try {
      const res = await fetch(`https://chat.googleapis.com/v1/${selectedSpaceName}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${chatToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: pendingConfirmMsg }),
      });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(data.error?.message || `Failed to send message (HTTP ${res.status}).`);
      }
      setOutgoingChatMsg('');
      setPendingConfirmMsg(null);
      await loadSpaceMessages(selectedSpaceName);
    } catch (err) {
      setGoogleChatError(err instanceof Error ? err.message : 'Failed to post Google Chat message.');
      setPendingConfirmMsg(null);
    } finally {
      setIsLoadingChatApi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            AI Clinical Assistant & Care Coordination
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Administrative documentation tools, multi-turn assistant, editable ward diagrams, and Google Chat handover
          </p>
        </div>

        <select
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
        >
          <option value="">No Patient Context Selected</option>
          {patients.map((pt) => (
            <option key={pt.id} value={pt.id}>
              Context: {pt.name} ({pt.regNumber})
            </option>
          ))}
        </select>
      </div>

      {/* Non-Diagnostic Safety Banner */}
      <div className="bg-[#1976D2]/5 border border-[#1976D2]/20 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-slate-800">
        <ShieldAlert className="w-4 h-4 text-[#1976D2] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-900">Clinical Safety Boundary:</span> AI tools assist strictly with organizing records, structuring SOAP/SBAR documentation, and spotting missing chart entries. AI never diagnoses patients, prescribes treatment, or authorizes investigations. All outputs must be reviewed by a qualified clinician.
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl w-fit">
        {(
          [
            { id: 'documentation', label: 'Documentation Tools' },
            { id: 'chat', label: 'AI Assistant Chat' },
            { id: 'diagrams', label: 'Editable Clinical Diagrams' },
            { id: 'google-chat', label: 'Google Chat Handover' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#1976D2] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Documentation Assistant */}
      {subTab === 'documentation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-900">
              1. Select Documentation Workflow
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {AI_TASKS.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setActiveTask(task.id)}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    activeTask === task.id
                      ? 'bg-[#1976D2]/8 border-[#1976D2] text-slate-900'
                      : 'bg-[#F5F8FC] border-slate-200/70 text-slate-700 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="text-xs font-bold">{task.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{task.description}</div>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="block text-xs">
                <span className="font-semibold text-slate-700">
                  Rough Clinical Notes / Additional Context
                </span>
                <textarea
                  rows={5}
                  value={roughNotes}
                  onChange={(e) => setRoughNotes(e.target.value)}
                  placeholder="Paste ward round shorthand, rough vitals, or notes (e.g. '67F c/o sob x3d, bibasilar crackles, spo2 91%, awaiting trop')..."
                  className="mt-1.5 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleRunDocumentationAi()}
                  disabled={isGenerating}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {isGenerating ? 'Generating Draft...' : 'Run Clinical Doc Assistant'}
                </button>
                <button
                  type="button"
                  disabled={isQuickRunning || !roughNotes.trim()}
                  onClick={() => void handleQuickFormat('expand_abbreviations')}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  title="Fast abbreviation expansion powered by low-latency model"
                >
                  <Zap className="w-3.5 h-3.5 text-[#14B8A6]" />
                  {isQuickRunning ? 'Expanding...' : 'Fast Expand'}
                </button>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900">
                2. Structured Draft Output (Clinician Review Required)
              </h3>
              {aiOutput && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(aiOutput);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  {activePatient && (
                    <button
                      type="button"
                      onClick={() => void handleSaveAiDraftToPatient()}
                      disabled={savedToTimeline}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14B8A6] text-white text-xs font-semibold hover:bg-[#0D9488] disabled:opacity-70 cursor-pointer"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      {savedToTimeline ? 'Saved to Timeline' : 'Save Draft to Records'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {aiError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
                {aiError}
              </div>
            )}

            {aiOutput ? (
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/80 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed min-h-[340px]">
                {aiOutput}
              </div>
            ) : (
              <div className="p-10 rounded-xl bg-[#F5F8FC] border border-dashed border-slate-300 text-center text-xs text-slate-500 min-h-[340px] flex flex-col items-center justify-center">
                <Sparkles className="w-6 h-6 text-slate-400 mb-2" />
                <p>
                  Select a documentation task and click &ldquo;Run Clinical Doc Assistant&rdquo; to generate a structured draft from the active patient&apos;s chart or your rough notes.
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 2: Multi-turn AI Assistant Chat */}
      {subTab === 'chat' && (
        <section className="bg-white border border-slate-200/80 rounded-xl flex flex-col h-[580px]">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Hospital Assist Multi-Turn Documentation Thread
              </h3>
              <p className="text-[11px] text-slate-500">
                {activePatient
                  ? `Grounded on ${activePatient.name} (${activePatient.regNumber})`
                  : 'General clinical workflow & documentation support'}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1976D2] text-white'
                      : 'bg-[#F5F8FC] border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleSendChat}
            className="p-4 border-t border-slate-200 flex items-center gap-3"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask to format a discharge summary, organize lab trends, or check missing chart items..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
            />
            <button
              type="submit"
              disabled={isSendingChat || !chatInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {isSendingChat ? 'Sending...' : 'Send'}
            </button>
          </form>
        </section>
      )}

      {/* Tab 3: Editable Clinical Diagrams (SVG Layer Editor) */}
      {subTab === 'diagrams' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
            <form onSubmit={handleGenerateDiagram} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={diagramTopic}
                onChange={(e) => setDiagramTopic(e.target.value)}
                placeholder="Describe a ward workflow, triage flowchart, or clinical visual..."
                className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
              />
              <select
                value={diagramAspect}
                onChange={(e) =>
                  setDiagramAspect(e.target.value as '16:9' | '4:3' | '1:1' | '3:2')
                }
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800"
              >
                <option value="16:9">16:9</option>
                <option value="4:3">4:3</option>
                <option value="3:2">3:2</option>
                <option value="1:1">1:1</option>
              </select>
              <button
                type="submit"
                disabled={isGeneratingSvg}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-4 h-4" />
                {isGeneratingSvg ? 'Generating...' : 'Generate Layered SVG'}
              </button>
            </form>

            {svgError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {svgError}
              </div>
            )}

            <div
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 overflow-auto"
              // Sanitized via DOMPurify with strict SVG profile
              dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
            />
          </section>

          <section className="lg:col-span-4 bg-white border border-slate-200/80 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Editable SVG Layers
              </h3>
              <button
                type="button"
                onClick={handleExportSvg}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14B8A6] text-white text-xs font-semibold hover:bg-[#0D9488] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export .svg
              </button>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-700 block mb-2">
                Primary Theme Color
              </span>
              <div className="flex items-center gap-2">
                {['#1976D2', '#14B8A6', '#0F172A', '#0284C7', '#059669'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => applyAccentColor(hex)}
                    className={`w-7 h-7 rounded-lg border cursor-pointer ${
                      primaryStrokeAccent === hex ? 'ring-2 ring-slate-900 ring-offset-1' : 'border-slate-200'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Apply color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-700 block mb-2">
                Toggle &lt;g&gt; Layers ({layers.length})
              </span>
              <div className="space-y-1.5">
                {layers.map((layer) => (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => toggleSvgLayer(layer.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200/80 text-xs text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <span className="truncate font-medium">{layer.label}</span>
                    {layer.visible ? (
                      <Eye className="w-4 h-4 text-[#1976D2] shrink-0" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-700 block mb-2">
                Edit Labels Live ({textItems.length})
              </span>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {textItems.map((item) => (
                  <input
                    key={item.index}
                    type="text"
                    value={item.text}
                    onChange={(e) => updateSvgText(item.index, e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800"
                  />
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Tab 4: Google Chat Care Team Handover */}
      {subTab === 'google-chat' && (
        <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Care Team Coordination (Google Chat)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Browse hospital spaces and post shift handover updates using your Google Workspace account
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleConnectGoogleChat()}
              disabled={isConnectingChat}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              {chatToken ? 'Reconnect Google Chat' : isConnectingChat ? 'Connecting...' : 'Connect Google Chat'}
            </button>
          </div>

          {googleChatError && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
              <div className="flex items-start gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{googleChatError}</span>
              </div>
              <p className="text-amber-900 leading-relaxed">
                Note: Google Chat API requires a Business or Enterprise Google Workspace account (consumer @gmail.com accounts are not supported by Google Chat API) and a configured Chat app in Google Cloud Console:{' '}
                <a
                  href="https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=gen-lang-client-0035114058"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold"
                >
                  Open Google Chat API Configuration
                </a>
              </p>
            </div>
          )}

          {!chatToken ? (
            <div className="p-8 rounded-xl bg-[#F5F8FC] border border-dashed border-slate-300 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                Connect your Google Workspace account to access Google Chat spaces
              </p>
              <p className="text-xs text-slate-500 max-w-lg mx-auto">
                Click &ldquo;Connect Google Chat&rdquo; above to authorize read and send access for care-team coordination.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-600 px-2">
                  Available Spaces ({chatSpaces.length})
                </div>
                {chatSpaces.length === 0 ? (
                  <p className="text-xs text-slate-500 p-2">
                    No Google Chat spaces returned for this account.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {chatSpaces.map((space) => (
                      <button
                        key={space.name}
                        type="button"
                        onClick={() => {
                          setSelectedSpaceName(space.name);
                          void loadSpaceMessages(space.name);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                          selectedSpaceName === space.name
                            ? 'bg-[#1976D2] text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {space.displayName || space.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-8 border border-slate-200 rounded-xl flex flex-col h-96">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {isLoadingChatApi ? (
                    <p className="text-xs text-slate-500">Loading messages...</p>
                  ) : spaceMessages.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No messages in this space yet.
                    </p>
                  ) : (
                    spaceMessages.map((m) => (
                      <div key={m.name} className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/70 text-xs">
                        <div className="font-semibold text-slate-900 mb-0.5">
                          {m.sender?.displayName || m.sender?.name || 'Care Team Member'}
                        </div>
                        <div className="text-slate-700 whitespace-pre-wrap">{m.text}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-3 border-t border-slate-200 flex gap-2">
                  <input
                    type="text"
                    value={outgoingChatMsg}
                    onChange={(e) => setOutgoingChatMsg(e.target.value)}
                    placeholder="Write a ward handover message..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    disabled={!selectedSpaceName || !outgoingChatMsg.trim()}
                    onClick={() => setPendingConfirmMsg(outgoingChatMsg.trim())}
                    className="px-4 py-2 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] disabled:opacity-50 cursor-pointer"
                  >
                    Review & Send
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Mandatory User Confirmation Dialog before sending Google Chat message */}
          {pendingConfirmMsg && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
              <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h4 className="font-display text-base font-bold text-slate-900">
                  Confirm Google Chat Message
                </h4>
                <p className="text-xs text-slate-600">
                  Are you sure you want to post this message to Google Chat space{' '}
                  <strong className="text-slate-900">{selectedSpaceName}</strong>?
                </p>
                <div className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap">
                  {pendingConfirmMsg}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingConfirmMsg(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void confirmAndSendGoogleChat()}
                    className="px-4 py-2 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] cursor-pointer"
                  >
                    Confirm & Post Message
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
