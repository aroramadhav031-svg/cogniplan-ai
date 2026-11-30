import React, { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, Loader2, Cpu, Terminal } from 'lucide-react';

const PIPELINE_STEPS = [
  { id: 1, label: 'Parsing goal scope & weekly hours constraints', delayMs: 0 },
  { id: 2, label: 'Connecting to Groq LPU inference engine (gpt-oss-120b)', delayMs: 900 },
  { id: 3, label: 'Decomposing progressive milestones & phase dependencies', delayMs: 2100 },
  { id: 4, label: 'Calibrating task durations & focus sprint blocks', delayMs: 3600 },
  { id: 5, label: 'Validating strict JSON schema & schedule feasibility', delayMs: 5200 }
];

const STREAM_LOGS = [
  { time: '0.2s', text: '> Initializing CogniPlan AI decomposition pipeline...' },
  { time: '1.0s', text: '> Dispatching structured system prompt to Groq Cloud LPUs...' },
  { time: '2.2s', text: '> Structuring milestone phases aligned with target completion date...' },
  { time: '3.5s', text: '> Estimating task durations (30m - 90m Pomodoro sprints)...' },
  { time: '4.8s', text: '> Assigning priority weights (High / Medium / Low) across backlog...' },
  { time: '6.0s', text: '> Running schema validation & formatting proposal for Human Review...' }
];

export const AIGenerationLoader = ({ isOpen, goalTitle }) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [visibleLogsCount, setVisibleLogsCount] = useState(1);

  useEffect(() => {
    if (!isOpen) {
      setElapsedMs(0);
      setActiveStepIndex(0);
      setVisibleLogsCount(1);
      return;
    }

    const startTime = Date.now();
    const timer = setInterval(() => {
      const diff = Date.now() - startTime;
      setElapsedMs(diff);

      // Advance pipeline steps based on elapsed time
      let stepIdx = 0;
      for (let i = 0; i < PIPELINE_STEPS.length; i++) {
        if (diff >= PIPELINE_STEPS[i].delayMs) {
          stepIdx = i;
        }
      }
      setActiveStepIndex(stepIdx);

      // Reveal streaming terminal logs smoothly
      const logCount = Math.min(STREAM_LOGS.length, Math.floor(diff / 1000) + 1);
      setVisibleLogsCount(logCount);
    }, 100);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const elapsedSeconds = (elapsedMs / 1000).toFixed(1);
  // Smooth asymptotic progress up to 94% while awaiting network response
  const progressPercent = Math.min(94, Math.round(12 + (elapsedMs / 7500) * 82));

  return (
    <div className="modal-overlay" style={{ zIndex: 1200, backdropFilter: 'blur(10px)' }}>
      <div
        className="modal-content"
        style={{
          maxWidth: 560,
          background: 'linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(30, 27, 75, 0.96))',
          border: '1px solid rgba(129, 140, 248, 0.35)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 40px rgba(99, 102, 241, 0.25)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(99, 102, 241, 0.5)'
            }}>
              <Sparkles size={22} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', margin: 0 }}>
                AI Plan Streaming Runner
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#a5b4fc', margin: '2px 0 0' }}>
                {goalTitle ? `Synthesizing: ${goalTitle}` : 'Generating intelligent execution roadmap...'}
              </p>
            </div>
          </div>

          <div style={{
            padding: '6px 12px',
            borderRadius: 20,
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            color: '#34d399',
            fontSize: '0.8rem',
            fontWeight: 700,
            fontFamily: 'monospace',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}>
            <Cpu size={14} />
            {elapsedSeconds}s
          </div>
        </div>

        {/* Progress Bar */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 6 }}>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>Cognitive Synthesis Progress</span>
            <span style={{ color: '#818cf8', fontWeight: 700 }}>{progressPercent}%</span>
          </div>
          <div style={{
            height: 8,
            background: 'rgba(255, 255, 255, 0.08)',
            borderRadius: 10,
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${progressPercent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #6366f1, #ec4899, #8b5cf6)',
              borderRadius: 10,
              transition: 'width 0.25s ease-out'
            }} />
          </div>
        </div>

        {/* Pipeline Stages */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {PIPELINE_STEPS.map((step, idx) => {
            const isDone = idx < activeStepIndex;
            const isActive = idx === activeStepIndex;

            return (
              <div
                key={step.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: isActive
                    ? 'rgba(99, 102, 241, 0.15)'
                    : isDone
                      ? 'rgba(16, 185, 129, 0.08)'
                      : 'rgba(255, 255, 255, 0.02)',
                  border: isActive
                    ? '1px solid rgba(99, 102, 241, 0.4)'
                    : isDone
                      ? '1px solid rgba(16, 185, 129, 0.25)'
                      : '1px solid rgba(255, 255, 255, 0.05)',
                  opacity: isDone || isActive ? 1 : 0.45,
                  transition: 'all 0.3s ease'
                }}
              >
                {isDone ? (
                  <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0 }} />
                ) : isActive ? (
                  <Loader2 size={16} color="#818cf8" className="spin" style={{ flexShrink: 0 }} />
                ) : (
                  <div style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    border: '2px solid #475569',
                    flexShrink: 0
                  }} />
                )}
                <span style={{
                  fontSize: '0.82rem',
                  fontWeight: isActive ? 600 : 400,
                  color: isDone ? '#a7f3d0' : isActive ? '#e0e7ff' : '#94a3b8'
                }}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Live Terminal Stream Feed */}
        <div style={{
          background: 'rgba(2, 6, 23, 0.85)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: 10,
          padding: 12,
          fontFamily: 'monospace',
          fontSize: '0.75rem',
          minHeight: 105
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: '#64748b',
            fontSize: '0.7rem',
            marginBottom: 8,
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            paddingBottom: 4
          }}>
            <Terminal size={12} />
            <span>LIVE EXECUTION STREAM</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {STREAM_LOGS.slice(0, visibleLogsCount).map((log, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, color: i === visibleLogsCount - 1 ? '#38bdf8' : '#94a3b8' }}>
                <span style={{ color: '#475569' }}>[{log.time}]</span>
                <span>{log.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

