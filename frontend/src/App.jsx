import React, { useState } from 'react';
import Header from './components/Header';
import Scanner from './components/Scanner';
import Dashboard from './components/Dashboard';
import ScanHistory from './components/ScanHistory';
import ModelMetrics from './components/ModelMetrics';

export default function App() {
  const [activeTab, setActiveTab] = useState('scanner');

  return (
    <div className="app-container">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="main-content">
        {activeTab === 'scanner' && <Scanner />}
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'history' && <ScanHistory />}
        {activeTab === 'metrics' && <ModelMetrics />}
      </main>

      <footer className="footer">
        <div>WebShield AI | Intelligent ML-Based Phishing Website Detection System</div>
      </footer>
    </div>
  );
}
