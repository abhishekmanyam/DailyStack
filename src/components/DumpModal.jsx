import React from 'react';
import useAIPipeline from '../hooks/useAIPipeline.js';

export default function DumpModal({ onClose, onTasksCreated, existingTasks }) {
  const pipeline = useAIPipeline({ existingTasks, onTasksCreated });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass-strong" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Brain Dump</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>

        <textarea
          className="dump-textarea"
          placeholder="Let it all out... List tasks, notes, ideas, ramblings, everything on your mind."
          value={pipeline.dump}
          onChange={e => pipeline.setDump(e.target.value)}
          disabled={pipeline.phase !== 'dump'}
          autoFocus
        />

        {pipeline.chatLog.length > 0 && (
          <div className="chat-area">
            {pipeline.chatLog.map((msg, i) => (
              <div key={i} className={`chat-bubble ${msg.role}`}>
                {msg.text}
              </div>
            ))}

            {pipeline.phase === 'answering' && (
              <>
                <div className="chat-input-row">
                  <input
                    className="chat-input"
                    value={pipeline.answerInput}
                    onChange={e => pipeline.setAnswerInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && pipeline.handleAnswer()}
                    placeholder="Type your answer..."
                    autoFocus
                  />
                  <button className="chat-send-btn" onClick={pipeline.handleAnswer}>Send</button>
                </div>
                <button
                  className="chat-send-btn"
                  onClick={pipeline.handleSkip}
                  style={{ alignSelf: 'flex-end', marginTop: 4 }}
                >
                  Skip remaining
                </button>
              </>
            )}
          </div>
        )}

        {pipeline.error && (
          <div style={{ color: '#ffb4ab', fontSize: 13, marginTop: 12 }}>{pipeline.error}</div>
        )}

        <button
          className="process-btn"
          onClick={pipeline.handleProcess}
          disabled={pipeline.loading || !pipeline.dump.trim() || pipeline.phase === 'answering'}
        >
          {pipeline.loading ? (
            <>
              <span className="spinner" />
              {pipeline.phase === 'clarifying' ? 'Analyzing...' : pipeline.phase === 'processing' ? 'Creating tasks...' : 'Processing...'}
            </>
          ) : (
            'Process Tasks'
          )}
        </button>
      </div>
    </div>
  );
}
