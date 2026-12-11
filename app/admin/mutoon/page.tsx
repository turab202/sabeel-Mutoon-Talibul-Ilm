'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Library, Plus } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { MutoonBook } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';

export default function AdminMutoonPage() {
  const { mutoon, createMutoonMock } = useSabeel();

  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [arabicTitle, setArabicTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [arabicAuthor, setArabicAuthor] = useState('');
  const [discipline, setDiscipline] = useState<MutoonBook['discipline']>('Aqeedah');
  const [level, setLevel] = useState<MutoonBook['level']>('Foundational');
  const [totalSections, setTotalSections] = useState('4');
  const [totalLines, setTotalLines] = useState('40');
  const [summary, setSummary] = useState('');
  const [sampleArabic, setSampleArabic] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const openAddModal = () => {
    setTitle('');
    setArabicTitle('');
    setAuthor('');
    setArabicAuthor('');
    setDiscipline('Aqeedah');
    setLevel('Foundational');
    setTotalSections('4');
    setTotalLines('40');
    setSummary('');
    setSampleArabic('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !arabicTitle.trim() || !author.trim() || !sampleArabic.trim()) {
      setFormError('Please provide English/Arabic titles, author, and an Arabic matn excerpt.');
      return;
    }

    createMutoonMock({
      title: title.trim(),
      arabicTitle: arabicTitle.trim(),
      author: author.trim(),
      arabicAuthor: arabicAuthor.trim() || author.trim(),
      discipline,
      level,
      totalSections: Number(totalSections) || 4,
      totalLinesOrItems: Number(totalLines) || 40,
      summary: summary.trim() || 'Classical Mutoon text included in Sabeelun Najaah.',
      sampleArabicExcerpt: sampleArabic.trim(),
    });
    setNotice(`Added "${title.trim()}" to the Sabeel Mutoon Library.`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Classical Texts Catalog · {mutoon.length} Registered Mutoon
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Mutoon Library Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Maintain verified Arabic texts, scholarly metadata, and section counts assigned across
            Sabeelun Najaah cohorts.
          </p>
        </div>

        <Button onClick={openAddModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Mutoon Text</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="space-y-5">
        {mutoon.map((book) => (
          <Card key={book.id}>
            <CardHeader
              title={book.title}
              subtitle={`${book.author} · ${book.discipline} · ${book.level}`}
              action={
                <span className="text-xs font-mono-tabular text-[#737B75]">
                  {book.totalSections} sections · {book.totalLinesOrItems} items
                </span>
              }
            />
            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#525D56]">{book.summary}</p>
              <ArabicTextBlock
                title={book.arabicTitle}
                sourceLabel={book.arabicAuthor}
                text={book.sampleArabicExcerpt}
                size="sm"
              />
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Classical Matn"
        description="Add a new Mutoon text with RTL Arabic excerpt for assignment across batches."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Text Identity</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="English Title" htmlFor="m-title" required>
              <Input
                id="m-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Al-Usool As-Sittah"
              />
            </FieldWrapper>
            <FieldWrapper label="Arabic Title" htmlFor="m-ar" required>
              <Input
                id="m-ar"
                dir="rtl"
                lang="ar"
                className="font-arabic text-base"
                value={arabicTitle}
                onChange={(e) => setArabicTitle(e.target.value)}
                placeholder="الأصول الستة"
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Author" htmlFor="m-author" required>
              <Input
                id="m-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Imam Muhammad ibn Abd Al-Wahhab"
              />
            </FieldWrapper>
            <FieldWrapper label="Arabic Author Name" htmlFor="m-ar-author">
              <Input
                id="m-ar-author"
                dir="rtl"
                lang="ar"
                className="font-arabic text-base"
                value={arabicAuthor}
                onChange={(e) => setArabicAuthor(e.target.value)}
                placeholder="الإمام محمد بن عبد الوهاب"
              />
            </FieldWrapper>
          </div>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Curriculum Details</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FieldWrapper label="Discipline" htmlFor="m-disc">
              <Select
                id="m-disc"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as MutoonBook['discipline'])}
              >
                <option value="Aqeedah">Aqeedah</option>
                <option value="Hadith">Hadith</option>
                <option value="Fiqh">Fiqh</option>
                <option value="Nahw">Nahw</option>
                <option value="Mustalah">Mustalah</option>
                <option value="Adab">Adab</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Level" htmlFor="m-lvl">
              <Select
                id="m-lvl"
                value={level}
                onChange={(e) => setLevel(e.target.value as MutoonBook['level'])}
              >
                <option value="Foundational">Foundational</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Sections" htmlFor="m-sec">
              <Input
                id="m-sec"
                type="number"
                min={1}
                value={totalSections}
                onChange={(e) => setTotalSections(e.target.value)}
              />
            </FieldWrapper>
            <FieldWrapper label="Total Lines" htmlFor="m-lines">
              <Input
                id="m-lines"
                type="number"
                min={1}
                value={totalLines}
                onChange={(e) => setTotalLines(e.target.value)}
              />
            </FieldWrapper>
          </div>

          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Text Content</h3>
          <FieldWrapper label="Summary" htmlFor="m-sum">
            <Input
              id="m-sum"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief overview of the matn and its place in the curriculum..."
            />
          </FieldWrapper>

          <FieldWrapper label="Sample Arabic Excerpt" htmlFor="m-excerpt" required>
            <Textarea
              id="m-excerpt"
              dir="rtl"
              lang="ar"
              rows={3}
              className="font-arabic text-base leading-relaxed"
              value={sampleArabic}
              onChange={(e) => setSampleArabic(e.target.value)}
              placeholder="أدخل نص المتن مع التشكيل..."
            />
          </FieldWrapper>

          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              <Library className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Mutoon Text</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
