import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AiAssistantView } from './components/AiAssistantView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { InternWorkspaceView } from './components/InternWorkspaceView.tsx';
import { InvestigationConfiguratorView } from './components/InvestigationConfiguratorView.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import { HospitalLogo } from './components/Logo.tsx';
import { MedicalRecordsView } from './components/MedicalRecordsView.tsx';
import { PatientCheckingView } from './components/PatientCheckingView.tsx';
import { PatientManagementView } from './components/PatientManagementView.tsx';
import { SAMPLE_PATIENTS_SEED } from './data/defaultCatalog.ts';
import {
  auth,
  clearChatAccessToken,
  db,
  handleFirestoreError,
  logOut,
  OperationType,
  signInWithGoogle,
  testFirestoreConnection,
} from './lib/firebase.ts';
import {
  type Examination,
  type InternTask,
  type InvestigationCatalogItem,
  type InvestigationRequest,
  type MedicalRecord,
  type NavSection,
  type Patient,
  type PatientStatus,
  type RecordType,
} from './types/hospital.ts';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function getTimestampMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'examination', label: 'Patient Checking', icon: Stethoscope },
  { id: 'records', label: 'Medical Records', icon: FileText },
  { id: 'investigations', label: 'Investigations', icon: FlaskConical },
  { id: 'intern-work', label: 'Intern Workspace', icon: ClipboardList },
  { id: 'ai-assistant', label: 'AI Assist & Chat', icon: Sparkles },
];

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [examinations, setExaminations] = useState<Examination[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [investigations, setInvestigations] = useState<InvestigationRequest[]>([]);
  const [customCatalog, setCustomCatalog] = useState<InvestigationCatalogItem[]>([]);
  const [tasks, setTasks] = useState<InternTask[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);

  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        clearChatAccessToken();
      }
      setUser(currentUser);
      setIsCheckingAuth(false);
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (isCheckingAuth || !uid) {
      setPatients([]);
      setExaminations([]);
      setMedicalRecords([]);
      setInvestigations([]);
      setCustomCatalog([]);
      setTasks([]);
      return;
    }

    setIsLoadingData(true);

    const qPatients = query(
      collection(db, 'patients'),
      where('ownerUid', '==', uid),
      limit(100),
    );
    const unsubPatients = onSnapshot(
      qPatients,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Patient);
        list.sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
        setPatients(list);
        setIsLoadingData(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'patients'),
    );

    const qExams = query(
      collection(db, 'examinations'),
      where('ownerUid', '==', uid),
      limit(100),
    );
    const unsubExams = onSnapshot(
      qExams,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Examination);
        list.sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
        setExaminations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'examinations'),
    );

    const qRecords = query(
      collection(db, 'medicalRecords'),
      where('ownerUid', '==', uid),
      limit(100),
    );
    const unsubRecords = onSnapshot(
      qRecords,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as MedicalRecord);
        list.sort((a, b) => b.recordedDate.localeCompare(a.recordedDate));
        setMedicalRecords(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'medicalRecords'),
    );

    const qInv = query(
      collection(db, 'investigations'),
      where('ownerUid', '==', uid),
      limit(100),
    );
    const unsubInv = onSnapshot(
      qInv,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as InvestigationRequest);
        list.sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
        setInvestigations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'investigations'),
    );

    const qCatalog = query(
      collection(db, 'investigationCatalog'),
      where('ownerUid', '==', uid),
      limit(100),
    );
    const unsubCatalog = onSnapshot(
      qCatalog,
      (snap) => {
        setCustomCatalog(snap.docs.map((d) => d.data() as InvestigationCatalogItem));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'investigationCatalog'),
    );

    const qTasks = query(
      collection(db, 'internTasks'),
      where('ownerUid', '==', uid),
      limit(100),
    );
    const unsubTasks = onSnapshot(
      qTasks,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as InternTask);
        list.sort((a, b) => Number(a.completed) - Number(b.completed));
        setTasks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'internTasks'),
    );

    return () => {
      unsubPatients();
      unsubExams();
      unsubRecords();
      unsubInv();
      unsubCatalog();
      unsubTasks();
    };
  }, [isCheckingAuth, uid]);

  const handleLogin = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const clinicianDisplayName = user?.displayName || user?.email || 'Medical Intern';

  const handleSeedSampleWard = async () => {
    if (!uid || isSeeding) return;
    setIsSeeding(true);
    try {
      const batch = writeBatch(db);
      const today = new Date();

      for (const seed of SAMPLE_PATIENTS_SEED) {
        const admDate = new Date(today);
        admDate.setDate(today.getDate() - seed.admissionOffsetDays);
        const admIso = admDate.toISOString().slice(0, 10);

        const patientId = `${seed.id}_${uid.slice(0, 6)}`;
        batch.set(doc(db, 'patients', patientId), {
          id: patientId,
          ownerUid: uid,
          regNumber: seed.regNumber,
          name: seed.name,
          age: seed.age,
          gender: seed.gender,
          contact: seed.contact,
          emergencyContact: seed.emergencyContact,
          admissionDate: admIso,
          ward: seed.ward,
          bedNumber: seed.bedNumber,
          department: seed.department,
          diagnosis: seed.diagnosis,
          attendingDoctor: seed.attendingDoctor,
          status: seed.status,
          assignedIntern: clinicianDisplayName,
          isTodayVisit: seed.isTodayVisit,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const examId = `ex_${seed.id}_${uid.slice(0, 6)}`;
        batch.set(doc(db, 'examinations', examId), {
          id: examId,
          ownerUid: uid,
          patientId,
          patientName: seed.name,
          regNumber: seed.regNumber,
          ...seed.exam,
          examinedBy: clinicianDisplayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const recId = `rec_${seed.id}_${uid.slice(0, 6)}`;
        batch.set(doc(db, 'medicalRecords', recId), {
          id: recId,
          ownerUid: uid,
          patientId,
          patientName: seed.name,
          recordType: seed.record.recordType,
          title: seed.record.title,
          summary: seed.record.summary,
          clinician: seed.attendingDoctor,
          recordedDate: admIso,
          createdAt: serverTimestamp(),
        });

        const invId = `inv_${seed.id}_${uid.slice(0, 6)}`;
        batch.set(doc(db, 'investigations', invId), {
          id: invId,
          ownerUid: uid,
          patientId,
          patientName: seed.name,
          regNumber: seed.regNumber,
          ...seed.investigation,
          requestedBy: clinicianDisplayName,
          requestedDate: today.toISOString().slice(0, 10),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const taskId = `tsk_${seed.id}_${uid.slice(0, 6)}`;
        batch.set(doc(db, 'internTasks', taskId), {
          id: taskId,
          ownerUid: uid,
          patientId,
          patientName: seed.name,
          ...seed.task,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleCreatePatient = async (
    data: Omit<Patient, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (!uid) return;
    const id = makeDocId('pt');
    try {
      await setDoc(doc(db, 'patients', id), {
        ...data,
        id,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `patients/${id}`);
    }
  };

  const handleUpdatePatientStatus = async (patientId: string, status: PatientStatus) => {
    try {
      await updateDoc(doc(db, 'patients', patientId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `patients/${patientId}`);
    }
  };

  const handleSaveExamination = async (
    data: Omit<Examination, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
    existingExamId?: string,
  ) => {
    if (!uid) return;
    const examId = existingExamId || makeDocId('ex');
    try {
      if (existingExamId) {
        await updateDoc(doc(db, 'examinations', examId), {
          chiefComplaints: data.chiefComplaints,
          hpi: data.hpi,
          pastMedicalHistory: data.pastMedicalHistory,
          generalExam: data.generalExam,
          bpSystolic: data.bpSystolic,
          bpDiastolic: data.bpDiastolic,
          pulse: data.pulse,
          temperature: data.temperature,
          respiratoryRate: data.respiratoryRate,
          spo2: data.spo2,
          systemicExam: data.systemicExam,
          clinicalFindings: data.clinicalFindings,
          provisionalDiagnosis: data.provisionalDiagnosis,
          treatmentNotes: data.treatmentNotes,
          dailyProgressNotes: data.dailyProgressNotes,
          examinedBy: data.examinedBy,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'examinations', examId), {
          ...data,
          id: examId,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Log timeline summary entry automatically
      const recId = makeDocId('rec');
      await setDoc(doc(db, 'medicalRecords', recId), {
        id: recId,
        ownerUid: uid,
        patientId: data.patientId,
        patientName: data.patientName,
        recordType: 'Doctor Note' satisfies RecordType,
        title: existingExamId ? 'Updated Ward Examination & Vitals' : 'Initial Clinical Examination',
        summary: `Vitals: BP ${data.bpSystolic}/${data.bpDiastolic} mmHg, HR ${data.pulse} bpm, Temp ${data.temperature}°C, RR ${data.respiratoryRate}/min, SpO2 ${data.spo2}%. Complaints: ${data.chiefComplaints}. ${data.dailyProgressNotes}`,
        clinician: data.examinedBy,
        recordedDate: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `examinations/${examId}`);
    }
  };

  const handleAddMedicalRecord = async (
    data: Omit<MedicalRecord, 'id' | 'ownerUid' | 'createdAt'>,
  ) => {
    if (!uid) return;
    const id = makeDocId('rec');
    try {
      await setDoc(doc(db, 'medicalRecords', id), {
        ...data,
        id,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `medicalRecords/${id}`);
    }
  };

  const handleCreateInvestigation = async (
    data: Omit<InvestigationRequest, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
  ): Promise<InvestigationRequest> => {
    if (!uid) throw new Error('Not authenticated');
    const id = makeDocId('inv');
    const fullDoc: InvestigationRequest = {
      ...data,
      id,
      ownerUid: uid,
    };
    try {
      await setDoc(doc(db, 'investigations', id), {
        ...fullDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return fullDoc;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `investigations/${id}`);
    }
  };

  const handleAuthorizeInvestigation = async (
    reqId: string,
    authorizedBy: string,
    authorizedRole: string,
  ) => {
    try {
      await updateDoc(doc(db, 'investigations', reqId), {
        status: 'Authorized - Sent to Dept',
        authorizedBy,
        authorizedRole,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `investigations/${reqId}`);
    }
  };

  const handleRecordInvestigationResults = async (
    req: InvestigationRequest,
    resultsSummary: string,
  ) => {
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'investigations', req.id), {
        status: 'Completed',
        resultsSummary,
        updatedAt: serverTimestamp(),
      });

      const recId = makeDocId('rec');
      const isRad = req.categories.some((c) =>
        ['X-ray', 'Ultrasound', 'CT Scan', 'MRI'].includes(c),
      );
      await setDoc(doc(db, 'medicalRecords', recId), {
        id: recId,
        ownerUid: uid,
        patientId: req.patientId,
        patientName: req.patientName,
        recordType: (isRad ? 'Radiology Report' : 'Lab Result') satisfies RecordType,
        title: `Investigation Result: ${req.tests.join(', ')}`.slice(0, 200),
        summary: resultsSummary.slice(0, 4000),
        clinician: req.authorizedBy || clinicianDisplayName,
        recordedDate: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `investigations/${req.id}`);
    }
  };

  const handleCancelInvestigation = async (reqId: string) => {
    try {
      await updateDoc(doc(db, 'investigations', reqId), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `investigations/${reqId}`);
    }
  };

  const handleSaveCatalogItem = async (
    item: Omit<InvestigationCatalogItem, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!uid) return;
    const id = existingId || makeDocId('cat');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'investigationCatalog', id), {
          ...item,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'investigationCatalog', id), {
          ...item,
          id,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `investigationCatalog/${id}`);
    }
  };

  const handleDeleteCatalogItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'investigationCatalog', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `investigationCatalog/${id}`);
    }
  };

  const handleCreateTask = async (
    data: Omit<InternTask, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (!uid) return;
    const id = makeDocId('tsk');
    try {
      await setDoc(doc(db, 'internTasks', id), {
        ...data,
        id,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `internTasks/${id}`);
    }
  };

  const handleToggleTask = async (task: InternTask) => {
    try {
      await updateDoc(doc(db, 'internTasks', task.id), {
        completed: !task.completed,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `internTasks/${task.id}`);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteDoc(doc(db, 'internTasks', taskId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `internTasks/${taskId}`);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F5F8FC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <HospitalLogo size={44} />
          <p className="text-xs font-medium text-slate-500">Initializing Hospital Assist...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onSignIn={handleLogin} isSigningIn={isSigningIn} notice={authNotice} />;
  }

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label || 'Dashboard';

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F5F8FC] text-slate-900 flex">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200/90 shrink-0 sticky top-0 h-screen">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
            <HospitalLogo size={34} />
            <span className="font-display text-base font-bold text-slate-900 tracking-tight whitespace-nowrap">
              Hospital Assist
            </span>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    if (item.id !== 'patients') {
                      setIsAddPatientOpen(false);
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#1976D2] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-100 space-y-3">
            <div className="px-2">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {user.displayName || 'Clinician'}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={() => void logOut()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 w-64 bg-white h-full flex flex-col border-r border-slate-200">
              <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <HospitalLogo size={32} />
                  <span className="font-display text-base font-bold text-slate-900">
                    Hospital Assist
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                        isActive ? 'bg-[#1976D2] text-white' : 'text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => void logOut()}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Clean Top Bar */}
          <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200/80 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 truncate">
                <span className="hidden sm:inline">Hospital Assist</span>
                <span className="hidden sm:inline">/</span>
                <span className="font-display font-bold text-sm text-slate-900 truncate">
                  {currentNavLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedPatientId(null);
                  setActiveSection('patients');
                  setIsAddPatientOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Patient
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
            {activeSection === 'dashboard' && (
              <DashboardView
                patients={patients}
                examinations={examinations}
                investigations={investigations}
                tasks={tasks}
                isLoading={isLoadingData}
                isSeeding={isSeeding}
                onSeedSampleData={handleSeedSampleWard}
                onSelectPatient={(ptId) => {
                  setSelectedPatientId(ptId);
                  setActiveSection('patients');
                }}
                onNavigate={(sec) => setActiveSection(sec)}
                onOpenNewPatient={() => {
                  setSelectedPatientId(null);
                  setActiveSection('patients');
                  setIsAddPatientOpen(true);
                }}
              />
            )}

            {activeSection === 'patients' && (
              <PatientManagementView
                patients={patients}
                examinations={examinations}
                medicalRecords={medicalRecords}
                investigations={investigations}
                selectedPatientId={selectedPatientId}
                isAddModalOpen={isAddPatientOpen}
                onCloseAddModal={() => setIsAddPatientOpen(false)}
                onOpenAddModal={() => setIsAddPatientOpen(true)}
                onSelectPatient={setSelectedPatientId}
                onCreatePatient={handleCreatePatient}
                onUpdatePatientStatus={handleUpdatePatientStatus}
                onGoToExamine={(ptId) => {
                  setSelectedPatientId(ptId);
                  setActiveSection('examination');
                }}
                onGoToOrderTest={(ptId) => {
                  setSelectedPatientId(ptId);
                  setActiveSection('investigations');
                }}
                onGoToAiAssist={(ptId) => {
                  setSelectedPatientId(ptId);
                  setActiveSection('ai-assistant');
                }}
              />
            )}

            {activeSection === 'examination' && (
              <PatientCheckingView
                patients={patients}
                examinations={examinations}
                initialPatientId={selectedPatientId}
                clinicianName={clinicianDisplayName}
                onSaveExamination={handleSaveExamination}
              />
            )}

            {activeSection === 'records' && (
              <MedicalRecordsView
                patients={patients}
                medicalRecords={medicalRecords}
                initialPatientId={selectedPatientId}
                clinicianName={clinicianDisplayName}
                onAddRecord={handleAddMedicalRecord}
              />
            )}

            {activeSection === 'investigations' && (
              <InvestigationConfiguratorView
                patients={patients}
                investigations={investigations}
                customCatalog={customCatalog}
                initialPatientId={selectedPatientId}
                clinicianName={clinicianDisplayName}
                onCreateRequest={handleCreateInvestigation}
                onAuthorizeRequest={handleAuthorizeInvestigation}
                onRecordResults={handleRecordInvestigationResults}
                onCancelRequest={handleCancelInvestigation}
                onSaveCatalogItem={handleSaveCatalogItem}
                onDeleteCatalogItem={handleDeleteCatalogItem}
              />
            )}

            {activeSection === 'intern-work' && (
              <InternWorkspaceView
                patients={patients}
                investigations={investigations}
                tasks={tasks}
                onCreateTask={handleCreateTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onSelectPatient={(ptId) => {
                  setSelectedPatientId(ptId);
                  setActiveSection('patients');
                }}
              />
            )}

            {activeSection === 'ai-assistant' && (
              <AiAssistantView
                patients={patients}
                examinations={examinations}
                medicalRecords={medicalRecords}
                investigations={investigations}
                initialPatientId={selectedPatientId}
                clinicianName={clinicianDisplayName}
                onSaveDraftToRecords={handleAddMedicalRecord}
              />
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
