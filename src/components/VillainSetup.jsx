import React, { useState, useRef } from 'react';
import { getHostagePublicUrl } from '../store/villain-store.js';

export default function VillainSetup({ userId, profile, settings, shameLog, onUpdate, onUploadHostage, onRemoveHostage, onTestShame }) {
  const [tab, setTab] = useState('nemesis');
  const [nemesisName, setNemesisName] = useState(settings?.nemesisName || '');
  const [nemesisEmail, setNemesisEmail] = useState(settings?.nemesisEmail || '');
  const [hostageLabel, setHostageLabel] = useState(settings?.hostageLabel || '');
  const [uploading, setUploading] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const fileRef = useRef(null);

  const nemesisEnabled = settings?.nemesisEnabled || false;
  const hostageEnabled = settings?.hostageEnabled || false;
  const hostageImagePath = settings?.hostageImagePath;
  const blurLevel = settings?.hostageBlurLevel ?? 50;
  const imageUrl = getHostagePublicUrl(hostageImagePath);

  const saveNemesis = () => {
    onUpdate({ nemesisName, nemesisEmail, nemesisEnabled: true });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    await onUploadHostage(file);
    setUploading(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    setUploading(true);
    await onUploadHostage(file);
    setUploading(false);
  };

  const handleTestShame = () => {
    onTestShame();
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
  };

  return (
    <div className="villain-setup">
      <div className="villain-header">
        <h1 className="villain-title">Villain Mode</h1>
        <p className="villain-subtitle">Accountability through psychological warfare</p>
      </div>

      <div className="villain-tabs">
        <button className={`villain-tab ${tab === 'nemesis' ? 'active' : ''}`} onClick={() => setTab('nemesis')}>
          The Nemesis
        </button>
        <button className={`villain-tab ${tab === 'hostage' ? 'active' : ''}`} onClick={() => setTab('hostage')}>
          The Hostage
        </button>
      </div>

      {tab === 'nemesis' && (
        <div className="villain-section">
          <div className="villain-section-header">
            <h2>The Nemesis</h2>
            <p>Assign someone who will be notified every time you skip a task. They'll receive an email that simply says: <em>"{profile?.name || 'You'} gave up again."</em></p>
            <p className="villain-fine-print">No context. No explanation. Just that.</p>
          </div>

          <div className="villain-form">
            <div className="villain-field">
              <label>Nemesis Name</label>
              <input
                type="text"
                placeholder="e.g. Your best friend, your mom, Elon..."
                value={nemesisName}
                onChange={e => setNemesisName(e.target.value)}
              />
            </div>
            <div className="villain-field">
              <label>Nemesis Email</label>
              <input
                type="email"
                placeholder="nemesis@example.com"
                value={nemesisEmail}
                onChange={e => setNemesisEmail(e.target.value)}
              />
            </div>

            <div className="villain-actions">
              <button
                className="villain-btn primary"
                onClick={saveNemesis}
                disabled={!nemesisName || !nemesisEmail}
              >
                {nemesisEnabled ? 'Update Nemesis' : 'Activate Nemesis'}
              </button>

              {nemesisEnabled && (
                <button className="villain-btn danger" onClick={() => onUpdate({ nemesisEnabled: false })}>
                  Disable
                </button>
              )}

              {nemesisEnabled && (
                <button className="villain-btn secondary" onClick={handleTestShame} disabled={testSent}>
                  {testSent ? 'Shame Sent!' : 'Test Shame'}
                </button>
              )}
            </div>

            {nemesisEnabled && (
              <div className="villain-status-badge active">
                Active — {nemesisName} is watching
              </div>
            )}
          </div>

          {shameLog.length > 0 && (
            <div className="shame-log">
              <h3>Shame History</h3>
              <div className="shame-log-list">
                {shameLog.map(entry => (
                  <div key={entry.id} className="shame-log-item">
                    <span className="shame-log-message">
                      "{profile?.name || 'You'} gave up again." — skipped: {entry.taskTitle || 'a task'}
                    </span>
                    <span className="shame-log-time">
                      {new Date(entry.sentAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'hostage' && (
        <div className="villain-section">
          <div className="villain-section-header">
            <h2>The Hostage</h2>
            <p>Upload a photo of something you love. Complete tasks to reveal it. Skip tasks and it disappears forever.</p>
            <p className="villain-fine-print">Your dog is counting on you.</p>
          </div>

          {!hostageImagePath ? (
            <div
              className="hostage-upload-zone"
              onClick={() => fileRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={handleDrop}
            >
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
              {uploading ? (
                <div className="upload-status">Uploading...</div>
              ) : (
                <>
                  <div className="upload-icon">&#128247;</div>
                  <div className="upload-text">Drop an image here or click to upload</div>
                  <div className="upload-hint">Your pet, your car, your favorite mug...</div>
                </>
              )}
            </div>
          ) : (
            <div className="hostage-preview">
              <div className="hostage-preview-image-container">
                <img
                  src={imageUrl}
                  alt={hostageLabel || 'Your hostage'}
                  className="hostage-preview-image"
                  style={{
                    filter: blurLevel >= 100
                      ? 'blur(30px) grayscale(1) brightness(0.3)'
                      : `blur(${(blurLevel / 100) * 30}px) grayscale(${blurLevel / 200})`,
                  }}
                />
                <div className="hostage-preview-meter">
                  <div className="hostage-preview-meter-fill" style={{ width: `${100 - blurLevel}%` }} />
                </div>
              </div>

              <div className="hostage-preview-info">
                <div className="hostage-preview-stat">
                  <span className="hostage-preview-stat-label">Visibility</span>
                  <span className="hostage-preview-stat-value">{100 - blurLevel}%</span>
                </div>
                <div className="hostage-preview-stat">
                  <span className="hostage-preview-stat-label">Status</span>
                  <span className={`hostage-preview-stat-value ${blurLevel >= 100 ? 'lost' : blurLevel > 70 ? 'danger' : ''}`}>
                    {blurLevel >= 100 ? 'LOST' : blurLevel > 70 ? 'CRITICAL' : blurLevel > 40 ? 'BLURRING' : 'SAFE'}
                  </span>
                </div>
              </div>

              <div className="villain-field">
                <label>Hostage Name</label>
                <input
                  type="text"
                  placeholder="e.g. My cat Mochi"
                  value={hostageLabel}
                  onChange={e => setHostageLabel(e.target.value)}
                  onBlur={() => onUpdate({ hostageLabel })}
                />
              </div>

              <div className="villain-actions">
                <button
                  className="villain-btn primary"
                  onClick={() => onUpdate({ hostageEnabled: !hostageEnabled })}
                >
                  {hostageEnabled ? 'Disable Hostage' : 'Enable Hostage'}
                </button>
                <button className="villain-btn danger" onClick={onRemoveHostage}>
                  Release Hostage
                </button>
                {blurLevel >= 100 && (
                  <button className="villain-btn secondary" onClick={() => onUpdate({ hostageBlurLevel: 50 })}>
                    Reset (New Chance)
                  </button>
                )}
              </div>

              {hostageEnabled && (
                <div className={`villain-status-badge ${blurLevel >= 100 ? 'lost' : 'active'}`}>
                  {blurLevel >= 100 ? 'Hostage lost. Reset to try again.' : `Hostage active — ${100 - blurLevel}% visible`}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
