import { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  FileText,
  FlaskConical,
  Plus,
  Search,
  Sparkles,
  Stethoscope,
  UserPlus,
  X,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  HOSPITAL_DEPARTMENTS,
  type Examination,
  type Gender,
  type InvestigationRequest,
  type MedicalRecord,
  type Patient,
  type PatientStatus,
} from '../types/hospital.ts';

interface PatientManagementViewProps {
  patients: Patient[];
  examinations: Examination[];
  medicalRecords: MedicalRecord[];
  investigations: InvestigationRequest[];
  selectedPatientId: string | null;
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  onOpenAddModal: () => void;
  onSelectPatient: (patientId: string | null) => void;
  onCreatePatient: (data: Omit<Patient, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdatePatientStatus: (patientId: string, status: PatientStatus) => Promise<void>;
  onGoToExamine: (patientId: string) => void;
  onGoToOrderTest: (patientId: string) => void;
  onGoToAiAssist: (patientId: string) => void;
}

const STATUS_OPTIONS: PatientStatus[] = [
  'Admitted',
  'Waiting Exam',
  'Under Observation',
  'Critical',
  'Discharged',
];

export function PatientManagementView({
  patients,
  examinations,
  medicalRecords,
  investigations,
  selectedPatientId,
  isAddModalOpen,
  onCloseAddModal,
  onOpenAddModal,
  onSelectPatient,
  onCreatePatient,
  onUpdatePatientStatus,
  onGoToExamine,
  onGoToOrderTest,
  onGoToAiAssist,
}: PatientManagementViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [profileTab, setProfileTab] = useState<'overview' | 'exams' | 'records' | 'investigations'>('overview');

  // New Patient Form State
  const [regNumber, setRegNumber] = useState(() => `HA-2026-${Math.floor(1000 + Math.random() * 9000)}`);
  const [name, setName] = useState('');
  const [age, setAge] = useState('45');
  const [gender, setGender] = useState<Gender>('Male');
  const [contact, setContact] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [admissionDate, setAdmissionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ward, setWard] = useState('Medical Ward 4B');
  const [bedNumber, setBedNumber] = useState('');
  const [department, setDepartment] = useState<string>('Internal Medicine');
  const [diagnosis, setDiagnosis] = useState('');
  const [attendingDoctor, setAttendingDoctor] = useState('Dr. S. Kapoor');
  const [status, setStatus] = useState<PatientStatus>('Waiting Exam');
  const [assignedIntern, setAssignedIntern] = useState('On-Call Medical Intern');
  const [isTodayVisit, setIsTodayVisit] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  const filteredPatients = patients.filter((pt) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      pt.name.toLowerCase().includes(q) ||
      pt.regNumber.toLowerCase().includes(q) ||
      pt.diagnosis.toLowerCase().includes(q) ||
      pt.attendingDoctor.toLowerCase().includes(q) ||
      pt.ward.toLowerCase().includes(q);
    const matchesDept = deptFilter === 'All' || pt.department === deptFilter;
    const matchesStatus = statusFilter === 'All' || pt.status === statusFilter;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !regNumber.trim() || !ward.trim() || !bedNumber.trim() || !attendingDoctor.trim()) {
      setFormError('Please fill in patient name, registration number, ward, bed, and attending doctor.');
      return;
    }

    const parsedAge = Number(age);
    if (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 130) {
      setFormError('Age must be between 0 and 130.');
      return;
    }

    setIsSaving(true);
    try {
      await onCreatePatient({
        regNumber: regNumber.trim().slice(0, FIELD_LIMITS.regNumber),
        name: name.trim().slice(0, FIELD_LIMITS.name),
        age: parsedAge,
        gender,
        contact: contact.trim().slice(0, FIELD_LIMITS.contact),
        emergencyContact: emergencyContact.trim().slice(0, FIELD_LIMITS.contact),
        admissionDate,
        ward: ward.trim().slice(0, FIELD_LIMITS.ward),
        bedNumber: bedNumber.trim().slice(0, FIELD_LIMITS.bedNumber),
        department: department.slice(0, FIELD_LIMITS.department),
        diagnosis: diagnosis.trim().slice(0, FIELD_LIMITS.diagnosis),
        attendingDoctor: attendingDoctor.trim().slice(0, FIELD_LIMITS.name),
        status,
        assignedIntern: assignedIntern.trim().slice(0, FIELD_LIMITS.name),
        isTodayVisit,
      });
      setName('');
      setContact('');
      setEmergencyContact('');
      setBedNumber('');
      setDiagnosis('');
      setRegNumber(`HA-2026-${Math.floor(1000 + Math.random() * 9000)}`);
      onCloseAddModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not register patient.');
    } finally {
      setIsSaving(false);
    }
  };

