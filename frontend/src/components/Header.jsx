import React from 'react';
import { ShieldCheckIcon, ActivityIcon, SearchIcon, DatabaseIcon, CpuIcon } from './SvgIcons';

export default function Header({ activeTab, setActiveTab }) {
  return (
    <header className="header">
      <div className="brand">
        <ShieldCheckIcon className="brand-icon" />
        <div>
          <div className="brand-title">WebShield AI</div>
          <div className="brand-subtitle">Intelligent ML-Based Phishing Website Detection System</div>
        </div>
      </div>

      <nav className="nav-tabs">
        <button 
          className={`nav-btn ${activeTab === 'scanner' ? 'active' : ''}`}
          onClick={() => setActiveTab('scanner')}
        >
          <SearchIcon style={{ width: 16, height: 16 }} /> Real-time Scanner
        </button>
        <button 
          className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <ActivityIcon style={{ width: 16, height: 16 }} /> Dashboard
        </button>
        <button 
          className={`nav-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <DatabaseIcon style={{ width: 16, height: 16 }} /> Scan Logs
        </button>
        <button 
          className={`nav-btn ${activeTab === 'metrics' ? 'active' : ''}`}
          onClick={() => setActiveTab('metrics')}
        >
          <CpuIcon style={{ width: 16, height: 16 }} /> Model Intelligence
        </button>
      </nav>

      <div className="header-status">
        <span className="status-dot"></span>
        <span>ML Engine Active | v2.0.0</span>
      </div>
    </header>
  );
}
