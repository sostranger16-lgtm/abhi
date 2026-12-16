import {
  type CatalogDepartment,
  type InvestigationUrgency,
  type InvestigationStatus,
  type PatientStatus,
  type RecordType,
  type TaskPriority,
  type TaskType,
} from '../types/hospital.ts';

export interface CatalogTemplate {
  code: string;
  name: string;
  category: string;
  department: CatalogDepartment;
  sampleOrModality: string;
  prepInstructions: string;
  turnaroundTime: string;
}

export const DEFAULT_INVESTIGATION_CATALOG: CatalogTemplate[] = [
  {
    code: 'CBC-01',
    name: 'Complete Blood Count with Differential (CBC)',
    category: 'Complete Blood Count (CBC)',
    department: 'Laboratory',
    sampleOrModality: 'EDTA Whole Blood (Lavender Top)',
    prepInstructions: 'No fasting required. Invert tube gently 8 times.',
    turnaroundTime: '45 mins',
  },
  {
    code: 'CBC-02',
    name: 'Peripheral Blood Smear & Reticulocyte Count',
    category: 'Complete Blood Count (CBC)',
    department: 'Laboratory',
    sampleOrModality: 'EDTA Whole Blood',
    prepInstructions: 'Include brief clinical history on requisition.',
    turnaroundTime: '2 hours',
  },
  {
    code: 'RFT-01',
    name: 'Renal Function Test Panel (BUN, Creatinine, eGFR)',
    category: 'Renal Function Test (RFT)',
    department: 'Laboratory',
    sampleOrModality: 'Serum (SST Gold Top)',
    prepInstructions: 'Ensure hydration status noted.',
    turnaroundTime: '60 mins',
  },
  {
    code: 'RFT-02',
    name: 'Serum Uric Acid & Creatinine Clearance',
    category: 'Renal Function Test (RFT)',
    department: 'Laboratory',
    sampleOrModality: 'Serum + 24h Urine',
    prepInstructions: 'Record 24-hour urine volume accurately.',
    turnaroundTime: '4 hours',
  },
  {
    code: 'LFT-01',
    name: 'Liver Function Test Panel (ALT, AST, ALP, Bilirubin, Albumin)',
    category: 'Liver Function Test (LFT)',
    department: 'Laboratory',
    sampleOrModality: 'Serum (SST Gold Top)',
    prepInstructions: 'Avoid hemolysis during venipuncture.',
    turnaroundTime: '60 mins',
  },
  {
    code: 'LFT-02',
    name: 'GGT & Coagulation Profile (PT/INR)',
    category: 'Liver Function Test (LFT)',
    department: 'Laboratory',
    sampleOrModality: 'Citrate Plasma + Serum',
    prepInstructions: 'Fill citrate tube strictly to mark.',
    turnaroundTime: '90 mins',
  },
  {
    code: 'ELEC-01',
    name: 'Serum Electrolytes (Na+, K+, Cl-, HCO3-)',
    category: 'Electrolytes',
    department: 'Laboratory',
    sampleOrModality: 'Heparinized Plasma / Serum',
    prepInstructions: 'Avoid prolonged tourniquet application.',
    turnaroundTime: '45 mins',
  },
  {
    code: 'ELEC-02',
    name: 'Calcium, Magnesium & Phosphorus Panel',
    category: 'Electrolytes',
    department: 'Laboratory',
    sampleOrModality: 'Serum (SST Gold Top)',
    prepInstructions: 'Morning fasting sample preferred.',
    turnaroundTime: '90 mins',
  },
  {
    code: 'GLUC-01',
    name: 'Fasting Blood Glucose (FBG)',
    category: 'Blood Sugar',
    department: 'Laboratory',
    sampleOrModality: 'Sodium Fluoride (Grey Top)',
    prepInstructions: '8-10 hours overnight fast required.',
    turnaroundTime: '45 mins',
  },
  {
    code: 'GLUC-02',
    name: 'HbA1c (Glycated Hemoglobin) & Random Blood Sugar',
    category: 'Blood Sugar',
    department: 'Laboratory',
    sampleOrModality: 'EDTA + Fluoride Tube',
    prepInstructions: 'No fasting required for HbA1c.',
    turnaroundTime: '2 hours',
  },
  {
    code: 'URN-01',
    name: 'Urine Routine & Microscopy (Urinalysis)',
    category: 'Urine Routine',
    department: 'Laboratory',
    sampleOrModality: 'Midstream Clean-Catch Urine',
    prepInstructions: 'Deliver to lab within 1 hour of collection.',
    turnaroundTime: '45 mins',
  },
  {
    code: 'URN-02',
    name: 'Urine Culture & Antibiotic Sensitivity',
    category: 'Urine Routine',
    department: 'Laboratory',
    sampleOrModality: 'Sterile Container Midstream Urine',
    prepInstructions: 'Collect prior to initiating antibiotics if feasible.',
    turnaroundTime: '24-48 hours',
  },
  {
    code: 'THY-01',
    name: 'Thyroid Profile (TSH, Free T3, Free T4)',
    category: 'Thyroid Profile',
    department: 'Laboratory',
    sampleOrModality: 'Serum (SST Gold Top)',
    prepInstructions: 'Note current levothyroxine or antithyroid therapy.',
    turnaroundTime: '3 hours',
  },
  {
    code: 'LIP-01',
    name: 'Fasting Lipid Profile (Total Chol, LDL, HDL, TG)',
    category: 'Lipid Profile',
    department: 'Laboratory',
    sampleOrModality: 'Serum (SST Gold Top)',
    prepInstructions: '10-12 hours fasting recommended.',
    turnaroundTime: '2 hours',
  },
  {
    code: 'ECG-01',
    name: '12-Lead Resting Electrocardiogram (ECG)',
    category: 'ECG',
    department: 'Cardiology',
    sampleOrModality: 'Bedside / Cardiology ECG Unit',
    prepInstructions: 'Ensure supine resting position for 5 minutes prior.',
    turnaroundTime: '15 mins',
  },
  {
    code: 'ECG-02',
    name: '24-Hour Holter Ambulatory ECG Monitoring',
    category: 'ECG',
    department: 'Cardiology',
    sampleOrModality: 'Wearable Holter Lead Monitor',
    prepInstructions: 'Instruct patient to keep diary of symptoms.',
    turnaroundTime: '24 hours',
  },
  {
    code: 'XRAY-01',
    name: 'Chest X-Ray (PA / Portable AP View)',
    category: 'X-ray',
    department: 'Radiology',
    sampleOrModality: 'Digital Radiography',
    prepInstructions: 'Remove metallic objects; specify portable if unstable.',
    turnaroundTime: '45 mins',
  },
  {
    code: 'XRAY-02',
    name: 'Abdominal X-Ray (Erect & Supine)',
    category: 'X-ray',
    department: 'Radiology',
    sampleOrModality: 'Digital Radiography',
    prepInstructions: 'Check pregnancy status in patients of childbearing age.',
    turnaroundTime: '60 mins',
  },
  {
    code: 'USG-01',
    name: 'Ultrasound Whole Abdomen & Pelvis',
    category: 'Ultrasound',
    department: 'Radiology',
    sampleOrModality: 'B-Mode & Doppler Ultrasound',
    prepInstructions: '6 hours fasting and full urinary bladder.',
    turnaroundTime: '2 hours',
  },
  {
    code: 'USG-02',
    name: 'Venous Doppler Lower Limb (DVT Rule-Out)',
    category: 'Ultrasound',
    department: 'Radiology',
    sampleOrModality: 'Duplex Vascular Ultrasound',
    prepInstructions: 'Specify unilateral vs bilateral limb.',
    turnaroundTime: '90 mins',
  },
  {
    code: 'CT-01',
    name: 'CT Brain (Non-Contrast)',
    category: 'CT Scan',
    department: 'Radiology',
    sampleOrModality: 'Multidetector CT',
    prepInstructions: 'Urgent stroke / trauma triage protocol if STAT.',
    turnaroundTime: '30 mins',
  },
  {
    code: 'CT-02',
    name: 'CT Chest / Abdomen with IV Contrast',
    category: 'CT Scan',
    department: 'Radiology',
    sampleOrModality: 'Contrast-Enhanced CT',
    prepInstructions: 'Verify baseline eGFR/creatinine & iodine allergy before contrast.',
    turnaroundTime: '2 hours',
  },
  {
    code: 'MRI-01',
    name: 'MRI Brain & MRA Intracranial',
    category: 'MRI',
    department: 'Radiology',
    sampleOrModality: '1.5T / 3T MRI Scanner',
    prepInstructions: 'Complete ferromagnetic implant / pacemaker safety checklist.',
    turnaroundTime: '4 hours',
  },
  {
    code: 'MRI-02',
    name: 'MRI Spine (Cervical / Lumbar)',
    category: 'MRI',
    department: 'Radiology',
    sampleOrModality: '1.5T / 3T MRI Scanner',
    prepInstructions: 'Check claustrophobia & metal safety screening.',
    turnaroundTime: '4 hours',
  },
  {
    code: 'LAB-01',
    name: 'Cardiac Troponin I (High-Sensitivity) & D-Dimer',
    category: 'Other Laboratory Investigations',
    department: 'Laboratory',
    sampleOrModality: 'Heparinized Plasma / Citrate',
    prepInstructions: 'Note symptom onset timestamp for serial troponin.',
    turnaroundTime: '30 mins',
  },
  {
    code: 'LAB-02',
    name: 'CRP, Procalcitonin & Blood Culture (2 Sets)',
    category: 'Other Laboratory Investigations',
    department: 'Laboratory',
    sampleOrModality: 'Aerobic + Anaerobic Bottles & Serum',
    prepInstructions: 'Strict aseptic prep from 2 separate venipuncture sites.',
    turnaroundTime: '2 hours (CRP) / 48h (Culture)',
  },
];