  // Detailed Patient Profile View
  if (selectedPatient) {
    const ptExams = examinations.filter((e) => e.patientId === selectedPatient.id);
    const ptRecords = medicalRecords.filter((r) => r.patientId === selectedPatient.id);
    const ptInvestigations = investigations.filter((i) => i.patientId === selectedPatient.id);
    const latestExam = ptExams[0];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectPatient(null)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Patient Directory
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onGoToExamine(selectedPatient.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] transition-colors cursor-pointer"
            >
              <Stethoscope className="w-4 h-4" />
              Examine Patient
            </button>
            <button
              type="button"
              onClick={() => onGoToOrderTest(selectedPatient.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14B8A6] text-white text-xs font-semibold hover:bg-[#0D9488] transition-colors cursor-pointer"
            >
              <FlaskConical className="w-4 h-4" />
              Configure Investigations
            </button>
            <button
              type="button"
              onClick={() => onGoToAiAssist(selectedPatient.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#1976D2]" />
              AI Handover / Summary
            </button>
          </div>
        </div>

        {/* Patient Header Card */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-mono text-slate-500 mb-1">
                {selectedPatient.regNumber} · Admitted {selectedPatient.admissionDate} ·{' '}
                {selectedPatient.department}
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {selectedPatient.name}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {selectedPatient.age} years · {selectedPatient.gender} · {selectedPatient.ward} (Bed{' '}
                {selectedPatient.bedNumber}) · Attending: {selectedPatient.attendingDoctor}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-slate-500">
                Status
                <select
                  value={selectedPatient.status}
                  onChange={(e) =>
                    void onUpdatePatientStatus(selectedPatient.id, e.target.value as PatientStatus)
                  }
                  className="ml-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-slate-500 mb-0.5">Working Diagnosis</div>
              <div className="font-semibold text-slate-900">
                {selectedPatient.diagnosis || 'Pending evaluation'}
              </div>
            </div>
            <div>
              <div className="text-slate-500 mb-0.5">Patient Contact</div>
              <div className="font-medium text-slate-800">{selectedPatient.contact || 'Not recorded'}</div>
            </div>
            <div>
              <div className="text-slate-500 mb-0.5">Emergency Contact</div>
              <div className="font-medium text-slate-800">
                {selectedPatient.emergencyContact || 'Not recorded'}
              </div>
            </div>
            <div>
              <div className="text-slate-500 mb-0.5">Assigned Intern</div>
              <div className="font-medium text-slate-800">
                {selectedPatient.assignedIntern || 'Ward Intern'}
              </div>
            </div>
          </div>
        </section>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl w-fit">
          {(
            [
              { id: 'overview', label: 'Clinical Overview' },
              { id: 'exams', label: `Examinations (${ptExams.length})` },
              { id: 'records', label: `Medical Records (${ptRecords.length})` },
              { id: 'investigations', label: `Investigations (${ptInvestigations.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setProfileTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                profileTab === tab.id
                  ? 'bg-[#1976D2] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {profileTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200/80 rounded-xl p-5">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
                Latest Vital Signs & Examination Summary
              </h3>
              {latestExam ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    <div className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/70">
                      <div className="text-[11px] text-slate-500">BP (mmHg)</div>
                      <div className="font-mono text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {latestExam.bpSystolic}/{latestExam.bpDiastolic}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/70">
                      <div className="text-[11px] text-slate-500">Pulse (bpm)</div>
                      <div className="font-mono text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {latestExam.pulse}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/70">
                      <div className="text-[11px] text-slate-500">Temp (°C)</div>
                      <div className="font-mono text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {latestExam.temperature}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/70">
                      <div className="text-[11px] text-slate-500">Resp (/min)</div>
                      <div className="font-mono text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {latestExam.respiratoryRate}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/70">
                      <div className="text-[11px] text-slate-500">SpO2 (%)</div>
                      <div className="font-mono text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {latestExam.spo2}%
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-700 space-y-2">
                    <p>
                      <span className="font-semibold text-slate-900">Chief Complaints:</span>{' '}
                      {latestExam.chiefComplaints}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">Clinical Findings:</span>{' '}
                      {latestExam.clinicalFindings || 'Not recorded'}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">Daily Progress Note:</span>{' '}
                      {latestExam.dailyProgressNotes || 'Not recorded'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-slate-500">
                  No examination recorded yet. Click &ldquo;Examine Patient&rdquo; to document vitals and findings.
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200/80 rounded-xl p-5">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
                Investigation Orders & Results
              </h3>
              {ptInvestigations.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-500">
                  No diagnostic investigations configured for this patient.
                </div>
              ) : (
                <div className="space-y-3">
                  {ptInvestigations.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3.5 rounded-lg bg-[#F5F8FC] border border-slate-200/80"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-900">
                          {inv.tests.join(', ')}
                        </span>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            inv.urgency === 'STAT'
                              ? 'text-red-700'
                              : inv.urgency === 'Urgent'
                                ? 'text-amber-700'
                                : 'text-[#1976D2]'
                          }`}
                        >
                          {inv.urgency} · {inv.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        Indication: {inv.clinicalIndication}
                      </div>
                      {inv.resultsSummary && (
                        <div className="mt-2 pt-2 border-t border-slate-200/80 text-xs text-slate-800">
                          <span className="font-semibold">Results:</span> {inv.resultsSummary}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {profileTab === 'exams' && (
          <section className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
            {ptExams.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No examinations recorded yet.</p>
            ) : (
              ptExams.map((exam) => (
                <div key={exam.id} className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-semibold text-sm text-slate-900">
                      {exam.provisionalDiagnosis || exam.chiefComplaints}
                    </span>
                    <span className="font-mono text-slate-500">Examined by {exam.examinedBy}</span>
                  </div>
                  <div className="font-mono text-slate-700 tabular-nums">
                    BP {exam.bpSystolic}/{exam.bpDiastolic} mmHg · Pulse {exam.pulse} bpm · Temp{' '}
                    {exam.temperature}°C · RR {exam.respiratoryRate}/min · SpO2 {exam.spo2}%
                  </div>
                  <p className="text-slate-700">
                    <span className="font-semibold">HPI:</span> {exam.hpi || '—'}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Systemic Exam:</span> {exam.systemicExam || '—'}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Treatment & Progress:</span>{' '}
                    {exam.treatmentNotes} {exam.dailyProgressNotes}
                  </p>
                </div>
              ))
            )}
          </section>
        )}

        {profileTab === 'records' && (
          <section className="bg-white border border-slate-200/80 rounded-xl p-5">
            {ptRecords.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No medical records logged yet.</p>
            ) : (
              <div className="space-y-4">
                {ptRecords.map((rec) => (
                  <div key={rec.id} className="flex gap-4 pb-4 border-b border-slate-100 last:border-0">
                    <div className="w-8 h-8 rounded-lg bg-[#1976D2]/10 text-[#1976D2] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-900">{rec.title}</span>
                        <span className="text-xs font-mono text-slate-500">
                          {rec.recordType} · {rec.recordedDate}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{rec.summary}</p>
                      <div className="text-[11px] text-slate-500 mt-1">Clinician: {rec.clinician}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {profileTab === 'investigations' && (
          <section className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-3">
            {ptInvestigations.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No investigation requests for this patient.
              </p>
            ) : (
              ptInvestigations.map((inv) => (
                <div key={inv.id} className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200/80 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">{inv.tests.join(', ')}</span>
                    <span className="font-semibold text-[#1976D2]">
                      {inv.urgency} · {inv.status}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Categories: {inv.categories.join(' · ')} · Requested {inv.requestedDate}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Indication:</span> {inv.clinicalIndication}
                  </p>
                  {inv.authorizedBy && (
                    <p className="text-emerald-700 font-medium">
                      Authorized by {inv.authorizedBy} ({inv.authorizedRole})
                    </p>
                  )}
                  {inv.resultsSummary && (
                    <p className="text-slate-900 pt-1">
                      <span className="font-semibold">Result Report:</span> {inv.resultsSummary}
                    </p>
                  )}
                </div>
              ))
            )}
          </section>
        )}
      </div>
    );
  }

  // Patient List View
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Patient Directory</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Search admissions, filter by ward status, and open detailed clinical profiles
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Add New Patient
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by patient name, Reg No, diagnosis, ward, or doctor..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-[#F5F8FC] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2] focus:bg-white"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
        >
          <option value="All">All Departments</option>
          {HOSPITAL_DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
        >
          <option value="All">All Statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {/* Patients Table */}
      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        {filteredPatients.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-3">
              No patients match your current search or filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDeptFilter('All');
                setStatusFilter('All');
              }}
              className="text-xs font-semibold text-[#1976D2] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F5F8FC] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Reg No</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Ward / Bed</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Diagnosis</th>
                  <th className="py-3 px-4">Attending</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPatients.map((pt) => (
                  <tr
                    key={pt.id}
                    onClick={() => onSelectPatient(pt.id)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {pt.regNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{pt.name}</div>
                      <div className="text-xs text-slate-500">
                        {pt.age}y · {pt.gender}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {pt.ward} · {pt.bedNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{pt.department}</td>
                    <td className="py-3 px-4 text-xs text-slate-700 max-w-xs truncate">
                      {pt.diagnosis || 'Pending exam'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {pt.attendingDoctor}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          pt.status === 'Critical'
                            ? 'text-red-700'
                            : pt.status === 'Waiting Exam'
                              ? 'text-amber-700'
                              : pt.status === 'Discharged'
                                ? 'text-emerald-700'
                                : 'text-[#1976D2]'
                        }`}
                      >
                        {pt.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Patient Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Register New Patient
                </h3>
                <p className="text-xs text-slate-500">
                  Enter admission details, ward assignment, and attending physician
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseAddModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Registration Number *</span>
                  <input
                    type="text"
                    required
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Full Patient Name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Robert Miller"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Age *</span>
                  <input
                    type="number"
                    min={0}
                    max={130}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Gender *</span>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Admission Date *</span>
                  <input
                    type="date"
                    required
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Contact Phone</span>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="+1 (555) 010-2020"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Emergency Contact</span>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Next of kin & phone"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Department *</span>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  >
                    {HOSPITAL_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Ward *</span>
                  <input
                    type="text"
                    required
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Bed Number *</span>
                  <input
                    type="text"
                    required
                    value={bedNumber}
                    onChange={(e) => setBedNumber(e.target.value)}
                    placeholder="e.g. 4B-09"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Attending Doctor *</span>
                  <input
                    type="text"
                    required
                    value={attendingDoctor}
                    onChange={(e) => setAttendingDoctor(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Initial Status *</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PatientStatus)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Assigned Intern</span>
                  <input
                    type="text"
                    value={assignedIntern}
                    onChange={(e) => setAssignedIntern(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                  />
                </label>
                <label className="flex items-center gap-2 pt-6 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTodayVisit}
                    onChange={(e) => setIsTodayVisit(e.target.checked)}
                    className="rounded border-slate-300 text-[#1976D2]"
                  />
                  <span className="font-medium text-slate-700">Count in Today&apos;s Visits</span>
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Admission Diagnosis / Reason</span>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="Primary admission reason or provisional working diagnosis"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                />
              </label>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseAddModal}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1976D2] text-white font-semibold hover:bg-[#1565C0] disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {isSaving ? 'Registering...' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
