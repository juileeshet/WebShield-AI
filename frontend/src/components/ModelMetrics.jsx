import React, { useState, useEffect } from 'react';
import { CpuIcon, BarChartIcon, RefreshIcon } from './SvgIcons';

export default function ModelMetrics() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/model/metrics');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <div className="metrics-container">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h2 className="card-title">
              <CpuIcon style={{ color: 'var(--accent-primary)' }} />
              Machine Learning Model Intelligence & Diagnostics
            </h2>
            <p className="card-desc">Evaluations, feature coefficient weights, and confusion matrix analytics</p>
          </div>
          <button className="btn-secondary" onClick={fetchMetrics} disabled={loading}>
            <RefreshIcon style={{ width: 16, height: 16 }} /> Refresh Metrics
          </button>
        </div>

        {metrics ? (
          <>
            {/* Metric Score Cards */}
            <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
              <div className="stat-card">
                <div className="stat-info">
                  <span className="stat-label">Model Accuracy</span>
                  <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>{metrics.accuracy}%</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-info">
                  <span className="stat-label">Precision Score</span>
                  <span className="stat-value" style={{ color: 'var(--safe-green)' }}>{metrics.precision}%</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-info">
                  <span className="stat-label">Recall Rate</span>
                  <span className="stat-value" style={{ color: 'var(--safe-green)' }}>{metrics.recall}%</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-info">
                  <span className="stat-label">F1-Score</span>
                  <span className="stat-value" style={{ color: 'var(--accent-warm)' }}>{metrics.f1_score}%</span>
                </div>
              </div>
            </div>

            {/* Feature Importance & Confusion Matrix */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
              {/* Feature Importance Table */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                  <BarChartIcon style={{ color: 'var(--accent-primary)' }} /> Feature Weighting Coefficients
                </h3>
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Feature Indicator</th>
                        <th>LR Coefficient Weight</th>
                        <th>RF Importance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.feature_weights && metrics.feature_weights.map((fw, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 500 }}>{fw.feature}</td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: fw.weight > 0 ? 'var(--threat-red)' : 'var(--safe-green)' }}>
                            {fw.weight > 0 ? `+${fw.weight}` : fw.weight}
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                            {(fw.importance * 100).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Confusion Matrix & Details */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
                  Confusion Matrix & Model Architecture
                </h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                  Evaluated on a 20% held-out test split ({metrics.test_samples ?? 2000} URLs) from {metrics.total_samples?.toLocaleString()} real URLs in {metrics.dataset_name || 'PhiUSIIL Phishing URL Dataset'}.
                </p>

                {metrics.confusion_matrix && (
                  <div style={{ background: '#f8f4ed', border: '1px solid var(--border-color)', borderRadius: 10, padding: '1.25rem', marginBottom: '1.25rem' }}>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.75rem' }}>Confusion Matrix Grid (2x2):</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '1rem', borderRadius: 8, textAlign: 'center' }}>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#047857' }}>
                          {metrics.confusion_matrix[0][0]}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 600 }}>True Negatives (Legitimate)</div>
                      </div>
                      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '1rem', borderRadius: 8, textAlign: 'center' }}>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#b45309' }}>
                          {metrics.confusion_matrix[0][1]}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 600 }}>False Positives</div>
                      </div>
                      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '1rem', borderRadius: 8, textAlign: 'center' }}>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#b45309' }}>
                          {metrics.confusion_matrix[1][0]}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 600 }}>False Negatives</div>
                      </div>
                      <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '1rem', borderRadius: 8, textAlign: 'center' }}>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#b91c1c' }}>
                          {metrics.confusion_matrix[1][1]}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 600 }}>True Positives (Phishing)</div>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ background: '#f8f4ed', border: '1px solid var(--border-color)', borderRadius: 10, padding: '1rem', fontSize: '0.8125rem' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Algorithm Technical Specifications:</div>
                  <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    <li>Primary Model: Scikit-Learn LogisticRegression(solver='liblinear')</li>
                    <li>Ensemble Model: RandomForestClassifier(n_estimators=50)</li>
                    <li>Feature Pipeline: 10 Lexical & Structural URL Indicators</li>
                    <li>Dataset Source: {metrics.dataset_name || 'PhiUSIIL Phishing URL Dataset (UCI ML Repository)'}</li>
                    <li>Train / Test Split: {metrics.train_samples?.toLocaleString() ?? '8,000'} Train / {metrics.test_samples?.toLocaleString() ?? '2,000'} Test ({metrics.total_samples?.toLocaleString()} Total URLs)</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading machine learning diagnostics...
          </div>
        )}
      </div>
    </div>
  );
}
