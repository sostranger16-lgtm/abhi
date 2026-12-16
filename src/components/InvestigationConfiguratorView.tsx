import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FlaskConical,
  Plus,
  Printer,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_INVESTIGATION_CATALOG } from '../data/defaultCatalog.ts';
import {
  FIELD_LIMITS,
  INVESTIGATION_CATEGORIES,
  type CatalogDepartment,
  type InvestigationCatalogItem,
  type InvestigationRequest,
  type InvestigationStatus,
  type InvestigationUrgency,
  type Patient,
} from '../types/hospital.ts';

interface InvestigationConfiguratorViewProps {
  patients: Patient[];
  investigations: InvestigationRequest[];
  customCatalog: InvestigationCatalogItem[];
  initialPatientId: string | null;
  clinicianName: string;
  onCreateRequest: (
    data: Omit<InvestigationRequest, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
  ) => Promise<InvestigationRequest>;
  onAuthorizeRequest: (reqId: string, authorizedBy: string, authorizedRole: string) => Promise<void>;
  onRecordResults: (req: InvestigationRequest, resultsSummary: string) => Promise<void>;
  onCancelRequest: (reqId: string) => Promise<void>;
  onSaveCatalogItem: (
    item: Omit<InvestigationCatalogItem, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteCatalogItem: (id: string) => Promise<void>;
}

interface UnifiedCatalogEntry {
  key: string;
  customId?: string;
  code: string;
  name: string;
  category: string;
  department: CatalogDepartment;
  sampleOrModality: string;
  prepInstructions: string;
  turnaroundTime: string;
  isCustom: boolean;
  isActive: boolean;
}

export function InvestigationConfiguratorView({
  patients,
  investigations,
  customCatalog,
  initialPatientId,
  clinicianName,
  onCreateRequest,
  onAuthorizeRequest,
  onRecordResults,
  onCancelRequest,
  onSaveCatalogItem,
  onDeleteCatalogItem,
}: InvestigationConfiguratorViewProps) {
  const [activeTab, setActiveTab] = useState<'configure' | 'tracking' | 'catalog'>('configure');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTestKeys, setSelectedTestKeys] = useState<string[]>([]);

