'use client';

import { useState } from 'react';
import { RotateCcw, Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { BUILTIN_TEMPLATES, type BuiltinTemplate } from '@/lib/builtinCertificateTemplates';
import {
  useCreateCertificateTemplate,
  useResetBuiltinTemplate,
} from '@/hooks/admin/useAdminCertificates';
import type { ApiCertificateTemplateRow } from '@/types/api';

interface Props {
  existingTemplates: ApiCertificateTemplateRow[];
  onEditTemplate: (t: ApiCertificateTemplateRow) => void;
}

export function TemplateGallery({ existingTemplates, onEditTemplate }: Props) {
  const [preview, setPreview] = useState<BuiltinTemplate | null>(null);
  const create = useCreateCertificateTemplate();
  const reset = useResetBuiltinTemplate();

  const findLinked = (builtinId: string) =>
    existingTemplates.find((t) => t.design?.builtinId === builtinId);

  const useTemplate = async (builtin: BuiltinTemplate) => {
    const existing = findLinked(builtin.builtinId);
    if (existing) { onEditTemplate(existing); return; }
    const created = await create.mutateAsync({
      name: builtin.name,
      titleEn: builtin.titleEn,
      titleAr: builtin.titleAr,
      programName: builtin.programName,
      orientation: builtin.orientation,
      design: { ...builtin.design, builtinId: builtin.builtinId },
      eligibilityConfig: builtin.eligibilityConfig,
      autoIssue: false,
    });
    onEditTemplate(created);
  };

  const resetTemplate = async (builtin: BuiltinTemplate) => {
    const existing = findLinked(builtin.builtinId);
    if (!existing) return;
    if (!window.confirm(`Reset "${builtin.name}" to its original built-in design? Your customisations will be lost.`)) return;
    await reset.mutateAsync({ templateId: existing.id, builtinId: builtin.builtinId });
  };

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {BUILTIN_TEMPLATES.map((t) => {
          const linked = findLinked(t.builtinId);
          const isPortrait = t.orientation === 'portrait';
          return (
            <div
              key={t.builtinId}
              className="group flex flex-col rounded-xl border border-[#E7E9E3] bg-[#FAFAF7] overflow-hidden hover:border-[#C6A66B] transition-colors"
            >
              <div
                className="relative flex items-center justify-center bg-[#F0EDE3] cursor-pointer"
                style={{ minHeight: isPortrait ? 200 : 150 }}
                onClick={() => setPreview(t)}
              >
                <div
                  className="shadow-md"
                  style={{ width: isPortrait ? 105 : 160, height: isPortrait ? 150 : 112 }}
                  dangerouslySetInnerHTML={{ __html: t.thumbnail }}
                />
                <div className="absolute inset-0 flex items-center justify-center bg-[#202923]/0 group-hover:bg-[#202923]/10 transition-colors">
                  <Eye className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2 p-4">
                <div>
                  <p className="font-semibold text-[#173D35] text-sm">{t.name}</p>
                  <p className="text-xs text-[#737B75] mt-0.5">{t.description}</p>
                  <p className="text-xs text-[#9CA3AF] mt-1 capitalize">{t.orientation}</p>
                </div>
                {linked && (
                  <p className="text-xs text-[#C6A66B] font-medium">
                    Saved as: {linked.name} ({linked.status})
                  </p>
                )}
                <div className="flex gap-2 mt-auto pt-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => void useTemplate(t)}
                    disabled={create.isPending}
                  >
                    {linked ? 'Edit template' : 'Use template'}
                  </Button>
                  {linked && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void resetTemplate(t)}
                      disabled={reset.isPending}
                      aria-label="Reset to original"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={!!preview}
        onClose={() => setPreview(null)}
        title={preview?.name ?? ''}
        description={preview?.description}
        size="lg"
      >
        {preview && (
          <div className="flex flex-col items-center gap-6">
            <div
              className="shadow-lg rounded border border-[#E7E9E3]"
              style={{
                width: preview.orientation === 'portrait' ? 280 : 420,
                height: preview.orientation === 'portrait' ? 400 : 294,
              }}
              dangerouslySetInnerHTML={{ __html: preview.thumbnail }}
            />
            <div className="w-full space-y-2 text-sm text-[#525D56]">
              <div className="flex gap-4 flex-wrap">
                <span><strong>Orientation:</strong> {preview.orientation}</span>
                <span><strong>Style:</strong> {preview.design.borderStyle}</span>
                <span><strong>Font:</strong> {preview.design.fontFamily}</span>
              </div>
              <div><strong>English title:</strong> {preview.titleEn}</div>
              <div dir="rtl" className="text-right"><strong>Arabic title:</strong> {preview.titleAr}</div>
              <div><strong>Body text:</strong> {preview.design.bodyText}</div>
              <div>
                <strong>Signatories:</strong>{' '}
                {(preview.design.signatories ?? []).map((s) => `${s.name} (${s.title})`).join(', ')}
              </div>
            </div>
            <Button
              className="w-full"
              onClick={() => { void useTemplate(preview); setPreview(null); }}
              disabled={create.isPending}
            >
              Use this template
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
