'use client';

import { useState } from 'react';
import { Award, Copy, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, FieldWrapper, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import {
  useAdminCertificateTemplates,
  useCreateCertificateTemplate,
  useUpdateCertificateTemplate,
  useDuplicateCertificateTemplate,
  useArchiveCertificateTemplate,
  useCertificateEligibility,
  useIssueCertificates,
  useAdminIssuedCertificates,
  usePublishCertificate,
  useRevokeCertificate,
} from '@/hooks/admin/useAdminCertificates';
import { TemplateGallery } from '@/features/certificates/TemplateGallery';
import { ImageUploadField } from '@/features/certificates/ImageUploadField';
import { SignatoryEditor, type Signatory } from '@/features/certificates/SignatoryEditor';
import { CertificatePreview } from '@/features/certificates/CertificatePreview';
import type { ApiCertificateTemplateRow, ApiIssuedCertificateRow, ApiCertificateDesign } from '@/types/api';

type Tab = 'gallery' | 'templates' | 'issued';

export default function AdminCertificatesPage() {
  const templates = useAdminCertificateTemplates();
  const issued = useAdminIssuedCertificates();
  const batches = useAdminBatches();
  const duplicateTemplate = useDuplicateCertificateTemplate();
  const archiveTemplate = useArchiveCertificateTemplate();

  const [tab, setTab] = useState<Tab>('gallery');
  const [editing, setEditing] = useState<ApiCertificateTemplateRow | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [search, setSearch] = useState('');

  if (templates.isLoading || issued.isLoading) return <QuerySkeleton />;
  if (templates.isError) return <QueryError error={templates.error} />;
  if (issued.isError) return <QueryError error={issued.error} />;

  const visibleIssued = (issued.data ?? []).filter((row) => {
    if (!search) return true;
    const needle = search.toLowerCase();
    return (
      row.studentNameSnapshot.toLowerCase().includes(needle) ||
      row.certificateNumber.toLowerCase().includes(needle)
    );
  });

  const tabs: { id: Tab; label: string }[] = [
    { id: 'gallery', label: 'Template Gallery' },
    { id: 'templates', label: 'My Templates' },
    { id: 'issued', label: 'Issued Certificates' },
  ];

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-[#737B75]">Results & Reporting</p>
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">Certificate Management</h1>
            <p className="mt-1 text-sm text-[#525D56]">
              Choose a built-in template, customise it, then issue and publish certificates.
            </p>
          </div>
          <Button onClick={() => setEditing({} as ApiCertificateTemplateRow)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Blank template</span>
          </Button>
        </div>
        <div className="mt-5 flex gap-1 border-b border-[#E7E9E3]">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={[
                'px-4 py-2 text-sm font-medium rounded-t-lg transition-colors cursor-pointer',
                tab === t.id ? 'bg-[#173D35] text-white' : 'text-[#525D56] hover:bg-[#F7F5ED]',
              ].join(' ')}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      {tab === 'gallery' && (
        <Card className="p-6">
          <p className="mb-5 text-sm text-[#525D56]">
            Select a professionally designed template. Click <strong>Use template</strong> to save and customise it.
            Use the <strong>reset</strong> button to restore the original design at any time.
          </p>
          <TemplateGallery
            existingTemplates={templates.data ?? []}
            onEditTemplate={(t) => { setEditing(t); setTab('templates'); }}
          />
        </Card>
      )}

      {tab === 'templates' && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {(templates.data ?? []).length === 0 && (
              <Card className="col-span-2 p-8 text-center">
                <p className="text-sm text-[#737B75]">
                  No templates yet. Go to <strong>Template Gallery</strong> to pick one.
                </p>
              </Card>
            )}
            {(templates.data ?? []).map((template) => (
              <Card key={template.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-[#C6A66B]" />
                      <h2 className="font-semibold text-[#173D35]">{template.name}</h2>
                    </div>
                    <p className="mt-1 text-sm text-[#737B75]">{template.titleEn}</p>
                    <p className="mt-1 text-xs text-[#737B75]">
                      {template.orientation} · {template.status} · {template.programName}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="secondary" onClick={() => setEditing(template)}>Edit</Button>
                    <Button
                      variant="ghost"
                      onClick={() => void duplicateTemplate.mutateAsync(template.id)}
                      aria-label="Duplicate"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    {template.status !== 'archived' && (
                      <Button variant="ghost" onClick={() => void archiveTemplate.mutateAsync(template.id)}>
                        Archive
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6">
            <h2 className="font-semibold text-[#173D35]">Eligibility & issuance</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <FieldWrapper label="Certificate template" htmlFor="cert-template">
                <Select id="cert-template" value={selectedTemplateId} onChange={(e) => setSelectedTemplateId(e.target.value)}>
                  <option value="">Select template</option>
                  {(templates.data ?? []).filter((t) => t.status === 'published').map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Select>
              </FieldWrapper>
              <FieldWrapper label="Batch" htmlFor="cert-batch">
                <Select id="cert-batch" value={selectedBatchId} onChange={(e) => setSelectedBatchId(e.target.value)}>
                  <option value="">All batches</option>
                  {(batches.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </FieldWrapper>
            </div>
            {selectedTemplateId ? (
              <EligibilityPanel templateId={selectedTemplateId} batchId={selectedBatchId} />
            ) : (
              <p className="mt-5 text-sm text-[#737B75]">Publish a template, then select it to preview eligibility.</p>
            )}
          </Card>
        </>
      )}

      {tab === 'issued' && (
        <Card className="p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-semibold text-[#173D35]">Issued certificates</h2>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737B75]" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" placeholder="Student or certificate ID" />
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-[#737B75]">
                <tr>
                  <th className="py-3">Student</th><th>Certificate</th>
                  <th>Status</th><th>Issue date</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleIssued.map((row) => <IssuedRow key={row.id} row={row} />)}
              </tbody>
            </table>
            {visibleIssued.length === 0 && (
              <p className="py-8 text-center text-sm text-[#737B75]">No issued certificates found.</p>
            )}
          </div>
        </Card>
      )}

      <TemplateModal template={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function EligibilityPanel({ templateId, batchId }: { templateId: string; batchId: string }) {
  const eligibility = useCertificateEligibility(templateId, batchId || undefined);
  const issue = useIssueCertificates(templateId);
  const [selected, setSelected] = useState<string[]>([]);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [publish, setPublish] = useState(true);

  if (eligibility.isLoading) return <QuerySkeleton />;
  if (eligibility.isError) return <QueryError error={eligibility.error} />;

  const eligible = (eligibility.data ?? []).filter((r) => r.isEligible && !r.existingCertificateId);
  const toggle = (id: string) =>
    setSelected((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);

  const issueSelected = async () => {
    await issue.mutateAsync({ studentIds: selected, issueDate, publish });
    setSelected([]);
  };

  return (
    <div className="mt-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="sm:w-52">
          <FieldWrapper label="Official issue date" htmlFor="cert-issue-date">
            <Input id="cert-issue-date" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
          </FieldWrapper>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
          Publish immediately
        </label>
        <Button disabled={selected.length === 0 || issue.isPending} onClick={() => void issueSelected()}>
          Issue selected ({selected.length})
        </Button>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs text-[#737B75]">
            <tr><th className="py-3">Select</th><th>Student</th><th>Batch</th><th>Result</th><th>Reason</th></tr>
          </thead>
          <tbody>
            {(eligibility.data ?? []).map((row) => (
              <tr key={row.studentId} className="border-b border-[#EEF0EB]">
                <td className="py-3">
                  <input
                    type="checkbox"
                    disabled={!row.isEligible || !!row.existingCertificateId}
                    checked={selected.includes(row.studentId)}
                    onChange={() => toggle(row.studentId)}
                  />
                </td>
                <td className="py-3">{row.studentName}</td>
                <td>{row.batchName}</td>
                <td>{row.isEligible ? 'Eligible' : 'Not eligible'}</td>
                <td className="text-[#737B75]">{row.existingCertificateId ? 'Already issued' : row.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {eligible.length === 0 && (
        <p className="mt-4 text-sm text-[#737B75]">No eligible, unissued students found for this selection.</p>
      )}
    </div>
  );
}

function IssuedRow({ row }: { row: ApiIssuedCertificateRow }) {
  const publish = usePublishCertificate();
  const revoke = useRevokeCertificate();

  const revokeCertificate = async () => {
    const reason = window.prompt('Enter the reason for revoking this certificate:');
    if (!reason?.trim()) return;
    await revoke.mutateAsync({ id: row.id, reason: reason.trim() });
  };

  return (
    <tr className="border-b border-[#EEF0EB]">
      <td className="py-3 font-medium">{row.studentNameSnapshot}</td>
      <td>{row.certificateNumber}</td>
      <td>{row.status}</td>
      <td>{row.issueDate}</td>
      <td>
        <div className="flex gap-1">
          {row.status === 'issued' && (
            <Button variant="secondary" onClick={() => void publish.mutateAsync(row.id)}>Publish</Button>
          )}
          {row.status !== 'revoked' && row.status !== 'replaced' && (
            <Button variant="ghost" onClick={() => void revokeCertificate()}>Revoke</Button>
          )}
        </div>
      </td>
    </tr>
  );
}

function TemplateModal({
  template,
  onClose,
}: {
  template: ApiCertificateTemplateRow | null;
  onClose: () => void;
}) {
  const isNew = !template?.id;
  const create = useCreateCertificateTemplate();
  const update = useUpdateCertificateTemplate(template?.id ?? '');
  const mutoon = useAdminMutoon();

  const [name, setName] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [programName, setProgramName] = useState('Sabeelun Najaah');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [bodyText, setBodyText] = useState('has successfully completed the requirements of');
  const [primaryColor, setPrimaryColor] = useState('#173D35');
  const [accentColor, setAccentColor] = useState('#C6A66B');
  const [backgroundColor, setBackgroundColor] = useState('#FDFBF5');
  const [logoUrl, setLogoUrl] = useState('');
  const [stampUrl, setStampUrl] = useState('');
  const [signatories, setSignatories] = useState<Signatory[]>([]);
  const [requireExamPass, setRequireExamPass] = useState(true);
  const [minExamPercentage, setMinExamPercentage] = useState(70);
  const [autoIssue, setAutoIssue] = useState(false);
  const [requiredMutoonIds, setRequiredMutoonIds] = useState<string[]>([]);

  const templateKey = template ? (isNew ? 'new' : template.id) : 'none';
  const [prevKey, setPrevKey] = useState<string | null>(null);
  if (templateKey !== prevKey) {
    setPrevKey(templateKey);
    if (template) {
      if (isNew) {
        setName(''); setTitleEn('Certificate of Completion'); setTitleAr('شهادة إتمام');
        setProgramName('Sabeelun Najaah'); setOrientation('landscape');
        setBodyText('has successfully completed the requirements of');
        setPrimaryColor('#173D35'); setAccentColor('#C6A66B'); setBackgroundColor('#FDFBF5');
        setLogoUrl(''); setStampUrl(''); setSignatories([]);
        setRequireExamPass(true); setMinExamPercentage(70); setAutoIssue(false);
        setRequiredMutoonIds([]);
      } else {
        const d = template.design ?? {};
        setName(template.name); setTitleEn(template.titleEn); setTitleAr(template.titleAr);
        setProgramName(template.programName); setOrientation(template.orientation);
        setBodyText(d.bodyText ?? 'has successfully completed the requirements of');
        setPrimaryColor(d.primaryColor ?? '#173D35');
        setAccentColor(d.accentColor ?? '#C6A66B');
        setBackgroundColor(d.backgroundColor ?? '#FDFBF5');
        setLogoUrl(d.logoUrl ?? ''); setStampUrl(d.stampUrl ?? '');
        setSignatories((d.signatories ?? []) as Signatory[]);
        setRequireExamPass(template.eligibilityConfig?.requireExamPass ?? true);
        setMinExamPercentage(template.eligibilityConfig?.minExamPercentage ?? 70);
        setAutoIssue(template.autoIssue);
        setRequiredMutoonIds(template.eligibilityConfig?.requiredMutoonIds ?? []);
      }
    }
  }

  if (!template) return null;

  const currentDesign: ApiCertificateDesign = {
    ...(template.design ?? {}),
    bodyText, primaryColor, accentColor, backgroundColor,
    logoUrl: logoUrl || undefined,
    stampUrl: stampUrl || undefined,
    signatories,
  };

  const save = async (status?: 'draft' | 'published') => {
    const payload = {
      name, titleEn, titleAr, programName, orientation, status,
      design: currentDesign,
      eligibilityConfig: {
        requireExamPass,
        minExamPercentage: minExamPercentage || 70,
        requiredMutoonIds,
      },
      autoIssue,
    };
    if (isNew) await create.mutateAsync(payload);
    else await update.mutateAsync(payload);
    onClose();
  };

  return (
    <Modal
      open={!!template}
      onClose={onClose}
      title={isNew ? 'Create certificate template' : `Edit: ${template.name}`}
      size="lg"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ── Left: form ── */}
        <div className="space-y-4 overflow-y-auto">
          <FieldWrapper label="Template name" htmlFor="tmpl-name">
            <Input id="tmpl-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="English title" htmlFor="tmpl-title-en">
            <Input id="tmpl-title-en" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Arabic title" htmlFor="tmpl-title-ar">
            <Input id="tmpl-title-ar" dir="rtl" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Program name" htmlFor="tmpl-program">
            <Input id="tmpl-program" value={programName} onChange={(e) => setProgramName(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Orientation" htmlFor="tmpl-orientation">
            <Select id="tmpl-orientation" value={orientation} onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}>
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Achievement statement" htmlFor="tmpl-body">
            <Textarea id="tmpl-body" value={bodyText} onChange={(e) => setBodyText(e.target.value)} />
          </FieldWrapper>

          {/* Colours */}
          <div className="grid grid-cols-3 gap-3">
            {([
              ['Primary colour', primaryColor, setPrimaryColor],
              ['Accent colour', accentColor, setAccentColor],
              ['Background', backgroundColor, setBackgroundColor],
            ] as [string, string, (v: string) => void][]).map(([lbl, val, set]) => (
              <div key={lbl}>
                <label className="mb-1 block text-sm font-medium text-[#202923]">{lbl}</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={val}
                    onChange={(e) => set(e.target.value)}
                    className="h-9 w-9 cursor-pointer rounded border border-[#E7E9E3]"
                  />
                  <Input value={val} onChange={(e) => set(e.target.value)} className="font-mono text-xs" />
                </div>
              </div>
            ))}
          </div>

          {/* Image uploads */}
          <ImageUploadField
            label="Institution logo"
            value={logoUrl}
            onChange={setLogoUrl}
            hint="Appears top-left on the certificate"
          />
          <ImageUploadField
            label="Official stamp / seal"
            value={stampUrl}
            onChange={setStampUrl}
            hint="Appears bottom-right on the certificate"
          />

          {/* Signatories */}
          <SignatoryEditor value={signatories} onChange={setSignatories} />

          {/* Eligibility */}
          <div className="space-y-2 rounded-lg border border-[#E7E9E3] p-3">
            <p className="text-sm font-medium text-[#202923]">Eligibility rules</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={requireExamPass} onChange={(e) => setRequireExamPass(e.target.checked)} />
              Require examination pass
            </label>
            <FieldWrapper label="Combined oral & written threshold (%)" htmlFor="tmpl-threshold">
              <Input id="tmpl-threshold" type="number" min={0} max={100} value={minExamPercentage} onChange={(e) => setMinExamPercentage(Number(e.target.value))} />
            </FieldWrapper>
            <FieldWrapper label="Required completed Mutoon" htmlFor="tmpl-mutoon">
              <div id="tmpl-mutoon" className="max-h-32 space-y-1.5 overflow-y-auto rounded-lg border border-[#E7E9E3] p-2">
                {(mutoon.data ?? []).map((item) => (
                  <label key={item.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={requiredMutoonIds.includes(item.id)}
                      onChange={(ev) =>
                        setRequiredMutoonIds((cur) =>
                          ev.target.checked ? [...cur, item.id] : cur.filter((id) => id !== item.id),
                        )
                      }
                    />
                    {item.title}
                  </label>
                ))}
                {(mutoon.data ?? []).length === 0 && (
                  <p className="text-xs text-[#737B75]">No Mutoon records available.</p>
                )}
              </div>
            </FieldWrapper>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={autoIssue} onChange={(e) => setAutoIssue(e.target.checked)} />
              Enable automatic issuance
            </label>
          </div>
        </div>

        {/* ── Right: live preview ── */}
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-widest text-[#737B75]">Live preview</p>
          <CertificatePreview
            titleEn={titleEn}
            titleAr={titleAr}
            programName={programName}
            bodyText={bodyText}
            design={currentDesign}
            orientation={orientation}
          />
          <p className="text-xs text-[#9CA3AF]">
            Preview reflects your colour and content changes. The final PDF will render the full template layout.
          </p>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => void save('draft')}>Save draft</Button>
        <Button onClick={() => void save('published')}>Publish</Button>
      </div>
    </Modal>
  );
}
