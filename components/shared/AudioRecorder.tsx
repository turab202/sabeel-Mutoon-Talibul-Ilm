'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, RotateCcw, Square, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AudioPlayer } from '@/components/shared/AudioPlayer';

export function AudioRecorder({
  assignmentTitle,
  existingStatus,
  onRecordingStateChange,
  onSaveDraft,
  onSubmitAudio,
}: {
  assignmentTitle: string;
  existingStatus?: string;
  onRecordingStateChange?: (isRecording: boolean) => void;
  onSaveDraft: (
    durationSeconds: number,
    source: 'browser_mic' | 'audio_upload',
    audioUrl?: string
  ) => void;
  onSubmitAudio: (
    durationSeconds: number,
    source: 'browser_mic' | 'audio_upload',
    audioUrl?: string
  ) => void;
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedSeconds, setRecordedSeconds] = useState(0);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [source, setSource] = useState<'browser_mic' | 'audio_upload'>('browser_mic');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [micModeLabel, setMicModeLabel] = useState<string>('Simulated preview');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const startRecording = async () => {
    setFeedbackBanner(null);
    setSelectedFileName(null);
    setAudioUrl(undefined);
    setSource('browser_mic');
    setRecordedSeconds(0);
    setIsRecording(true);
    onRecordingStateChange?.(true);

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        setMicModeLabel('Live browser microphone');
      } catch {
        setMicModeLabel('Simulated microphone (mic permission unavailable)');
      }
    } else {
      setMicModeLabel('Simulated microphone');
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    onRecordingStateChange?.(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    } else if (recordedSeconds < 3) {
      setRecordedSeconds(18);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsRecording(false);
    onRecordingStateChange?.(false);
    setSource('audio_upload');
    setSelectedFileName(file.name);
    setAudioUrl(URL.createObjectURL(file));
    setRecordedSeconds(94);
    setFeedbackBanner(null);
  };

  const resetClip = () => {
    setIsRecording(false);
    onRecordingStateChange?.(false);
    setRecordedSeconds(0);
    setSelectedFileName(null);
    setAudioUrl(undefined);
    setFeedbackBanner(null);
  };

  const hasClip = !isRecording && recordedSeconds > 0;
  const isResubmission =
    existingStatus === 'correction_needed' || existingStatus === 'resubmission_required';

  return (
    <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#E7E9E3]">
        <div>
          <h3 className="text-sm font-semibold text-[#202923]">
            {isResubmission ? 'Record Corrected Recitation (From Memory)' : 'Record or Upload Recitation (From Memory)'}
          </h3>
          <p className="text-xs text-[#737B75] mt-0.5">
            Recite without reading from the screen · local browser preview stays in-session
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-[#525D56]">
          {isRecording
            ? `Recording: ${String(Math.floor(recordedSeconds / 60)).padStart(2, '0')}:${String(recordedSeconds % 60).padStart(2, '0')}`
            : hasClip
            ? `Ready (${recordedSeconds}s)`
            : 'No recording yet'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {!isRecording ? (
          <Button variant="primary" size="sm" onClick={startRecording}>
            <Mic className="w-4 h-4" />
            <span>Start Recording</span>
          </Button>
        ) : (
          <Button variant="danger" size="sm" onClick={stopRecording}>
            <Square className="w-3.5 h-3.5" />
            <span>Stop Recording</span>
          </Button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={isRecording}
        >
          <Upload className="w-4 h-4" />
          <span>Upload Audio File</span>
        </Button>

        {hasClip && (
          <Button variant="ghost" size="sm" onClick={resetClip}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Clip</span>
          </Button>
        )}

        {selectedFileName && (
          <span className="text-xs text-[#525D56] truncate max-w-xs">
            Selected: {selectedFileName}
          </span>
        )}
      </div>

      {hasClip && (
        <div className="space-y-4 pt-2">
          <AudioPlayer
            title={selectedFileName ?? `Recorded Recitation — ${assignmentTitle}`}
            subtitle={
              source === 'audio_upload'
                ? 'Uploaded local audio preview'
                : `${micModeLabel} preview`
            }
            durationSeconds={recordedSeconds}
            srcUrl={audioUrl}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onSaveDraft(recordedSeconds, source, audioUrl);
                setFeedbackBanner('Draft saved locally in this preview session.');
              }}
            >
              Save Draft
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onSubmitAudio(recordedSeconds, source, audioUrl);
                setFeedbackBanner(
                  isResubmission
                    ? 'Corrected resubmission recorded and queued for teacher review.'
                    : 'Audio submission recorded and queued for teacher review.'
                );
              }}
            >
              {isResubmission ? 'Submit Corrected Recording' : 'Submit for Review'}
            </Button>
          </div>
        </div>
      )}

      {feedbackBanner && (
        <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedbackBanner}</span>
        </div>
      )}
    </div>
  );
}