export interface SamplePatientSeed {
  id: string;
  regNumber: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  contact: string;
  emergencyContact: string;
  admissionOffsetDays: number;
  ward: string;
  bedNumber: string;
  department: string;
  diagnosis: string;
  attendingDoctor: string;
  status: PatientStatus;
  isTodayVisit: boolean;
  exam: {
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
  };
  record: {
    recordType: RecordType;
    title: string;
    summary: string;
  };
  investigation: {
    tests: string[];
    categories: string[];
    clinicalIndication: string;
    urgency: InvestigationUrgency;
    specialInstructions: string;
    status: InvestigationStatus;
    authorizedBy: string;
    authorizedRole: string;
    resultsSummary: string;
  };
  task: {
    taskType: TaskType;
    title: string;
    notes: string;
    priority: TaskPriority;
    dueTime: string;
    completed: boolean;
  };
}

export const SAMPLE_PATIENTS_SEED: SamplePatientSeed[] = [
  {
    id: 'pt_sample_01',
    regNumber: 'HA-2026-0412',
    name: 'Eleanor Vance',
    age: 67,
    gender: 'Female',
    contact: '+1 (555) 234-8910',
    emergencyContact: 'Marcus Vance (Son) · +1 (555) 234-8911',
    admissionOffsetDays: 1,
    ward: 'Cardiology ICU',
    bedNumber: 'C-04',
    department: 'Cardiology',
    diagnosis: 'Acute Decompensated Heart Failure (NYHA Class III)',
    attendingDoctor: 'Dr. R. Subramanian',
    status: 'Critical',
    isTodayVisit: true,
    exam: {
      chiefComplaints: 'Progressive dyspnea on exertion and orthopnea over 3 days.',
      hpi: '67F with known ischemic cardiomyopathy presenting with worsening lower extremity edema and paroxysmal nocturnal dyspnea.',
      pastMedicalHistory: 'Hypertension, Type 2 Diabetes Mellitus, Prior NSTEMI (2023).',
      generalExam: 'Alert, mild tachypnea, bilateral pitting pedal edema up to mid-shin, JVP elevated.',
      bpSystolic: 158,
      bpDiastolic: 94,
      pulse: 108,
      temperature: 37.1,
      respiratoryRate: 24,
      spo2: 91,
      systemicExam: 'CVS: S1 S2 heard, S3 gallop present. RS: Bibasilar fine inspiratory crackles.',
      clinicalFindings: 'Pulmonary congestion with mild hypoxia requiring nasal cannula O2.',
      provisionalDiagnosis: 'Acute Decompensated Heart Failure',
      treatmentNotes: 'Strict input/output charting, daily weight monitoring, awaiting attending diuretic review.',
      dailyProgressNotes: 'O2 2L/min via nasal cannula. Urine output 900 mL over past 12 hours.',
    },
    record: {
      recordType: 'Consultation',
      title: 'Cardiology Attending Admission Note',
      summary: 'Admitted to Cardiology ICU bed C-04 for acute volume overload. Serial troponins and BNP ordered for attending sign-off.',
    },
    investigation: {
      tests: [
        '12-Lead Resting Electrocardiogram (ECG)',
        'Cardiac Troponin I (High-Sensitivity) & D-Dimer',
        'Renal Function Test Panel (BUN, Creatinine, eGFR)',
      ],
      categories: ['ECG', 'Other Laboratory Investigations', 'Renal Function Test (RFT)'],
      clinicalIndication: 'Evaluate acute dyspnea, rule out ACS, and check baseline renal function prior to diuresis.',
      urgency: 'STAT',
      specialInstructions: 'Bedside portable ECG preferred; notify senior resident immediately once Troponin results return.',
      status: 'Authorized - Sent to Dept',
      authorizedBy: 'Dr. R. Subramanian',
      authorizedRole: 'Attending Cardiologist',
      resultsSummary: 'ECG: Sinus tachycardia 108 bpm, old inferior Q waves, no acute ST elevation. Creatinine 1.3 mg/dL, eGFR 49.',
    },
    task: {
      taskType: 'Examination',
      title: 'Repeat evening fluid balance & SpO2 check for Eleanor Vance',
      notes: 'Verify 12h urine output chart and document respiratory rate prior to night handover.',
      priority: 'Urgent',
      dueTime: '18:00',
      completed: false,
    },
  },
  {
    id: 'pt_sample_02',
    regNumber: 'HA-2026-0415',
    name: 'David Chen',
    age: 44,
    gender: 'Male',
    contact: '+1 (555) 482-1192',
    emergencyContact: 'Mei Chen (Spouse) · +1 (555) 482-1193',
    admissionOffsetDays: 0,
    ward: 'Medical Ward 3A',
    bedNumber: '3A-11',
    department: 'Pulmonology',
    diagnosis: 'Community-Acquired Pneumonia (Right Lower Lobe)',
    attendingDoctor: 'Dr. M. Alverez',
    status: 'Waiting Exam',
    isTodayVisit: true,
    exam: {
      chiefComplaints: 'Productive cough with yellow sputum and fever for 4 days.',
      hpi: '44M otherwise healthy presenting with pleuritic right-sided chest pain and fever peaking at 38.6 C.',
      pastMedicalHistory: 'No chronic illnesses. Non-smoker.',
      generalExam: 'Febrile, oriented x3, no cyanosis or clubbing.',
      bpSystolic: 122,
      bpDiastolic: 76,
      pulse: 98,
      temperature: 38.5,
      respiratoryRate: 20,
      spo2: 95,
      systemicExam: 'RS: Bronchial breath sounds and dullness on percussion at right lung base.',
      clinicalFindings: 'Right lower zone consolidation pattern on auscultation.',
      provisionalDiagnosis: 'Community-Acquired Pneumonia',
      treatmentNotes: 'Oral hydration encouraged; awaiting attending antimicrobial confirmation.',
      dailyProgressNotes: 'Admitted via Emergency triage today. Pending chest radiograph review.',
    },
    record: {
      recordType: 'Radiology Report',
      title: 'Emergency Triage Chest Radiograph Request',
      summary: 'PA chest X-ray requested to evaluate right lower lobe opacity and rule out parapneumonic effusion.',
    },
    investigation: {
      tests: [
        'Complete Blood Count with Differential (CBC)',
        'Chest X-Ray (PA / Portable AP View)',
        'CRP, Procalcitonin & Blood Culture (2 Sets)',
      ],
      categories: ['Complete Blood Count (CBC)', 'X-ray', 'Other Laboratory Investigations'],
      clinicalIndication: 'Fever with productive cough and focal right basal crackles; confirm infiltrate.',
      urgency: 'Urgent',
      specialInstructions: 'Collect blood cultures before antibiotic initiation.',
      status: 'Pending Authorization',
      authorizedBy: '',
      authorizedRole: '',
      resultsSummary: '',
    },
    task: {
      taskType: 'Investigation',
      title: 'Obtain attending authorization for David Chen Chest X-Ray & CBC',
      notes: 'Present admission findings to Dr. Alverez on afternoon rounds.',
      priority: 'High',
      dueTime: '15:30',
      completed: false,
    },
  },
  {
    id: 'pt_sample_03',
    regNumber: 'HA-2026-0409',
    name: 'Priya Nair',
    age: 52,
    gender: 'Female',
    contact: '+1 (555) 730-4401',
    emergencyContact: 'Arjun Nair (Spouse) · +1 (555) 730-4402',
    admissionOffsetDays: 2,
    ward: 'Surgical Ward 2B',
    bedNumber: '2B-07',
    department: 'General Surgery',
    diagnosis: 'Acute Calculous Cholecystitis (Post-Op Day 1)',
    attendingDoctor: 'Dr. K. Patel',
    status: 'Admitted',
    isTodayVisit: true,
    exam: {
      chiefComplaints: 'Mild incisional discomfort post laparoscopic cholecystectomy.',
      hpi: '52F underwent uncomplicated laparoscopic cholecystectomy yesterday. Tolerating clear liquids.',
      pastMedicalHistory: 'Hypothyroidism on replacement.',
      generalExam: 'Afebrile, comfortable, port-site dressings dry and intact.',
      bpSystolic: 118,
      bpDiastolic: 74,
      pulse: 78,
      temperature: 36.8,
      respiratoryRate: 16,
      spo2: 98,
      systemicExam: 'Abdomen: Soft, mild port-site tenderness, bowel sounds present.',
      clinicalFindings: 'Routine post-operative recovery on track.',
      provisionalDiagnosis: 'Post-Laparoscopic Cholecystectomy Recovery',
      treatmentNotes: 'Continue early ambulation and incentive spirometry.',
      dailyProgressNotes: 'POD 1: Ambulating in hallway, passing flatus, tolerating sips.',
    },
    record: {
      recordType: 'Doctor Note',
      title: 'Post-Operative Day 1 Surgical Progress Note',
      summary: 'Afebrile with clean dressings and return of bowel sounds. Plan for step-up diet after attending round.',
    },
    investigation: {
      tests: ['Liver Function Test Panel (ALT, AST, ALP, Bilirubin, Albumin)'],
      categories: ['Liver Function Test (LFT)'],
      clinicalIndication: 'Post-operative biliary enzyme trend verification.',
      urgency: 'Routine',
      specialInstructions: 'Morning phlebotomy draw.',
      status: 'Completed',
      authorizedBy: 'Dr. K. Patel',
      authorizedRole: 'Attending General Surgeon',
      resultsSummary: 'Total Bilirubin 0.9 mg/dL, AST 31 U/L, ALT 34 U/L, ALP 88 U/L — trending down toward baseline.',
    },
    task: {
      taskType: 'Documentation',
      title: 'Draft POD 2 discharge readiness checklist for Priya Nair',
      notes: 'Include thyroid medication reconciliation and wound care instructions.',
      priority: 'Normal',
      dueTime: '17:00',
      completed: true,
    },
  },
  {
    id: 'pt_sample_04',
    regNumber: 'HA-2026-0418',
    name: 'Samuel Okafor',
    age: 59,
    gender: 'Male',
    contact: '+1 (555) 619-3302',
    emergencyContact: 'Grace Okafor (Daughter) · +1 (555) 619-3305',
    admissionOffsetDays: 0,
    ward: 'Neurology Unit',
    bedNumber: 'N-02',
    department: 'Neurology',
    diagnosis: 'Transient Ischemic Attack — Workup in Progress',
    attendingDoctor: 'Dr. L. Novak',
    status: 'Under Observation',
    isTodayVisit: true,
    exam: {
      chiefComplaints: 'Transient left arm weakness lasting 25 minutes earlier today.',
      hpi: '59M with hypertension experienced sudden left upper extremity weakness and slurred speech that resolved fully prior to arrival.',
      pastMedicalHistory: 'Hypertension, Hyperlipidemia.',
      generalExam: 'Alert, oriented x3, blood pressure elevated.',
      bpSystolic: 164,
      bpDiastolic: 96,
      pulse: 84,
      temperature: 36.9,
      respiratoryRate: 17,
      spo2: 97,
      systemicExam: 'CNS: Cranial nerves II-XII intact, motor power 5/5 bilaterally, NIHSS 0 on admission.',
      clinicalFindings: 'Resolved focal neurological deficit; high blood pressure noted.',
      provisionalDiagnosis: 'Suspected Transient Ischemic Attack',
      treatmentNotes: 'Neuro checks every 2 hours; awaiting neuroimaging.',
      dailyProgressNotes: 'Remains neurologically intact on observation.',
    },
    record: {
      recordType: 'Medical History',
      title: 'Neurology Intake & Vascular Risk Profile',
      summary: 'Documented ABCD2 risk factors, baseline NIHSS 0, and home antihypertensive regimen.',
    },
    investigation: {
      tests: ['CT Brain (Non-Contrast)', 'MRI Brain & MRA Intracranial', 'Fasting Lipid Profile (Total Chol, LDL, HDL, TG)'],
      categories: ['CT Scan', 'MRI', 'Lipid Profile'],
      clinicalIndication: 'Rule out acute hemorrhage or subtle DWI infarct following transient hemiparesis.',
      urgency: 'Urgent',
      specialInstructions: 'MRI metal safety screening completed.',
      status: 'Pending Authorization',
      authorizedBy: '',
      authorizedRole: '',
      resultsSummary: '',
    },
    task: {
      taskType: 'Follow-Up',
      title: 'Complete 2-hour NIHSS check & verify MRI safety checklist for Samuel Okafor',
      notes: 'Confirm no metallic implants prior to MRI slot.',
      priority: 'High',
      dueTime: '16:00',
      completed: false,
    },
  },
  {
    id: 'pt_sample_05',
    regNumber: 'HA-2026-0398',
    name: 'Hannah Lindqvist',
    age: 36,
    gender: 'Female',
    contact: '+1 (555) 892-4410',
    emergencyContact: 'Erik Lindqvist · +1 (555) 892-4411',
    admissionOffsetDays: 4,
    ward: 'Medical Ward 4B',
    bedNumber: '4B-03',
    department: 'Internal Medicine',
    diagnosis: 'Acute Pyelonephritis — Responding to Therapy',
    attendingDoctor: 'Dr. S. Kapoor',
    status: 'Discharged',
    isTodayVisit: false,
    exam: {
      chiefComplaints: 'Resolved flank pain and fever; afebrile for 48 hours.',
      hpi: '36F admitted 4 days ago with E. coli pyelonephritis, now clinically well and tolerating oral intake.',
      pastMedicalHistory: 'None.',
      generalExam: 'Afebrile, well hydrated, no costovertebral angle tenderness.',
      bpSystolic: 112,
      bpDiastolic: 70,
      pulse: 72,
      temperature: 36.7,
      respiratoryRate: 14,
      spo2: 99,
      systemicExam: 'Abdomen: Soft, non-tender.',
      clinicalFindings: 'Full clinical resolution.',
      provisionalDiagnosis: 'Resolved Acute Pyelonephritis',
      treatmentNotes: 'Discharge summary finalized with outpatient clinic follow-up in 7 days.',
      dailyProgressNotes: 'Discharged home in stable condition.',
    },
    record: {
      recordType: 'Discharge Summary',
      title: 'Final Inpatient Discharge Summary',
      summary: 'Afebrile >48h with normalized WBC and negative repeat urinalysis. Outpatient follow-up scheduled in 1 week.',
    },
    investigation: {
      tests: ['Urine Routine & Microscopy (Urinalysis)', 'Urine Culture & Antibiotic Sensitivity'],
      categories: ['Urine Routine'],
      clinicalIndication: 'Document microbiological etiology and clearance.',
      urgency: 'Routine',
      specialInstructions: 'Completed prior to discharge.',
      status: 'Completed',
      authorizedBy: 'Dr. S. Kapoor',
      authorizedRole: 'Attending Internal Medicine',
      resultsSummary: 'Urine culture positive for pan-sensitive E. coli; repeat UA clear of pyuria.',
    },
    task: {
      taskType: 'Handover',
      title: 'Archive discharge packet for Hannah Lindqvist',
      notes: 'Confirm outpatient appointment slip given to patient.',
      priority: 'Normal',
      dueTime: '12:00',
      completed: true,
    },
  },
  {
    id: 'pt_sample_06',
    regNumber: 'HA-2026-0419',
    name: 'Carlos Mendoza',
    age: 71,
    gender: 'Male',
    contact: '+1 (555) 310-9822',
    emergencyContact: 'Elena Mendoza · +1 (555) 310-9823',
    admissionOffsetDays: 3,
    ward: 'Medical Ward 4B',
    bedNumber: '4B-14',
    department: 'Internal Medicine',
    diagnosis: 'Diabetic Ketoacidosis (Resolving) / Hyperglycemia',
    attendingDoctor: 'Dr. S. Kapoor',
    status: 'Admitted',
    isTodayVisit: true,
    exam: {
      chiefComplaints: 'Fatigue and mild thirst, much improved since yesterday.',
      hpi: '71M with T2DM admitted with anion-gap metabolic acidosis triggered by missed insulin doses.',
      pastMedicalHistory: 'Type 2 Diabetes Mellitus, Stage 2 CKD.',
      generalExam: 'Alert, mucous membranes moist, normal skin turgor.',
      bpSystolic: 132,
      bpDiastolic: 78,
      pulse: 82,
      temperature: 36.8,
      respiratoryRate: 16,
      spo2: 97,
      systemicExam: 'Abdomen soft, non-tender. CVS regular rate and rhythm.',
      clinicalFindings: 'Anion gap closed; transitioning to subcutaneous basal-bolus schedule per attending.',
      provisionalDiagnosis: 'Resolving Diabetic Ketoacidosis',
      treatmentNotes: 'Point-of-care capillary glucose q4h.',
      dailyProgressNotes: 'Potassium stable at 4.1 mEq/L, bicarbonate 22 mEq/L.',
    },
    record: {
      recordType: 'Lab Result',
      title: 'Serial Electrolytes & Glycemic Panel',
      summary: 'Anion gap normalized to 10 mEq/L. Serum K+ 4.1 mEq/L, Na+ 138 mEq/L, venous pH 7.37.',
    },
    investigation: {
      tests: [
        'Serum Electrolytes (Na+, K+, Cl-, HCO3-)',
        'HbA1c (Glycated Hemoglobin) & Random Blood Sugar',
      ],
      categories: ['Electrolytes', 'Blood Sugar'],
      clinicalIndication: 'Monitor electrolyte stability and long-term glycemic control.',
      urgency: 'Routine',
      specialInstructions: 'Draw 06:00 AM morning labs.',
      status: 'Authorized - Sent to Dept',
      authorizedBy: 'Dr. S. Kapoor',
      authorizedRole: 'Attending Internal Medicine',
      resultsSummary: 'Pending morning run.',
    },
    task: {
      taskType: 'Documentation',
      title: 'Update capillary glucose trend table for Carlos Mendoza',
      notes: 'Compile overnight POC blood sugar readings for morning round.',
      priority: 'High',
      dueTime: '08:30',
      completed: false,
    },
  },
];
