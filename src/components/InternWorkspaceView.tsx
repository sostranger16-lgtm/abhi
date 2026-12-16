import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  type InternTask,
  type InvestigationRequest,
  type Patient,
  type TaskPriority,
  type TaskType,
} from '../types/hospital.ts';

interface InternWorkspaceViewProps {
  patients: Patient[];
  investigations: InvestigationRequest[];
  tasks: InternTask[];
  onCreateTask: (
    data: Omit<InternTask, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
  onToggleTask: (task: InternTask) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onSelectPatient: (patientId: string) => void;
}

export function InternWorkspaceView({
  patients,
  investigations,
  tasks,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onSelectPatient,
}: InternWorkspaceViewProps) {
  const [taskFilter, setTaskFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [title, setTitle] = useState('');
  const [patientId, setPatientId] = useState<string>(patients[0]?.id || '');
  const [taskType, setTaskType] = useState<TaskType>('Examination');
  const [priority, setPriority] = useState<TaskPriority>('Normal');
  const [dueTime, setDueTime] = useState('17:00');
  const [notes, setNotes] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const todayAssigned = patients.filter((p) => p.isTodayVisit && p.status !== 'Discharged');
  const pendingExams = patients.filter((p) => p.status === 'Waiting Exam');
  const pendingDocs = tasks.filter((t) => !t.completed && t.taskType === 'Documentation');
  const pendingInv = investigations.filter((i) => i.status === 'Pending Authorization');
  const followUps = tasks.filter((t) => !t.completed && t.taskType === 'Follow-Up');
  const completedTasks = tasks.filter((t) => t.completed);

  const completionPct =
    tasks.length === 0 ? 0 : Math.round((completedTasks.length / tasks.length) * 100);

  const visibleTasks = tasks.filter((t) => {
    if (taskFilter === 'Pending') return !t.completed;
    if (taskFilter === 'Completed') return t.completed;
    return true;
  });

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const pt = patients.find((p) => p.id === patientId);
    setIsAdding(true);
    try {
      await onCreateTask({
        patientId: pt?.id || '',
        patientName: pt?.name || 'General Ward Task',
        taskType,
        title: title.trim().slice(0, FIELD_LIMITS.taskTitle),
        notes: notes.trim().slice(0, FIELD_LIMITS.taskNotes),
        priority,
        dueTime,
        completed: false,
      });
      setTitle('');
      setNotes('');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Intern Work Management
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Daily ward checklist, assigned patients, pending examinations, documentation, and follow-up reminders
        </p>
      </div>

      {/* Daily Work Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Assigned Today</div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {todayAssigned.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Pending Exams</div>
          <div className="font-display text-2xl font-bold text-amber-700 tabular-nums">
            {pendingExams.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Pending Docs</div>
          <div className="font-display text-2xl font-bold text-[#1976D2] tabular-nums">
            {pendingDocs.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Pending Inv Auth</div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {pendingInv.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Follow-Ups</div>
          <div className="font-display text-2xl font-bold text-[#14B8A6] tabular-nums">
            {followUps.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Completed</div>
          <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {completedTasks.length}{' '}
            <span className="text-xs font-mono font-normal text-slate-500">
              ({completionPct}%)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Task Checklist */}
        <section className="lg:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#1976D2]" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Daily Responsibility Checklist
              </h3>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F5F8FC] rounded-lg">
              {(['All', 'Pending', 'Completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTaskFilter(tab)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    taskFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#14B8A6] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="divide-y divide-slate-100">
            {visibleTasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No tasks in this view. Add a clinical responsibility using the form.
              </p>
            ) : (
              visibleTasks.map((task) => (
                <div
                  key={task.id}
                  className="py-3 flex items-start justify-between gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => void onToggleTask(task)}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 hover:text-[#1976D2] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {task.taskType} · {task.patientName} ·{' '}
                        <span
                          className={
                            task.priority === 'Urgent'
                              ? 'text-red-700 font-semibold'
                              : task.priority === 'High'
                                ? 'text-amber-700 font-semibold'
                                : ''
                          }
                        >
                          {task.priority}
                        </span>
                        {task.dueTime ? ` · Due ${task.dueTime}` : ''}
                      </div>
                      {task.notes && <p className="text-xs text-slate-600 mt-1">{task.notes}</p>}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onDeleteTask(task.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Right: Add Task + Assigned Patients Queue */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200/80 rounded-xl p-5">
            <h3 className="font-display text-base font-bold text-slate-900 mb-3">
              Add Intern Task / Follow-Up
            </h3>
            <form onSubmit={handleAddTask} className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Task Description *</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Review repeat serum potassium before evening round"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Patient</span>
                  <select
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="">General Ward</option>
                    {patients.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Category</span>
                  <select
                    value={taskType}
                    onChange={(e) => setTaskType(e.target.value as TaskType)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="Examination">Examination</option>
                    <option value="Documentation">Documentation</option>
                    <option value="Investigation">Investigation</option>
                    <option value="Follow-Up">Follow-Up</option>
                    <option value="Handover">Handover</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Priority</span>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Due Time</span>
                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Notes</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <button
                type="submit"
                disabled={isAdding}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1976D2] text-white font-semibold hover:bg-[#1565C0] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {isAdding ? 'Adding...' : 'Add to Daily Checklist'}
              </button>
            </form>
          </section>

          <section className="bg-white border border-slate-200/80 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-[#14B8A6]" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Today&apos;s Assigned Patients ({todayAssigned.length})
              </h3>
            </div>
            {todayAssigned.length === 0 ? (
              <p className="text-xs text-slate-500">No active patients assigned for today.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {todayAssigned.map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onSelectPatient(pt.id)}
                    className="w-full text-left py-2.5 hover:bg-slate-50 rounded-lg px-2 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{pt.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {pt.ward} · Bed {pt.bedNumber} · {pt.status}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-[#1976D2]">{pt.regNumber}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
