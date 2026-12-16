export type PatientStatus =
  | 'Admitted'
  | 'Waiting Exam'
  | 'Under Observation'
  | 'Critical'
  | 'Discharged';

export type Gender = 'Male' | 'Female' | 'Other';

export type RecordType =
  | 'Consultation'
  | 'Medical History'
  | 'Diagnosis'
  | 'Medication'
  | 'Investigation Report'
  | 'Lab Result'
  | 'Radiology Report'
  | 'Doctor Note'
  | 'Discharge Summary';

export type InvestigationUrgency = 'Routine' | 'Urgent' | 'STAT';

export type InvestigationStatus =
  | 'Pending Authorization'
  | 'Authorized - Sent to Dept'
  | 'Completed'
  | 'Cancelled';

export type CatalogDepartment = 'Laboratory' | 'Radiology' | 'Cardiology';

export type TaskType = 'Examination' | 'Documentation' | 'Investigation' | 'Follow-Up' | 'Handover';

export type TaskPriority = 'Normal' | 'High' | 'Urgent';

export type NavSection =
  | 'dashboard'
  | 'patients'
  | 'examination'
  | 'records'
  | 'investigations'
  | 'intern-work'
  | 'ai-assistant';

export const INVESTIGATION_CATEGORIES = [
  'Complete Blood Count (CBC)',
  'Renal Function Test (RFT)',
  'Liver Function Test (LFT)',
  'Electrolytes',
  'Blood Sugar',
  'Urine Routine',
  'Thyroid Profile',
  'Lipid Profile',
  'ECG',
  'X-ray',
  'Ultrasound',
  'CT Scan',
  'MRI',
  'Other Laboratory Investigations',
] as const;

export const HOSPITAL_DEPARTMENTS = [
  'Internal Medicine',
  'Cardiology',
  'General Surgery',
  'Pulmonology',
  'Neurology',
  'Orthopedics',
  'Emergency Medicine',
  'Pediatrics',
] as const;

// Validation Synchronicity limits matching firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  id: 64,
  regNumber: 40,
  name: 120,
  contact: 120,
  ward: 60,
  bedNumber: 30,
  department: 80,
  diagnosis: 300,
  chiefComplaints: 1000,
  hpi: 3000,
  pastMedicalHistory: 2000,
  generalExam: 1500,
  systemicExam: 2500,
  clinicalFindings: 2500,
  provisionalDiagnosis: 500,
  treatmentNotes: 2500,
  dailyProgressNotes: 3000,
  recordTitle: 200,
  recordSummary: 4000,
  clinicalIndication: 1000,
  specialInstructions: 1000,
  resultsSummary: 4000,
  taskTitle: 240,
  taskNotes: 1000,
} as const;

export interface Patient {
  id: string;
  ownerUid: string;
  regNumber: string;
  name: string;
  age: number;
  gender: Gender;
  contact: string;
  emergencyContact: string;
  admissionDate: string;
  ward: string;
  bedNumber: string;
  department: string;
  diagnosis: string;
  attendingDoctor: string;
  status: PatientStatus;
  assignedIntern: string;
  isTodayVisit: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Examination {
  id: string;
  ownerUid: string;
  patientId: string;
  patientName: string;
  regNumber: string;
  chiefComplaints: string;
  hpi: string;
  pastMedicalHistory: string;
  generalExam: string;
  bpSystolic: number;
  bpDiastolic: number;
  pulse: number;
  temperature: number;
  respiratoryRate: number;
  spo2: number;
  systemicExam: string;
  clinicalFindings: string;
  provisionalDiagnosis: string;
  treatmentNotes: string;
  dailyProgressNotes: string;
  examinedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MedicalRecord {
  id: string;
  ownerUid: string;
  patientId: string;
  patientName: string;
  recordType: RecordType;
  title: string;
  summary: string;
  clinician: string;
  recordedDate: string;
  createdAt?: unknown;
}

export interface InvestigationRequest {
  id: string;
  ownerUid: string;
  patientId: string;
  patientName: string;
  regNumber: string;
  tests: string[];
  categories: string[];
  clinicalIndication: string;
  urgency: InvestigationUrgency;
  specialInstructions: string;
  status: InvestigationStatus;
  requestedBy: string;
  authorizedBy: string;
  authorizedRole: string;
  resultsSummary: string;
  requestedDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvestigationCatalogItem {
  id: string;
  ownerUid: string;
  code: string;
  name: string;
  category: string;
  department: CatalogDepartment;
  sampleOrModality: string;
  prepInstructions: string;
  turnaroundTime: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InternTask {
  id: string;
  ownerUid: string;
  patientId: string;
  patientName: string;
  taskType: TaskType;
  title: string;
  notes: string;
  priority: TaskPriority;
  dueTime: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
