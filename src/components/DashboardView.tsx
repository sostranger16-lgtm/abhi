import {
  Activity,
  AlertCircle,
  ArrowRight,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FlaskConical,
  UserPlus,
} from 'lucide-react';
import {
  type Examination,
  type InternTask,
  type InvestigationRequest,
  type NavSection,
  type Patient,
} from '../types/hospital.ts';

interface DashboardViewProps {
  patients: Patient[];
  examinations: Examination[];
  investigations: InvestigationRequest[];
  tasks: InternTask[];
  isLoading: boolean;
  isSeeding: boolean;
  onSeedSampleData: () => void;
  onSelectPatient: (patientId: string) => void;
  onNavigate: (section: NavSection) => void;
  onOpenNewPatient: () => void;
}

export function DashboardView({
  patients,
  examinations,
  investigations,
  tasks,
  isLoading,
  isSeeding,
  onSeedSampleData,
  onSelectPatient,
  onNavigate,
  onOpenNewPatient,
}: DashboardViewProps) {
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 bg-white border border-slate-200/80 rounded-xl animate-pulse p-5"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
          <div className="h-72 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (patients.length === 0) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center max-w-2xl mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-[#1976D2]/10 text-[#1976D2] flex items-center justify-center mx-auto mb-4">
          <BedDouble className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
          Your ward workspace is ready
        </h2>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          Register your first patient to begin charting examinations and diagnostic investigations, or load a sample 6-patient ward dataset to explore all modules immediately.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenNewPatient}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1976D2] text-white text-sm font-semibold hover:bg-[#1565C0] transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Add New Patient
          </button>
          <button
            type="button"
            onClick={onSeedSampleData}
            disabled={isSeeding}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Database className="w-4 h-4 text-[#14B8A6]" />
            {isSeeding ? 'Loading Sample Ward...' : 'Load Sample Ward Dataset'}
          </button>
        </div>
      </div>
    );
  }

  const admittedCount = patients.filter(
    (p) => p.status === 'Admitted' || p.status === 'Under Observation' || p.status === 'Critical',
  ).length;
  const dischargedCount = patients.filter((p) => p.status === 'Discharged').length;
  const waitingExamCount = patients.filter((p) => p.status === 'Waiting Exam').length;
  const todayVisitsCount = patients.filter((p) => p.isTodayVisit).length;
  const pendingInvCount = investigations.filter(
    (i) => i.status === 'Pending Authorization' || i.status === 'Authorized - Sent to Dept',
  ).length;

  const criticalPatients = patients.filter((p) => {
    if (p.status === 'Critical') return true;
    const latestExam = examinations.find((e) => e.patientId === p.id);
    if (!latestExam) return false;
    return (
      latestExam.spo2 < 93 ||
      latestExam.bpSystolic >= 165 ||
      latestExam.pulse >= 115 ||
      latestExam.temperature >= 38.5
    );
  });

  // Chart 1: Daily Patient Admissions (last 7 days)
  const dailyAdmissionBuckets: { label: string; dateStr: string; count: number }[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const count = patients.filter((p) => p.admissionDate === iso).length;
    dailyAdmissionBuckets.push({ label, dateStr: iso, count });
  }
  const maxAdmissions = Math.max(2, ...dailyAdmissionBuckets.map((b) => b.count));

  // Chart 2: Patient distribution by department
  const deptCountsMap = new Map<string, number>();
  patients.forEach((p) => {
    deptCountsMap.set(p.department, (deptCountsMap.get(p.department) ?? 0) + 1);
  });
  const deptRows = Array.from(deptCountsMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxDeptCount = Math.max(1, ...deptRows.map((d) => d[1]));

  // Chart 3: Investigation statistics
  const invByStatus = [
    {
      label: 'Pending Auth',
      count: investigations.filter((i) => i.status === 'Pending Authorization').length,
      color: '#D97706',
    },
    {
      label: 'In Dept',
      count: investigations.filter((i) => i.status === 'Authorized - Sent to Dept').length,
      color: '#1976D2',
    },
    {
      label: 'Completed',
      count: investigations.filter((i) => i.status === 'Completed').length,
      color: '#14B8A6',
    },
    {
      label: 'STAT Priority',
      count: investigations.filter((i) => i.urgency === 'STAT').length,
      color: '#DC2626',
    },
  ];
  const maxInvBar = Math.max(1, ...invByStatus.map((s) => s.count));

  // Chart 4: Patient status overview
  const statusGroups = [
    {
      label: 'Admitted',
      count: patients.filter((p) => p.status === 'Admitted').length,
      color: '#1976D2',
    },
    {
      label: 'Observation',
      count: patients.filter((p) => p.status === 'Under Observation').length,
      color: '#14B8A6',
    },
    {
      label: 'Waiting Exam',
      count: patients.filter((p) => p.status === 'Waiting Exam').length,
      color: '#D97706',
    },
    {
      label: 'Critical',
      count: patients.filter((p) => p.status === 'Critical').length,
      color: '#DC2626',
    },
    {
      label: 'Discharged',
      count: patients.filter((p) => p.status === 'Discharged').length,
      color: '#16A34A',
    },
  ];
  const totalStatusCount = Math.max(1, patients.length);

  const recentPatients = [...patients].slice(0, 6);
  const openTasksCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="space-y-6">
      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Admitted Patients</span>
            <BedDouble className="w-4 h-4 text-[#1976D2]" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {admittedCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">Active inpatient census</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Discharged</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {dischargedCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">Cleared from ward</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Waiting Exam</span>
            <ClipboardCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {waitingExamCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">Intern check pending</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Today&apos;s Visits</span>
            <CalendarCheck className="w-4 h-4 text-[#14B8A6]" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {todayVisitsCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">{openTasksCount} open intern tasks</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Pending Tests</span>
            <FlaskConical className="w-4 h-4 text-[#1976D2]" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {pendingInvCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">Auth or result pending</p>
        </div>

        <div className="bg-white border border-red-200/90 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-red-700 mb-2">
            <span>Critical Alerts</span>
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="font-display text-2xl font-bold text-red-700 tabular-nums">
            {criticalPatients.length}
          </div>
          <p className="text-xs text-red-600/80 mt-1">Immediate attention</p>
        </div>
      </div>

      {/* Charts Grid (2x2) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Daily Patient Admissions */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Daily Patient Admissions
              </h3>
              <p className="text-xs text-slate-500">7-day inpatient intake trend</p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Total: {patients.length}
            </span>
          </div>
          <div className="w-full h-48">
            <svg viewBox="0 0 560 180" className="w-full h-full overflow-visible">
              {[0, 1, 2].map((step) => {
                const y = 20 + step * 55;
                return (
                  <line
                    key={step}
                    x1="28"
                    y1={y}
                    x2="545"
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                  />
                );
              })}
              {dailyAdmissionBuckets.map((bucket, idx) => {
                const barWidth = 42;
                const gap = 30;
                const x = 44 + idx * (barWidth + gap);
                const maxBarHeight = 110;
                const barHeight = Math.max(6, (bucket.count / maxAdmissions) * maxBarHeight);
                const y = 135 - barHeight;
                return (
                  <g key={bucket.dateStr}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx={6}
                      fill={bucket.count > 0 ? '#1976D2' : '#CBD5E1'}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 6}
                      textAnchor="middle"
                      className="fill-slate-700 text-[11px] font-mono font-semibold"
                    >
                      {bucket.count}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={158}
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px]"
                    >
                      {bucket.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Chart 2: Patient Distribution by Department */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Patient Distribution by Department
              </h3>
              <p className="text-xs text-slate-500">Active census across hospital units</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="text-xs font-semibold text-[#1976D2] hover:underline whitespace-nowrap cursor-pointer"
            >
              View Directory
            </button>
          </div>
          <div className="space-y-3">
            {deptRows.map(([dept, count]) => {
              const pct = Math.round((count / maxDeptCount) * 100);
              return (
                <div key={dept} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{dept}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {count} patient{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#14B8A6] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chart 3: Investigation Statistics */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Investigation Statistics
              </h3>
              <p className="text-xs text-slate-500">
                Authorization queue, department workflow & STAT volume
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('investigations')}
              className="text-xs font-semibold text-[#1976D2] hover:underline whitespace-nowrap cursor-pointer"
            >
              Open Configurator
            </button>
          </div>
          <div className="w-full h-44">
            <svg viewBox="0 0 540 165" className="w-full h-full">
              {invByStatus.map((item, idx) => {
                const y = 14 + idx * 38;
                const barWidth = Math.max(12, Math.round((item.count / maxInvBar) * 320));
                return (
                  <g key={item.label}>
                    <text
                      x="0"
                      y={y + 15}
                      className="fill-slate-700 text-[12px] font-medium"
                    >
                      {item.label}
                    </text>
                    <rect
                      x="115"
                      y={y + 3}
                      width="330"
                      height="16"
                      rx="5"
                      fill="#F1F5F9"
                    />
                    <rect
                      x="115"
                      y={y + 3}
                      width={barWidth}
                      height="16"
                      rx="5"
                      fill={item.color}
                    />
                    <text
                      x="462"
                      y={y + 15}
                      className="fill-slate-800 text-[12px] font-mono font-semibold"
                    >
                      {item.count}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Chart 4: Patient Status Overview */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Patient Status Overview
              </h3>
              <p className="text-xs text-slate-500">Clinical acuity & care progression breakdown</p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              100% ({patients.length})
            </span>
          </div>

          <div className="w-full h-5 rounded-lg overflow-hidden flex bg-slate-100 mb-5">
            {statusGroups.map((group) => {
              const widthPct = (group.count / totalStatusCount) * 100;
              if (group.count === 0) return null;
              return (
                <div
                  key={group.label}
                  style={{ width: `${widthPct}%`, backgroundColor: group.color }}
                  title={`${group.label}: ${group.count}`}
                  className="h-full"
                />
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {statusGroups.map((group) => {
              const pct = Math.round((group.count / totalStatusCount) * 100);
              return (
                <div
                  key={group.label}
                  className="p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/70"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-1">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: group.color }}
                    />
                    <span>{group.label}</span>
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900 tabular-nums">
                    {group.count}{' '}
                    <span className="text-xs font-mono font-normal text-slate-500">
                      ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Critical Alerts + Recently Updated Patient Records */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-600" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Critical Patient Alerts
              </h3>
            </div>
            <span className="text-xs font-medium text-red-700 tabular-nums">
              {criticalPatients.length} active
            </span>
          </div>

          {criticalPatients.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No patients currently flagged with critical status or abnormal vital thresholds.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {criticalPatients.map((pt) => {
                const exam = examinations.find((e) => e.patientId === pt.id);
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onSelectPatient(pt.id)}
                    className="w-full text-left py-3 px-2 rounded-lg hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="font-semibold text-sm text-slate-900">
                        {pt.name}{' '}
                        <span className="font-mono text-xs font-normal text-slate-500">
                          · {pt.regNumber}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {pt.ward} · Bed {pt.bedNumber} · {pt.diagnosis}
                      </div>
                      {exam && (
                        <div className="text-xs font-mono text-red-700 mt-1 tabular-nums">
                          BP {exam.bpSystolic}/{exam.bpDiastolic} · HR {exam.pulse} · SpO2{' '}
                          {exam.spo2}% · Temp {exam.temperature}°C
                        </div>
                      )}
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Recently Updated Patient Records
              </h3>
              <p className="text-xs text-slate-500">
                Click any patient to inspect profile, records, and examinations
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="text-xs font-semibold text-[#1976D2] hover:underline whitespace-nowrap cursor-pointer"
            >
              All Patients
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Patient</th>
                  <th className="py-2.5 pr-4">Ward / Bed</th>
                  <th className="py-2.5 pr-4">Department</th>
                  <th className="py-2.5 pr-4">Attending</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentPatients.map((pt) => (
                  <tr
                    key={pt.id}
                    onClick={() => onSelectPatient(pt.id)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{pt.name}</div>
                      <div className="text-xs font-mono text-slate-500 tabular-nums">
                        {pt.regNumber} · {pt.age}y {pt.gender[0]}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600 whitespace-nowrap">
                      {pt.ward} · {pt.bedNumber}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{pt.department}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{pt.attendingDoctor}</td>
                    <td className="py-3 text-right whitespace-nowrap">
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
        </section>
      </div>
    </div>
  );
}
