import React, { useState, useEffect } from 'react';
import { ActivityIcon, ShieldAlertIcon, ShieldCheckIcon, CpuIcon, RefreshIcon, AlertTriangleIcon } from './SvgIcons';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const [batchInput, setBatchInput] = useState('');
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchResults, setBatchResults] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleBatchScan = async () => {
    const urls = batchInput.split('\n').map(u => u.trim()).filter(Boolean);
    if (urls.length === 0) return;

    setBatchLoading(true);
    setBatchResults(null);
    try {
      const res = await fetch('/api/batch-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls })
      });
      if (res.ok) {
        const data = await res.json();
        setBatchResults(data);
        fetchStats(); // Refresh dashboard metrics
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBatchLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      {/* Top Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Executive Threat Intelligence Dashboard</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>System analytics, real-time threat overview, and batch scanner</p>
        </div>
        <button className="btn-secondary" onClick={fetchStats} disabled={loading}>
          <RefreshIcon style={{ width: 16, height: 16 }} /> Refresh Telemetry
        </button>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Total URLs Scanned</span>
            <span className="stat-value">{stats ? stats.total_scans : '--'}</span>
          </div>
          <div className="stat-icon-wrapper">
            <ActivityIcon />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Phishing Detections</span>
            <span className="stat-value" style={{ color: 'var(--threat-red)' }}>
              {stats ? stats.phishing_count : '--'}
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--threat-bg)', color: 'var(--threat-red)' }}>
            <ShieldAlertIcon />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Legitimate Clean URLs</span>
            <span className="stat-value" style={{ color: 'var(--safe-green)' }}>
              {stats ? stats.legitimate_count : '--'}
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--safe-bg)', color: 'var(--safe-green)' }}>
            <ShieldCheckIcon />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">ML Accuracy Score</span>
            <span className="stat-value" style={{ color: 'var(--accent-cyan)' }}>
              {stats ? `${stats.model_accuracy}%` : '--'}
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <CpuIcon />
          </div>
        </div>
      </div>

      {/* Main Grid Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        {/* Risk Level Distribution */}
        <div className="card">
          <h3 className="card-title">Risk Level Severity Breakdown</h3>
          <p className="card-desc">Distribution of scanned URLs categorized by threat risk level</p>

          {stats && stats.risk_distribution && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                  <span style={{ color: 'var(--threat-red)', fontWeight: 600 }}>Critical Severity</span>
                  <span>{stats.risk_distribution.Critical} URLs</span>
                </div>
                <div style={{ background: 'var(--border-color)', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ background: 'var(--threat-red)', height: '100%', width: `${stats.total_scans ? (stats.risk_distribution.Critical / stats.total_scans * 100) : 0}%` }}></div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                  <span style={{ color: 'var(--warning-amber)', fontWeight: 600 }}>High Risk</span>
                  <span>{stats.risk_distribution.High} URLs</span>
                </div>
                <div style={{ background: 'var(--border-color)', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ background: 'var(--warning-amber)', height: '100%', width: `${stats.total_scans ? (stats.risk_distribution.High / stats.total_scans * 100) : 0}%` }}></div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                  <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>Medium Risk</span>
                  <span>{stats.risk_distribution.Medium} URLs</span>
                </div>
                <div style={{ background: 'var(--border-color)', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ background: 'var(--accent-cyan)', height: '100%', width: `${stats.total_scans ? (stats.risk_distribution.Medium / stats.total_scans * 100) : 0}%` }}></div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                  <span style={{ color: 'var(--safe-green)', fontWeight: 600 }}>Low Risk / Clean</span>
                  <span>{stats.risk_distribution.Low} URLs</span>
                </div>
                <div style={{ background: 'var(--border-color)', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ background: 'var(--safe-green)', height: '100%', width: `${stats.total_scans ? (stats.risk_distribution.Low / stats.total_scans * 100) : 0}%` }}></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recent Threat Detections */}
        <div className="card">
          <h3 className="card-title">Recent Malicious Detections</h3>
          <p className="card-desc">Latest flagged phishing URLs captured by detection engine</p>

          <div style={{ marginTop: '1rem' }}>
            {stats && stats.recent_threats && stats.recent_threats.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stats.recent_threats.map((threat) => (
                  <div key={threat.id} style={{ background: 'rgba(244, 63, 94, 0.05)', border: '1px solid var(--threat-border)', padding: '0.75rem 1rem', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '1rem' }}>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {threat.url}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Flagged Risk: <span style={{ color: 'var(--threat-red)' }}>{threat.risk_level}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--threat-red)' }}>
                      {threat.confidence}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                No active threats flagged yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Batch Scanner Tool */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 className="card-title">Bulk / Batch URL Analyzer</h3>
        <p className="card-desc">Submit multiple target URLs (one per line) for concurrent security evaluation</p>

        <textarea
          className="input-field"
          style={{ width: '100%', height: '110px', resize: 'vertical', marginBottom: '1rem' }}
          placeholder="https://google.com&#10;http://longphishingsite.tk/verify&#10;https://secure-login-site.net/account"
          value={batchInput}
          onChange={(e) => setBatchInput(e.target.value)}
        />

        <button className="btn-primary" onClick={handleBatchScan} disabled={batchLoading}>
          {batchLoading ? 'Processing Batch...' : 'Analyze Batch URLs'}
        </button>

        {batchResults && (
          <div style={{ marginTop: '1.5rem' }}>
            <h4 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.75rem' }}>
              Batch Scan Results ({batchResults.total} URLs Processed)
            </h4>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Target URL</th>
                    <th>Classification</th>
                    <th>Confidence</th>
                    <th>Risk Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {batchResults.results.map((res, i) => (
                    <tr key={i}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{res.url}</td>
                      <td>
                        <span className={`status-badge ${res.is_phishing ? 'phishing' : 'legitimate'}`} style={{ fontSize: '0.6875rem', padding: '0.2rem 0.5rem' }}>
                          {res.status}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{res.confidence_score}%</td>
                      <td style={{ color: res.is_phishing ? 'var(--threat-red)' : 'var(--safe-green)', fontWeight: 600 }}>
                        {res.risk_level}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
