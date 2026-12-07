import React, { useState, useEffect } from 'react';
import { SearchIcon, ShieldAlertIcon, ShieldCheckIcon, AlertTriangleIcon, GlobeIcon, CpuIcon } from './SvgIcons';

const SAMPLE_URLS = [
  "https://www.longphishingsite.tk/login-verify-account-123",
  "https://www.google.com",
  "http://192.168.1.1/@secure-paypal.xyz",
  "https://secure-login-site.net/account/verify",
  "https://github.com/facebook/react"
];

export default function Scanner() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [feedbackSent, setFeedbackSent] = useState(false);

  // What-If Simulator State (all 10 real ML model features)
  const [showSimulator, setShowSimulator] = useState(false);
  const [simFeatures, setSimFeatures] = useState({
    url_length_flag: 1,
    has_at_symbol: 0,
    num_subdomains: 2,
    has_prefix_suffix: 1,
    has_ip_address: 0,
    no_https: 1,
    has_suspicious_keyword: 1,
    depth_flag: 0,
    has_double_slash: 0,
    tld_risk: 1
  });
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState(null);

  useEffect(() => {
    if (!showSimulator) return;

    let cancelled = false;
    const runSimulation = async () => {
      setSimLoading(true);
      setSimError(null);
      try {
        const res = await fetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(simFeatures)
        });
        if (!res.ok) {
          throw new Error('Failed to run ML simulation.');
        }
        const data = await res.json();
        if (!cancelled) {
          setSimResult(data);
        }
      } catch (err) {
        if (!cancelled) {
          setSimError(err.message);
        }
      } finally {
        if (!cancelled) {
          setSimLoading(false);
        }
      }
    };

    runSimulation();
    return () => {
      cancelled = true;
    };
  }, [showSimulator, simFeatures]);

  const handleScan = async (targetUrl = url) => {
    if (!targetUrl.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setFeedbackSent(false);

    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl.trim() })
      });

      if (!response.ok) {
        throw new Error('Scan failed. Please check backend connection.');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSampleClick = (sample) => {
    setUrl(sample);
    handleScan(sample);
  };

  const submitFeedback = async (reportedStatus) => {
    if (!result) return;
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: result.url,
          predicted_status: result.status,
          reported_status: reportedStatus,
          user_notes: "Reported via Scanner interface"
        })
      });
      if (res.ok) {
        setFeedbackSent(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="scanner-container">
      <div className="card">
        <h2 className="card-title">
          <GlobeIcon style={{ color: 'var(--accent-primary)' }} />
          Real-time URL Threat & Phishing Scanner
        </h2>
        <p className="card-desc">
          Enter a web address to perform lexical, structural, and machine learning feature extraction to classify phishing risks.
        </p>

        <form onSubmit={(e) => { e.preventDefault(); handleScan(); }} className="scan-input-group">
          <input
            type="text"
            className="input-field"
            placeholder="Paste URL (e.g., https://example.com/login-verify)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <span>Analyzing...</span>
            ) : (
              <>
                <SearchIcon style={{ width: 18, height: 18 }} /> Scan URL
              </>
            )}
          </button>
        </form>

        <div className="sample-urls">
          <span className="sample-label">Test Samples:</span>
          {SAMPLE_URLS.map((sample, idx) => (
            <button key={idx} className="chip" onClick={() => handleSampleClick(sample)}>
              {sample.length > 35 ? sample.substring(0, 35) + '...' : sample}
            </button>
          ))}
        </div>

        {error && (
          <div className="result-box phishing" style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--threat-red)' }}>
              <AlertTriangleIcon />
              <span>{error}</span>
            </div>
          </div>
        )}

        {result && (
          <div className={`result-box ${result.is_phishing ? 'phishing' : 'legitimate'}`}>
            <div className="result-header">
              <div>
                <span className={`status-badge ${result.is_phishing ? 'phishing' : 'legitimate'}`}>
                  {result.is_phishing ? <ShieldAlertIcon style={{ width: 16, height: 16 }} /> : <ShieldCheckIcon style={{ width: 16, height: 16 }} />}
                  {result.status} Site Detected
                </span>
                <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Scanned Target: <code style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{result.url}</code>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="confidence-score" style={{ color: result.is_phishing ? 'var(--threat-red)' : 'var(--safe-green)' }}>
                  {result.confidence_score}%
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Predicted Class Probability</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1rem' }}>
              <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', padding: '0.5rem 1rem', borderRadius: 6, fontSize: '0.8125rem' }}>
                Risk Classification: <strong style={{ color: result.risk_level === 'Critical' || result.risk_level === 'High' ? 'var(--threat-red)' : 'var(--safe-green)' }}>{result.risk_level}</strong>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', padding: '0.5rem 1rem', borderRadius: 6, fontSize: '0.8125rem' }}>
                Phishing Probability: <strong>{(result.phishing_probability * 100).toFixed(1)}%</strong>
              </div>
            </div>

            {/* Warnings Section */}
            {result.warnings && result.warnings.length > 0 && (
              <div style={{ marginTop: '1.25rem' }}>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--warning-amber)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <AlertTriangleIcon style={{ width: 16, height: 16 }} /> Detected Risk Indicators ({result.warnings.length}):
                </div>
                <ul style={{ paddingLeft: '1.25rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  {result.warnings.map((warn, i) => (
                    <li key={i} style={{ marginBottom: '0.25rem' }}>{warn}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Extracted Features */}
            <div style={{ marginTop: '1.5rem' }}>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>
                Extracted URL Feature Signals (10 Model Inputs)
              </h4>
              <div className="feature-grid">
                <div className="feature-item">
                  <span className="feature-name">URL Length</span>
                  <span className="feature-value">{result.features.url_length} chars ({result.features.url_length_flag ? 'Long >=54' : 'Normal'})</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">@ Symbol</span>
                  <span className="feature-value">{result.features.has_at_symbol ? 'Detected' : 'None'}</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">Subdomains</span>
                  <span className="feature-value">{result.features.num_subdomains} count</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">Prefix / Suffix (-)</span>
                  <span className="feature-value">{result.features.has_prefix_suffix ? 'Present' : 'None'}</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">IP Address Host</span>
                  <span className="feature-value">{result.features.has_ip_address ? 'Raw IP' : 'Domain'}</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">URL Scheme</span>
                  <span className="feature-value" style={{ color: result.features.no_https ? 'var(--threat-red)' : 'var(--safe-green)' }}>
                    {result.features.no_https ? 'HTTP / None' : 'HTTPS'}
                  </span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">Suspicious Keywords</span>
                  <span className="feature-value">{result.features.has_suspicious_keyword ? 'Match Found' : 'Clean'}</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">Path Depth</span>
                  <span className="feature-value">{result.features.url_depth} segments ({result.features.depth_flag ? 'Deep >=4' : 'Normal'})</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">Double Slash (//)</span>
                  <span className="feature-value">{result.features.has_double_slash ? 'Redirect Detected' : 'None'}</span>
                </div>
                <div className="feature-item">
                  <span className="feature-name">TLD Risk</span>
                  <span className="feature-value">{result.features.tld_risk ? 'High Risk TLD' : 'Standard TLD'}</span>
                </div>
              </div>
            </div>

            {/* Honest Ensemble Model Breakdown & Inspection Scope */}
            <div style={{ marginTop: '1.5rem', background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: 8, padding: '1rem' }}>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                Ensemble Model Breakdown & Inspection Scope
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.8125rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Logistic Regression P(Phishing):</span>{' '}
                  <strong>{result.lr_probability !== undefined ? `${(result.lr_probability * 100).toFixed(1)}%` : '--'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Random Forest P(Phishing):</span>{' '}
                  <strong>{result.rf_probability !== undefined ? `${(result.rf_probability * 100).toFixed(1)}%` : '--'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Decision Threshold:</span>{' '}
                  <strong>{result.threshold !== undefined ? `${(result.threshold * 100).toFixed(0)}%` : '45%'}</strong>
                </div>
              </div>
              <div style={{ marginTop: '0.625rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Inspection Scope: Static lexical URL analysis only. Live WHOIS/RDAP domain age, registrar lookups, and TLS certificate handshakes are not queried.
              </div>
            </div>

            {/* Feedback Button */}
            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>Log prediction feedback for future dataset review:</span>
              {feedbackSent ? (
                <span style={{ fontSize: '0.8125rem', color: 'var(--safe-green)', fontWeight: 600 }}>Feedback Logged!</span>
              ) : (
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.25rem 0.625rem' }} onClick={() => submitFeedback("Confirmed Correct")}>
                    Confirm Correct
                  </button>
                  <button className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.25rem 0.625rem' }} onClick={() => submitFeedback("False Positive")}>
                    Report False Positive
                  </button>
                  <button className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.25rem 0.625rem' }} onClick={() => submitFeedback("False Negative")}>
                    Report False Negative
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Interactive What-If ML Simulator Card (backed by real /api/simulate endpoint) */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-title">
              <CpuIcon style={{ color: 'var(--accent-warm)' }} />
              Interactive "What-If" ML Ensemble Simulator
            </h3>
            <p className="card-desc">Toggle the 10 lexical features below to query the live Logistic Regression + Random Forest ensemble via /api/simulate</p>
          </div>
          <button className="btn-secondary" onClick={() => setShowSimulator(!showSimulator)}>
            {showSimulator ? 'Hide Simulator' : 'Launch Simulator'}
          </button>
        </div>

        {showSimulator && (
          <div style={{ marginTop: '1rem', background: '#f8f4ed', border: '1px solid var(--border-color)', borderRadius: 10, padding: '1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.no_https === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, no_https: e.target.checked ? 1 : 0 })}
                />
                Lacks HTTPS Encryption
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.has_suspicious_keyword === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, has_suspicious_keyword: e.target.checked ? 1 : 0 })}
                />
                Has Action Keyword (login/verify)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.has_prefix_suffix === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, has_prefix_suffix: e.target.checked ? 1 : 0 })}
                />
                Domain Contains Hyphen (-)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.tld_risk === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, tld_risk: e.target.checked ? 1 : 0 })}
                />
                High Risk TLD (.xyz / .tk)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.has_at_symbol === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, has_at_symbol: e.target.checked ? 1 : 0 })}
                />
                Contains '@' Symbol
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.has_ip_address === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, has_ip_address: e.target.checked ? 1 : 0 })}
                />
                Uses Raw IP Address Host
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.url_length_flag === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, url_length_flag: e.target.checked ? 1 : 0 })}
                />
                Long URL (&gt;= 54 chars)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.depth_flag === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, depth_flag: e.target.checked ? 1 : 0 })}
                />
                Deep Path (&gt;= 4 segments)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={simFeatures.has_double_slash === 1}
                  onChange={(e) => setSimFeatures({ ...simFeatures, has_double_slash: e.target.checked ? 1 : 0 })}
                />
                Double Slash Redirect (//)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                <span>Subdomain Count:</span>
                <select
                  className="input-field"
                  style={{ width: '80px', padding: '0.25rem 0.5rem' }}
                  value={simFeatures.num_subdomains}
                  onChange={(e) => setSimFeatures({ ...simFeatures, num_subdomains: Number(e.target.value) })}
                >
                  <option value={0}>0</option>
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                </select>
              </label>
            </div>

            {/* Live ML Backend Simulated Result Output */}
            <div style={{ background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: 8, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              {simError ? (
                <div style={{ fontSize: '0.875rem', color: 'var(--threat-red)' }}>{simError}</div>
              ) : simResult ? (
                <>
                  <div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      Live ML Ensemble Output {simLoading ? '(updating...)' : ''}:
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: simResult.is_phishing ? 'var(--threat-red)' : 'var(--safe-green)' }}>
                      {simResult.status} ({simResult.confidence_score}% Class Probability)
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      LR: {(simResult.lr_probability * 100).toFixed(1)}% · RF: {(simResult.rf_probability * 100).toFixed(1)}% · P(Phishing): {(simResult.phishing_probability * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 700, color: simResult.is_phishing ? 'var(--threat-red)' : 'var(--safe-green)' }}>
                      {simResult.risk_level} Severity
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Threshold &gt;= {(simResult.threshold * 100).toFixed(0)}%
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Querying trained ML ensemble...</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
