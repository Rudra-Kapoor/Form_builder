import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import FormBuilder from './components/FormBuilder';
import Dashboard from './components/Dashboard';
import Analytics from './components/Analytics';
import FormPreview from './components/FormPreview';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Toaster position="top-right" />
        <header className="header">
          <h1>🤖 AI Form Builder</h1>
          <p>Create smart forms with AI suggestions</p>
        </header>
        
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/builder" element={<FormBuilder />} />
            <Route path="/builder/:formId" element={<FormBuilder />} />
            <Route path="/analytics/:formId" element={<Analytics />} />
            <Route path="/form/:formId" element={<FormPreview />} />
            <Route path="/form/link/:linkId" element={<FormPreview />} />
          </Routes>
        </main>
        
        <footer className="footer">
          <p>AI Form Builder  :  Rudra Kapoor</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;