  // Request Form State
  const [targetPatientId, setTargetPatientId] = useState<string>(
    initialPatientId || patients[0]?.id || '',
  );
  const [clinicalIndication, setClinicalIndication] = useState('');
  const [urgency, setUrgency] = useState<InvestigationUrgency>('Routine');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitBanner, setSubmitBanner] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Tracking & Modal State
  const [statusFilter, setStatusFilter] = useState<'All' | InvestigationStatus>('All');
  const [authorizingReq, setAuthorizingReq] = useState<InvestigationRequest | null>(null);
  const [authClinicianName, setAuthClinicianName] = useState('Dr. S. Kapoor');
  const [authClinicianRole, setAuthClinicianRole] = useState('Attending Physician');

  const [resultsReq, setResultsReq] = useState<InvestigationRequest | null>(null);
  const [resultsText, setResultsText] = useState('');

  const [printableReq, setPrintableReq] = useState<InvestigationRequest | null>(null);

  // Custom Catalog Editor State
  const [editingCatalogId, setEditingCatalogId] = useState<string | undefined>(undefined);
  const [catCode, setCatCode] = useState('');
  const [catName, setCatName] = useState('');
  const [catCategory, setCatCategory] = useState<string>(INVESTIGATION_CATEGORIES[0]);
  const [catDept, setCatDept] = useState<CatalogDepartment>('Laboratory');
  const [catSample, setCatSample] = useState('');
  const [catPrep, setCatPrep] = useState('');
  const [catTat, setCatTat] = useState('60 mins');
  const [isSavingCatalog, setIsSavingCatalog] = useState(false);

  useEffect(() => {
    if (initialPatientId) {
      setTargetPatientId(initialPatientId);
    } else if (!targetPatientId && patients[0]?.id) {
      setTargetPatientId(patients[0].id);
    }
  }, [initialPatientId, patients, targetPatientId]);

  const unifiedCatalog = useMemo<UnifiedCatalogEntry[]>(() => {
    const customEntries: UnifiedCatalogEntry[] = customCatalog.map((item) => ({
      key: `custom-${item.id}`,
      customId: item.id,
      code: item.code,
      name: item.name,
      category: item.category,
      department: item.department,
      sampleOrModality: item.sampleOrModality,
      prepInstructions: item.prepInstructions,
      turnaroundTime: item.turnaroundTime,
      isCustom: true,
      isActive: item.isActive,
    }));

    const defaultEntries: UnifiedCatalogEntry[] = DEFAULT_INVESTIGATION_CATALOG.map((item) => ({
      key: `std-${item.code}`,
      code: item.code,
      name: item.name,
      category: item.category,
      department: item.department,
      sampleOrModality: item.sampleOrModality,
      prepInstructions: item.prepInstructions,
      turnaroundTime: item.turnaroundTime,
      isCustom: false,
      isActive: true,
    }));

    return [...customEntries, ...defaultEntries];
  }, [customCatalog]);

  const filteredCatalog = unifiedCatalog.filter((item) => {
    if (!item.isActive && activeTab === 'configure') return false;
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.code.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const selectedTests = unifiedCatalog.filter((item) => selectedTestKeys.includes(item.key));

  const toggleTest = (key: string) => {
    setSelectedTestKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitBanner(null);

    const pt = patients.find((p) => p.id === targetPatientId);
    if (!pt) {
      setFormError('Please select a patient for this investigation request.');
      return;
    }
    if (selectedTests.length === 0) {
      setFormError('Select at least one diagnostic test from the catalog.');
      return;
    }
    if (!clinicalIndication.trim()) {
      setFormError('Clinical indication is required before creating an order.');
      return;
    }

    setIsSubmitting(true);
    try {
      const uniqueCategories = Array.from(new Set(selectedTests.map((t) => t.category)));
      const created = await onCreateRequest({
        patientId: pt.id,
        patientName: pt.name,
        regNumber: pt.regNumber,
        tests: selectedTests.map((t) => t.name).slice(0, 25),
        categories: uniqueCategories.slice(0, 15),
        clinicalIndication: clinicalIndication.trim().slice(0, FIELD_LIMITS.clinicalIndication),
        urgency,
        specialInstructions: specialInstructions.trim().slice(0, FIELD_LIMITS.specialInstructions),
        status: 'Pending Authorization',
        requestedBy: clinicianName.slice(0, FIELD_LIMITS.name),
        authorizedBy: '',
        authorizedRole: '',
        resultsSummary: '',
        requestedDate: new Date().toISOString().slice(0, 10),
      });
      setSelectedTestKeys([]);
      setClinicalIndication('');
      setSpecialInstructions('');
      setSubmitBanner(
        `Requisition created for ${pt.name} (${created.tests.length} test${created.tests.length === 1 ? '' : 's'}) and queued for clinician authorization.`,
      );
      setPrintableReq(created);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create investigation request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAuthorizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorizingReq || !authClinicianName.trim()) return;
    await onAuthorizeRequest(
      authorizingReq.id,
      authClinicianName.trim(),
      authClinicianRole.trim() || 'Attending Physician',
    );
    setAuthorizingReq(null);
  };

  const handleResultsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultsReq || !resultsText.trim()) return;
    await onRecordResults(resultsReq, resultsText.trim().slice(0, FIELD_LIMITS.resultsSummary));
    setResultsReq(null);
    setResultsText('');
  };

  const handleCatalogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catCode.trim() || !catName.trim() || !catSample.trim()) return;
    setIsSavingCatalog(true);
    try {
      await onSaveCatalogItem(
        {
          code: catCode.trim().toUpperCase().slice(0, 30),
          name: catName.trim().slice(0, 160),
          category: catCategory,
          department: catDept,
          sampleOrModality: catSample.trim().slice(0, 120),
          prepInstructions: catPrep.trim().slice(0, 400),
          turnaroundTime: catTat.trim().slice(0, 60) || '60 mins',
          isActive: true,
        },
        editingCatalogId,
      );
      setEditingCatalogId(undefined);
      setCatCode('');
      setCatName('');
      setCatSample('');
      setCatPrep('');
    } finally {
      setIsSavingCatalog(false);
    }
  };

  const filteredRequests = investigations.filter(
    (inv) => statusFilter === 'All' || inv.status === statusFilter,
  );

  const pendingAuthCount = investigations.filter((i) => i.status === 'Pending Authorization').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Investigation Configurator
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select multi-panel lab and imaging investigations, generate requisition forms, and manage clinician sign-off
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('configure')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'configure'
                ? 'bg-[#1976D2] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Configure Request
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tracking')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'tracking'
                ? 'bg-[#1976D2] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Authorization & Tracking ({pendingAuthCount} pending)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-[#1976D2] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Test Catalog Admin
          </button>
        </div>
      </div>

      {/* Clinical Authorization Safety Notice */}
      <div className="bg-amber-50 border border-amber-200/90 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-amber-950">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Clinical Governance Requirement:</span> Investigation requests drafted by medical interns must be reviewed and authorized by an appropriately qualified clinician before being sent to the laboratory or radiology department.
        </div>
      </div>

      {activeTab === 'configure' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Searchable Multi-Select Catalog */}
          <section className="xl:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search CBC, RFT, LFT, ECG, CT, MRI, Troponin..."
                  className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-[#F5F8FC] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2] focus:bg-white"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-800"
              >
                <option value="All">All 14 Categories</option>
                {INVESTIGATION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Quick Chips (Interactive Filter Buttons) */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  selectedCategory === 'All'
                    ? 'bg-[#1976D2] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All
              </button>
              {INVESTIGATION_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#1976D2] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto pr-1">
              {filteredCatalog.map((item) => {
                const isChecked = selectedTestKeys.includes(item.key);
                return (
                  <label
                    key={item.key}
                    className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      isChecked ? 'bg-[#1976D2]/5' : 'hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleTest(item.key)}
                      className="mt-1 rounded border-slate-300 text-[#1976D2]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-slate-900">{item.name}</span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {item.code} · {item.department}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {item.category} · {item.sampleOrModality} · TAT {item.turnaroundTime}
                      </div>
                      {item.prepInstructions && (
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Prep: {item.prepInstructions}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Right: Order Configuration & Requisition Tray */}
          <section className="xl:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Configure Requisition ({selectedTests.length})
              </h3>
              {selectedTests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTestKeys([])}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {submitBanner && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{submitBanner}</span>
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            {selectedTests.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-dashed border-slate-300 text-xs text-slate-500 text-center">
                Select one or more tests from the catalog to build an investigation request.
              </div>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {selectedTests.map((t) => (
                  <div
                    key={t.key}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200/70 text-xs"
                  >
                    <div className="truncate">
                      <span className="font-mono text-slate-500 mr-2">{t.code}</span>
                      <span className="font-medium text-slate-900">{t.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTest(t.key)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                      aria-label={`Remove ${t.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmitOrder} className="space-y-4 text-xs pt-2 border-t border-slate-100">
              <label className="block">
                <span className="font-semibold text-slate-700">Target Patient *</span>
                <select
                  value={targetPatientId}
                  onChange={(e) => setTargetPatientId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {patients.length === 0 && <option value="">No patients registered</option>}
                  {patients.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.name} ({pt.regNumber}) · {pt.ward}
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <span className="font-semibold text-slate-700 block mb-1.5">Urgency Level *</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Routine', 'Urgent', 'STAT'] as InvestigationUrgency[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setUrgency(lvl)}
                      className={`py-2 rounded-lg font-semibold border transition-colors cursor-pointer ${
                        urgency === lvl
                          ? lvl === 'STAT'
                            ? 'bg-red-600 border-red-600 text-white'
                            : lvl === 'Urgent'
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'bg-[#1976D2] border-[#1976D2] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Clinical Indication *</span>
                <textarea
                  rows={3}
                  required
                  value={clinicalIndication}
                  onChange={(e) => setClinicalIndication(e.target.value)}
                  placeholder="Describe clinical reason, suspected etiology, or diagnostic question for lab/radiology team..."
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700">
                  Special Instructions (Fasting, Contrast Check, Portable)
                </span>
                <input
                  type="text"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="e.g. Bedside portable AP film; check baseline creatinine"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                />
              </label>

              <button
                type="submit"
                disabled={isSubmitting || patients.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1976D2] text-white font-semibold hover:bg-[#1565C0] disabled:opacity-50 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" />
                {isSubmitting ? 'Generating Requisition...' : 'Generate Investigation Request Form'}
              </button>
            </form>
          </section>
        </div>
      )}

      {activeTab === 'tracking' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                'All',
                'Pending Authorization',
                'Authorized - Sent to Dept',
                'Completed',
                'Cancelled',
              ] as const
            ).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#1976D2] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <section className="space-y-3">
            {filteredRequests.length === 0 ? (
              <div className="bg-white border border-slate-200/80 rounded-xl p-10 text-center text-sm text-slate-500">
                No investigation requests match the selected status.
              </div>
            ) : (
              filteredRequests.map((req) => (
                <article
                  key={req.id}
                  className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-slate-500">
                        {req.requestedDate} · {req.regNumber} · Requested by {req.requestedBy}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                        {req.patientName} — {req.tests.join(', ')}
                      </h3>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Categories: {req.categories.join(' · ')}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                          req.urgency === 'STAT'
                            ? 'bg-red-50 text-red-700'
                            : req.urgency === 'Urgent'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {req.urgency}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          req.status === 'Pending Authorization'
                            ? 'text-amber-700'
                            : req.status === 'Authorized - Sent to Dept'
                              ? 'text-[#1976D2]'
                              : req.status === 'Completed'
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <p>
                      <span className="font-semibold text-slate-900">Clinical Indication:</span>{' '}
                      {req.clinicalIndication}
                    </p>
                    {req.specialInstructions && (
                      <p>
                        <span className="font-semibold text-slate-900">Instructions:</span>{' '}
                        {req.specialInstructions}
                      </p>
                    )}
                    {req.authorizedBy && (
                      <p className="text-emerald-800 font-medium">
                        Authorized by {req.authorizedBy} ({req.authorizedRole})
                      </p>
                    )}
                    {req.resultsSummary && (
                      <div className="mt-2 p-3 rounded-lg bg-[#F5F8FC] border border-slate-200/80 text-slate-900">
                        <span className="font-semibold">Recorded Results:</span> {req.resultsSummary}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPrintableReq(req)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Requisition Form
                    </button>

                    {req.status === 'Pending Authorization' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setAuthorizingReq(req)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14B8A6] text-white text-xs font-semibold hover:bg-[#0D9488] cursor-pointer"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Clinician Authorize & Dispatch
                        </button>
                        <button
                          type="button"
                          onClick={() => void onCancelRequest(req.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      </>
                    )}

                    {req.status === 'Authorized - Sent to Dept' && (
                      <button
                        type="button"
                        onClick={() => {
                          setResultsReq(req);
                          setResultsText(req.resultsSummary || '');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Record Results & Complete
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        </div>
      )}

      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5">
            <h3 className="font-display text-base font-bold text-slate-900 mb-4">
              {editingCatalogId ? 'Edit Custom Investigation' : 'Add Custom Investigation Test'}
            </h3>
            <form onSubmit={handleCatalogSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Test Code *</span>
                  <input
                    type="text"
                    required
                    value={catCode}
                    onChange={(e) => setCatCode(e.target.value)}
                    placeholder="e.g. LAB-09"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Department *</span>
                  <select
                    value={catDept}
                    onChange={(e) => setCatDept(e.target.value as CatalogDepartment)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="Laboratory">Laboratory</option>
                    <option value="Radiology">Radiology</option>
                    <option value="Cardiology">Cardiology</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Investigation Name *</span>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Serum Ferritin & Iron Studies"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700">Category *</span>
                <select
                  value={catCategory}
                  onChange={(e) => setCatCategory(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {INVESTIGATION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Sample / Modality *</span>
                  <input
                    type="text"
                    required
                    value={catSample}
                    onChange={(e) => setCatSample(e.target.value)}
                    placeholder="e.g. Serum SST"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Turnaround Time *</span>
                  <input
                    type="text"
                    required
                    value={catTat}
                    onChange={(e) => setCatTat(e.target.value)}
                    placeholder="e.g. 90 mins"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Preparation Instructions</span>
                <textarea
                  rows={2}
                  value={catPrep}
                  onChange={(e) => setCatPrep(e.target.value)}
                  placeholder="Fasting or handling instructions..."
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSavingCatalog}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1976D2] text-white font-semibold hover:bg-[#1565C0] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {editingCatalogId ? 'Update Test' : 'Add to Catalog'}
                </button>
                {editingCatalogId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatalogId(undefined);
                      setCatCode('');
                      setCatName('');
                      setCatSample('');
                      setCatPrep('');
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200/80 rounded-xl p-5">
            <h3 className="font-display text-base font-bold text-slate-900 mb-3">
              Hospital Investigation Catalog ({unifiedCatalog.length} Tests)
            </h3>
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {unifiedCatalog.map((item) => (
                <div key={item.key} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      <span className="font-mono text-slate-500 mr-2">{item.code}</span>
                      {item.name}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {item.category} · {item.department} · {item.sampleOrModality} · TAT{' '}
                      {item.turnaroundTime}
                    </div>
                  </div>
                  {item.isCustom && item.customId ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatalogId(item.customId);
                          setCatCode(item.code);
                          setCatName(item.name);
                          setCatCategory(item.category);
                          setCatDept(item.department);
                          setCatSample(item.sampleOrModality);
                          setCatPrep(item.prepInstructions);
                          setCatTat(item.turnaroundTime);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#1976D2] hover:bg-slate-100 cursor-pointer"
                        aria-label="Edit custom test"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteCatalogItem(item.customId!)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete custom test"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">Standard</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Clinician Authorization Modal */}
      {authorizingReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
              Clinician Authorization Sign-Off
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Review and authorize dispatch of {authorizingReq.tests.join(', ')} for{' '}
              <strong>{authorizingReq.patientName}</strong>.
            </p>
            <form onSubmit={handleAuthorizeSubmit} className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Authorizing Clinician Name *</span>
                <input
                  type="text"
                  required
                  value={authClinicianName}
                  onChange={(e) => setAuthClinicianName(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Role / Credentials *</span>
                <input
                  type="text"
                  required
                  value={authClinicianRole}
                  onChange={(e) => setAuthClinicianRole(e.target.value)}
                  placeholder="e.g. Attending Physician / Senior Resident"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </label>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAuthorizingReq(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#14B8A6] text-white font-semibold hover:bg-[#0D9488] cursor-pointer"
                >
                  Confirm & Send to Dept
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Results Modal */}
      {resultsReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
              Record Investigation Results
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              {resultsReq.patientName} · {resultsReq.tests.join(', ')}
            </p>
            <form onSubmit={handleResultsSubmit} className="space-y-4 text-xs">
              <textarea
                rows={5}
                required
                value={resultsText}
                onChange={(e) => setResultsText(e.target.value)}
                placeholder="Enter laboratory values, radiology impression, or ECG findings..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResultsReq(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1976D2] text-white font-semibold hover:bg-[#1565C0] cursor-pointer"
                >
                  Save Results & Publish to Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Investigation Request Form Modal */}
      {printableReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Hospital Assist — Investigation Requisition Form
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  Requisition ID: {printableReq.id} · Date: {printableReq.requestedDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrintableReq(null)}
                className="no-print p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F5F8FC] p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block">Patient Name</span>
                <strong className="text-slate-900">{printableReq.patientName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Registration Number</span>
                <strong className="font-mono text-slate-900">{printableReq.regNumber}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Priority / Urgency</span>
                <strong className="text-slate-900">{printableReq.urgency}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Authorization Status</span>
                <strong className="text-slate-900">{printableReq.status}</strong>
              </div>
            </div>

            <div className="text-xs space-y-2">
              <div>
                <span className="font-semibold text-slate-900 block mb-1">
                  Requested Diagnostic Investigations
                </span>
                <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                  {printableReq.tests.map((test) => (
                    <li key={test}>{test}</li>
                  ))}
                </ul>
              </div>
              <p className="text-slate-700">
                <span className="font-semibold text-slate-900">Clinical Indication:</span>{' '}
                {printableReq.clinicalIndication}
              </p>
              {printableReq.specialInstructions && (
                <p className="text-slate-700">
                  <span className="font-semibold text-slate-900">Special Instructions:</span>{' '}
                  {printableReq.specialInstructions}
                </p>
              )}
              <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 block">Prepared By (Intern/Staff)</span>
                  <span className="font-medium text-slate-900">{printableReq.requestedBy}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Authorizing Clinician Signature</span>
                  <span className="font-medium text-slate-900">
                    {printableReq.authorizedBy
                      ? `${printableReq.authorizedBy} (${printableReq.authorizedRole})`
                      : 'Pending Qualified Clinician Authorization'}
                  </span>
                </div>
              </div>
            </div>

            <div className="no-print pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1976D2] text-white text-xs font-semibold hover:bg-[#1565C0] cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Requisition
              </button>
              <button
                type="button"
                onClick={() => setPrintableReq(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
