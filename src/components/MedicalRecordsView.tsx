import { useEffect, useState } from 'react';
import { FileText, Plus, Search, X } from 'lucide-react';
import {
  FIELD_LIMITS,
  type MedicalRecord,
  type Patient,
  type RecordType,
} from '../types/hospital.ts';

interface MedicalRecordsViewProps {
  patients: Patient[];
  medicalRecords: MedicalRecord[];
  initialPatientId: string | null;
  clinicianName: string;
  onAddRecord: (data: Omit<MedicalRecord, 'id' | 'ownerUid' | 'createdAt'>) => Promise<void>;
}

const RECORD_TYPES: RecordType[] = [
  'Consultation',
  'Medical History',
  'Diagnosis',
  'Medication',
  'Investigation Report',
  'Lab Result',
  'Radiology Report',
  'Doctor Note',
  'Discharge Summary',
];

export function MedicalRecordsView({
  patients,
  medicalRecords,
  initialPatientId,
  clinicianName,
  onAddRecord,
}: MedicalRecordsViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(initialPatientId || 'All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [formPatientId, setFormPatientId] = useState<string>(patients[0]?.id || '');
  const [recordType, setRecordType] = useState<RecordType>('Doctor Note');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [recordedDate, setRecordedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (initialPatientId) {
      setSelectedPatientId(initialPatientId);
      setFormPatientId(initialPatientId);
    } else if (!formPatientId && patients[0]?.id) {
      setFormPatientId(patients[0].id);
    }
  }, [initialPatientId, patients, formPatientId]);

  const filteredRecords = medicalRecords.filter((rec) => {
    const matchesPt = selectedPatientId === 'All' || rec.patientId === selectedPatientId;
    const matchesType = typeFilter === 'All' || rec.recordType === typeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      rec.title.toLowerCase().includes(q) ||
      rec.summary.toLowerCase().includes(q) ||
      rec.patientName.toLowerCase().includes(q) ||
      rec.clinician.toLowerCase().includes(q);
    return matchesPt && matchesType && matchesQuery;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const pt = patients.find((p) => p.id === formPatientId);
    if (!pt) {
      setFormError('Please select a patient.');
      return;
    }
    if (!title.trim() || !summary.trim()) {
      setFormError('Record title and clinical summary are required.');
      return;
    }

    setIsSaving(true);
    try {
      await onAddRecord({
        patientId: pt.id,
        patientName: pt.name,
        recordType,
        title: title.trim().slice(0, FIELD_LIMITS.recordTitle),
        summary: summary.trim().slice(0, FIELD_LIMITS.recordSummary),
        clinician: clinicianName.slice(0, FIELD_LIMITS.name),
        recordedDate,
      });
      setTitle('');
      setSummary('');
      setIsAddOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save medical record.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Centralized Medical Records
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chronological timeline of consultations, medications, lab & radiology reports, and discharge summaries
          </p>
        </div>
        <button
          type="button"
          disabled={patients.length === 0}
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Medical Record
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search medical timeline by title, summary, or clinician..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-[#F5F8FC] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2] focus:bg-white"
          />
        </div>

        <select
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
        >
          <option value="All">All Patients</option>
          {patients.map((pt) => (
            <option key={pt.id} value={pt.id}>
              {pt.name} ({pt.regNumber})
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
        >
          <option value="All">All Record Types</option>
          {RECORD_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {/* Chronological Timeline */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-6">
        {filteredRecords.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No medical record entries match the selected filters.
          </div>
        ) : (
          <div className="relative space-y-6 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
            {filteredRecords.map((rec) => (
              <article key={rec.id} className="relative pl-11">
                <div className="absolute left-0 top-0.5 w-8 h-8 rounded-full bg-white border border-slate-200 text-[#1976D2] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/70">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="text-xs font-mono text-slate-500">
                      {rec.recordedDate} · {rec.recordType} ·{' '}
                      <span className="font-semibold text-slate-800">{rec.patientName}</span>
                    </div>
                    <div className="text-xs text-slate-500">Logged by {rec.clinician}</div>
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 mb-1">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {rec.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Add Record Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Add Clinical Record Entry
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Patient *</span>
                <select
                  value={formPatientId}
                  onChange={(e) => setFormPatientId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {patients.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.name} ({pt.regNumber})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Record Category *</span>
                  <select
                    value={recordType}
                    onChange={(e) => setRecordType(e.target.value as RecordType)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    {RECORD_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Record Date *</span>
                  <input
                    type="date"
                    required
                    value={recordedDate}
                    onChange={(e) => setRecordedDate(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Title *</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cardiology Follow-up Consultation"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700">Clinical Details / Summary *</span>
                <textarea
                  rows={4}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Enter consultation findings, medication updates, lab values, or discharge instructions..."
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-lg bg-[#1976D2] text-white font-semibold hover:bg-[#1565C0] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
