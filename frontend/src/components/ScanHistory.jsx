import React, { useState, useEffect } from 'react';
import { DatabaseIcon, SearchIcon, RefreshIcon, TrashIcon } from './SvgIcons';

export default function ScanHistory() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      let url = `/api/scans?limit=100`;
      if (query) url += `&query=${encodeURIComponent(query)}`;
      if (filterStatus !== 'all') url += `&status=${filterStatus}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
      }
    } catch (err) {
      console.error('Error fetching scan history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [filterStatus]);

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/scans/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setScans(scans.filter(s => s.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchHistory();
  };

  const exportToCSV = () => {
    if (!scans.length) return;
    const headers = ["ID", "URL", "Status", "Confidence (%)", "Risk Level", "Timestamp"];
    const rows = scans.map(s => [
      s.id,
      `"${s.url.replace(/"/g, '""')}"`,
      s.status,
      s.confidence_score,
      s.risk_level,
      `"${s.scanned_at}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `WebShield_AI_Audit_Log_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="history-container">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 className="card-title">
              <DatabaseIcon style={{ color: 'var(--accent-primary)' }} />
              Historical Detection Audit Log
            </h2>
            <p className="card-desc">Comprehensive database persistence records of all scanned URLs</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn-secondary" onClick={exportToCSV} disabled={!scans.length}>
              Export to CSV
            </button>
            <button className="btn-secondary" onClick={fetchHistory} disabled={loading}>
              <RefreshIcon style={{ width: 16, height: 16 }} /> Refresh Audit Logs
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Search by URL string..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <select
            className="input-field"
            style={{ width: '160px' }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Classifications</option>
            <option value="Phishing">Phishing Only</option>
            <option value="Legitimate">Legitimate Only</option>
          </select>
          <button type="submit" className="btn-primary">
            <SearchIcon style={{ width: 16, height: 16 }} /> Search
          </button>
        </form>

        {/* History Table */}
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Scanned Target URL</th>
                <th>Classification</th>
                <th>Confidence</th>
                <th>Risk Level</th>
                <th>Timestamp</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading persistent database records...
                  </td>
                </tr>
              ) : scans.length > 0 ? (
                scans.map((scan) => (
                  <tr key={scan.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>#{scan.id}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem', maxWidth: '380px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {scan.url}
                    </td>
                    <td>
                      <span className={`status-badge ${scan.status === 'Phishing' ? 'phishing' : 'legitimate'}`} style={{ fontSize: '0.6875rem', padding: '0.2rem 0.5rem' }}>
                        {scan.status}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{scan.confidence_score}%</td>
                    <td style={{ color: scan.status === 'Phishing' ? 'var(--threat-red)' : 'var(--safe-green)', fontWeight: 600 }}>
                      {scan.risk_level}
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {scan.scanned_at ? new Date(scan.scanned_at).toLocaleString() : '--'}
                    </td>
                    <td>
                      <button
                        className="btn-secondary"
                        style={{ padding: '0.25rem 0.5rem', color: 'var(--threat-red)' }}
                        title="Delete record"
                        onClick={() => handleDelete(scan.id)}
                      >
                        <TrashIcon style={{ width: 14, height: 14 }} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No matching scan records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
