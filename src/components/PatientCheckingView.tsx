import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Save, Stethoscope } from 'lucide-react';
import { FIELD_LIMITS, type Examination, type Patient } from '../types/hospital.ts';

interface PatientCheckingViewProps {
  patients: Patient[];
  examinations: Examination[];
  initialPatientId: string | null;
  clinicianName: string;
  onSaveExamination: (
    data: Omit<Examination, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
    existingExamId?: string,
  ) => Promise<void>;
}

export function PatientCheckingView({
  patients,
  examinations,
  initialPatientId,
  clinicianName,
  onSaveExamination,
}: PatientCheckingViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialPatientId || patients[0]?.id || '',
  );
  const [editingExamId, setEditingExamId] = useState<string | undefined>(undefined);

  const [chiefComplaints, setChiefComplaints] = useState('');
  const [hpi, setHpi] = useState('');
  const [pastMedicalHistory, setPastMedicalHistory] = useState('');
  const [generalExam, setGeneralExam] = useState('');
  const [bpSystolic, setBpSystolic] = useState('120');
  const [bpDiastolic, setBpDiastolic] = useState('80');
  const [pulse, setPulse] = useState('76');
  const [temperature, setTemperature] = useState('36.8');
  const [respiratoryRate, setRespiratoryRate] = useState('16');
  const [spo2, setSpo2] = useState('98');
  const [systemicExam, setSystemicExam] = useState('');
  const [clinicalFindings, setClinicalFindings] = useState('');
  const [provisionalDiagnosis, setProvisionalDiagnosis] = useState('');
  const [treatmentNotes, setTreatmentNotes] = useState('');
  const [dailyProgressNotes, setDailyProgressNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (initialPatientId) {
      setSelectedPatientId(initialPatientId);
    } else if (!selectedPatientId && patients[0]?.id) {
      setSelectedPatientId(patients[0].id);
    }
  }, [initialPatientId, patients, selectedPatientId]);

  const activePatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  useEffect(() => {
    if (!activePatient) return;
    const latest = examinations.find((e) => e.patientId === activePatient.id);
    if (latest) {
      setEditingExamId(latest.id);
      setChiefComplaints(latest.chiefComplaints);
      setHpi(latest.hpi);
      setPastMedicalHistory(latest.pastMedicalHistory);
      setGeneralExam(latest.generalExam);
      setBpSystolic(String(latest.bpSystolic));
      setBpDiastolic(String(latest.bpDiastolic));
      setPulse(String(latest.pulse));
      setTemperature(String(latest.temperature));
      setRespiratoryRate(String(latest.respiratoryRate));
      setSpo2(String(latest.spo2));
      setSystemicExam(latest.systemicExam);
      setClinicalFindings(latest.clinicalFindings);
      setProvisionalDiagnosis(latest.provisionalDiagnosis);
      setTreatmentNotes(latest.treatmentNotes);
      setDailyProgressNotes(latest.dailyProgressNotes);
    } else {
      setEditingExamId(undefined);
      setChiefComplaints('');
      setHpi('');
      setPastMedicalHistory('');
      setGeneralExam('');
      setBpSystolic('120');
      setBpDiastolic('80');
      setPulse('76');
      setTemperature('36.8');
      setRespiratoryRate('16');
      setSpo2('98');
      setSystemicExam('');
      setClinicalFindings('');
      setProvisionalDiagnosis('');
      setTreatmentNotes('');
      setDailyProgressNotes('');
    }
    setFeedback(null);
  }, [activePatient?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const startFreshExam = () => {
    setEditingExamId(undefined);
    setChiefComplaints('');
    setHpi('');
    setGeneralExam('');
    setClinicalFindings('');
    setDailyProgressNotes('');
    setFeedback(null);
  };

  // Physiological alert flags
  const vitalAlerts: string[] = [];
  const sbpNum = Number(bpSystolic);
  const pulseNum = Number(pulse);
  const tempNum = Number(temperature);
  const rrNum = Number(respiratoryRate);
  const spo2Num = Number(spo2);

  if (!Number.isNaN(spo2Num) && spo2Num < 94) vitalAlerts.push(`Low SpO2 (${spo2Num}%)`);
  if (!Number.isNaN(tempNum) && tempNum >= 38.0) vitalAlerts.push(`Febrile (${tempNum}°C)`);
  if (!Number.isNaN(sbpNum) && (sbpNum >= 160 || sbpNum < 90))
    vitalAlerts.push(`Abnormal Systolic BP (${sbpNum} mmHg)`);
  if (!Number.isNaN(pulseNum) && (pulseNum > 105 || pulseNum < 50))
    vitalAlerts.push(`Abnormal Heart Rate (${pulseNum} bpm)`);
  if (!Number.isNaN(rrNum) && rrNum > 22) vitalAlerts.push(`Tachypnea (${rrNum}/min)`);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient) return;
    setFeedback(null);

    if (!chiefComplaints.trim()) {
      setFeedback({ type: 'err', text: 'Chief complaints are required before saving.' });
      return;
    }

    setIsSaving(true);
    try {
      await onSaveExamination(
        {
          patientId: activePatient.id,
          patientName: activePatient.name,
          regNumber: activePatient.regNumber,
          chiefComplaints: chiefComplaints.trim().slice(0, FIELD_LIMITS.chiefComplaints),
          hpi: hpi.trim().slice(0, FIELD_LIMITS.hpi),
          pastMedicalHistory: pastMedicalHistory.trim().slice(0, FIELD_LIMITS.pastMedicalHistory),
          generalExam: generalExam.trim().slice(0, FIELD_LIMITS.generalExam),
          bpSystolic: Number(bpSystolic) || 120,
          bpDiastolic: Number(bpDiastolic) || 80,
          pulse: Number(pulse) || 76,
          temperature: Number(temperature) || 36.8,
          respiratoryRate: Number(respiratoryRate) || 16,
          spo2: Number(spo2) || 98,
          systemicExam: systemicExam.trim().slice(0, FIELD_LIMITS.systemicExam),
          clinicalFindings: clinicalFindings.trim().slice(0, FIELD_LIMITS.clinicalFindings),
          provisionalDiagnosis: provisionalDiagnosis.trim().slice(0, FIELD_LIMITS.provisionalDiagnosis),
          treatmentNotes: treatmentNotes.trim().slice(0, FIELD_LIMITS.treatmentNotes),
          dailyProgressNotes: dailyProgressNotes.trim().slice(0, FIELD_LIMITS.dailyProgressNotes),
          examinedBy: clinicianName.slice(0, FIELD_LIMITS.name),
        },
        editingExamId,
      );
      setFeedback({
        type: 'ok',
        text: editingExamId
          ? 'Examination record updated and synced to patient timeline.'
          : 'New examination saved and added to medical records.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save examination.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (patients.length === 0) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-xl p-10 text-center">
        <p className="text-sm text-slate-600">
          Add a patient in Patient Management before performing an examination.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Patient Checking & Monitoring
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Capture vitals, systemic findings, provisional assessment, and daily progress notes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
          >
            {patients.map((pt) => (
              <option key={pt.id} value={pt.id}>
                {pt.name} ({pt.regNumber}) · {pt.ward}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={startFreshExam}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            New Entry
          </button>
        </div>
      </div>

      {activePatient && (
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1976D2]/10 text-[#1976D2] flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-sm text-slate-900">
                {activePatient.name}{' '}
                <span className="font-mono font-normal text-xs text-slate-500">
                  · {activePatient.regNumber}
                </span>
              </div>
              <div className="text-xs text-slate-600">
                {activePatient.age}y {activePatient.gender} · {activePatient.ward} (Bed{' '}
                {activePatient.bedNumber}) · {activePatient.department} · Attending:{' '}
                {activePatient.attendingDoctor}
              </div>
            </div>
          </div>

          {vitalAlerts.length > 0 && (
            <div className="flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Vital Alert: {vitalAlerts.join(' · ')}</span>
            </div>
          )}
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vital Signs Card */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900 mb-4">
            Vital Signs Panel
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
            <label className="block">
              <span className="font-medium text-slate-600">Systolic BP (mmHg)</span>
              <input
                type="number"
                min={30}
                max={300}
                value={bpSystolic}
                onChange={(e) => setBpSystolic(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600">Diastolic BP (mmHg)</span>
              <input
                type="number"
                min={20}
                max={200}
                value={bpDiastolic}
                onChange={(e) => setBpDiastolic(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600">Pulse (bpm)</span>
              <input
                type="number"
                min={20}
                max={260}
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600">Temperature (°C)</span>
              <input
                type="number"
                step="0.1"
                min={30}
                max={45}
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600">Resp Rate (/min)</span>
              <input
                type="number"
                min={4}
                max={80}
                value={respiratoryRate}
                onChange={(e) => setRespiratoryRate(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-600">SpO2 (%)</span>
              <input
                type="number"
                min={40}
                max={100}
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
          </div>
        </section>

        {/* History & Clinical Examination */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-4 text-xs">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            History & Physical Examination
          </h3>

          <label className="block">
            <span className="font-semibold text-slate-700">Chief Complaints *</span>
            <input
              type="text"
              required
              value={chiefComplaints}
              onChange={(e) => setChiefComplaints(e.target.value)}
              placeholder="Primary symptoms and duration"
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
            />
          </label>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <label className="block">
              <span className="font-semibold text-slate-700">History of Present Illness (HPI)</span>
              <textarea
                rows={3}
                value={hpi}
                onChange={(e) => setHpi(e.target.value)}
                placeholder="Onset, progression, aggravating/relieving factors..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Past Medical History</span>
              <textarea
                rows={3}
                value={pastMedicalHistory}
                onChange={(e) => setPastMedicalHistory(e.target.value)}
                placeholder="Chronic conditions, prior surgeries, allergies, home meds..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <label className="block">
              <span className="font-semibold text-slate-700">General Examination</span>
              <textarea
                rows={3}
                value={generalExam}
                onChange={(e) => setGeneralExam(e.target.value)}
                placeholder="Consciousness, pallor, icterus, cyanosis, clubbing, lymphadenopathy, edema..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">
                Systemic Examination (CVS, RS, CNS, Abdomen)
              </span>
              <textarea
                rows={3}
                value={systemicExam}
                onChange={(e) => setSystemicExam(e.target.value)}
                placeholder="Auscultation, palpation, neurological exam findings..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <label className="block">
              <span className="font-semibold text-slate-700">Key Clinical Findings</span>
              <textarea
                rows={2}
                value={clinicalFindings}
                onChange={(e) => setClinicalFindings(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">
                Provisional Diagnosis (for Attending Review)
              </span>
              <input
                type="text"
                value={provisionalDiagnosis}
                onChange={(e) => setProvisionalDiagnosis(e.target.value)}
                placeholder="Working clinical impression"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <label className="block">
              <span className="font-semibold text-slate-700">Treatment & Monitoring Notes</span>
              <textarea
                rows={3}
                value={treatmentNotes}
                onChange={(e) => setTreatmentNotes(e.target.value)}
                placeholder="Supportive care, fluid charting, monitoring orders pending attending confirmation..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Daily Progress Notes</span>
              <textarea
                rows={3}
                value={dailyProgressNotes}
                onChange={(e) => setDailyProgressNotes(e.target.value)}
                placeholder="Day-to-day ward progress, response to care, morning round updates..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
            <span className="text-slate-500">
              Examining Clinician: <strong className="text-slate-700">{clinicianName}</strong>
            </span>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1976D2] text-white font-semibold hover:bg-[#1565C0] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {isSaving
                ? 'Saving Record...'
                : editingExamId
                  ? 'Update Examination Record'
                  : 'Save Examination Record'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
