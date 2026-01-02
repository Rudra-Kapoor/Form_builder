import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  PieChart, Pie, Cell, LineChart, Line, ResponsiveContainer 
} from 'recharts';
import { 
  FiUsers, 
  FiClock, 
  FiTrendingUp, 
  FiBarChart, 
  FiArrowLeft,
  FiExternalLink,
  FiPieChart,
  FiMessageSquare,
  FiHash
} from 'react-icons/fi';
import { HiOutlineCursorClick } from 'react-icons/hi';
import './Analytics.css';

const API_URL = window.location.origin.includes('localhost') 
  ? 'http://localhost:5000/api' 
  : '/api'; // Use relative path when deployed

// Add logging to debug:
console.log('Frontend API URL:', API_URL);
console.log('Window location:', window.location.origin); 

const COLORS = [
  '#6366F1', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B',
  '#3B82F6', '#EF4444', '#06B6D4', '#84CC16', '#F97316'
];

const Analytics = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  
  const [analytics, setAnalytics] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchAnalytics();
    fetchForm();
  }, [formId]);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API_URL}/responses/analytics/${formId}`);
      setAnalytics(response.data);
    } catch (error) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const fetchForm = async () => {
    try {
      const response = await axios.get(`${API_URL}/forms/${formId}`);
      setForm(response.data);
    } catch (error) {
      toast.error('Failed to load form details');
    }
  };

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="loading-spinner"></div>
        <p>Loading analytics...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="analytics-empty">
        <div className="empty-state">
          <FiBarChart size={64} />
          <h2>No Analytics Data</h2>
          <p>Start collecting responses to see analytics here</p>
          <button 
            className="btn-primary"
            onClick={() => navigate(`/form/${formId}`)}
          >
            View Form
          </button>
        </div>
      </div>
    );
  }

  const dailyData = Object.entries(analytics.dailySubmissions || {}).map(([date, count]) => ({
    date,
    responses: count
  }));

  const getFieldTypeIcon = (type) => {
    switch(type) {
      case 'select':
      case 'radio':
      case 'checkbox':
        return <FiPieChart />;
      case 'number':
      case 'rating':
      case 'scale':
        return <FiHash />;
      case 'text':
      case 'textarea':
      case 'email':
        return <FiMessageSquare />;
      default:
        return <HiOutlineCursorClick />;
    }
  };

  return (
    <div className="analytics-container">
      {/* Header */}
      <div className="analytics-header">
        <div className="header-content">
          <div className="header-left">
            <button 
              className="btn-back"
              onClick={() => navigate('/dashboard')}
            >
              <FiArrowLeft /> Back to Dashboard
            </button>
            <div className="header-title">
              <h1>{form?.title}</h1>
              <p className="form-description">{form?.description}</p>
            </div>
          </div>
          <div className="header-actions">
            <button 
              className="btn-secondary"
              onClick={() => window.open(`/form/${formId}`, '_blank')}
            >
              <FiExternalLink /> View Live Form
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="analytics-tabs">
          <button 
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button 
            className={`tab-btn ${activeTab === 'responses' ? 'active' : ''}`}
            onClick={() => setActiveTab('responses')}
          >
            Responses
          </button>
          <button 
            className={`tab-btn ${activeTab === 'fields' ? 'active' : ''}`}
            onClick={() => setActiveTab('fields')}
          >
            Field Analysis
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <FiUsers />
          </div>
          <div className="stat-content">
            <h3>{analytics.totalResponses}</h3>
            <p>Total Responses</p>
            <span className="stat-trend">
              <FiTrendingUp /> +12% from last week
            </span>
          </div>
        </div>
        
        <div className="stat-card success">
          <div className="stat-icon">
            <FiClock />
          </div>
          <div className="stat-content">
            <h3>{analytics.averageCompletionTime ? analytics.averageCompletionTime.toFixed(1) : '0'}<span>s</span></h3>
            <p>Avg. Completion Time</p>
          </div>
        </div>
        
        <div className="stat-card warning">
          <div className="stat-icon">
            <FiTrendingUp />
          </div>
          <div className="stat-content">
            <h3>{dailyData.length}</h3>
            <p>Days Active</p>
          </div>
        </div>
        
        <div className="stat-card info">
          <div className="stat-icon">
            <FiBarChart />
          </div>
          <div className="stat-content">
            <h3>{form?.fields?.length || 0}</h3>
            <p>Total Fields</p>
          </div>
        </div>
      </div>

      {/* Response Trend Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <h3>Response Trend</h3>
          <div className="chart-legend">
            <div className="legend-item">
              <div className="legend-color" style={{ backgroundColor: '#6366F1' }}></div>
              <span>Daily Responses</span>
            </div>
          </div>
        </div>
        <div className="chart-content">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis 
                dataKey="date" 
                stroke="#6B7280"
                tick={{ fill: '#6B7280' }}
              />
              <YAxis 
                stroke="#6B7280"
                tick={{ fill: '#6B7280' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="responses" 
                stroke="#6366F1" 
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 6, stroke: '#6366F1', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Field-wise Analytics */}
      {Object.entries(analytics.fieldAnalytics || {}).map(([fieldId, fieldData]) => (
        <div key={fieldId} className="chart-card field-analysis">
          <div className="field-header">
            <div className="field-icon">
              {getFieldTypeIcon(fieldData.type)}
            </div>
            <div className="field-info">
              <h3>{fieldData.label}</h3>
              <div className="field-meta">
                <span className="field-type">{fieldData.type}</span>
                <span className="field-answers">• {fieldData.totalAnswers} answers</span>
              </div>
            </div>
          </div>
          
          {fieldData.type === 'select' || fieldData.type === 'radio' || fieldData.type === 'checkbox' ? (
            <div className="chart-content">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={fieldData.options}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ option, percentage }) => `${option}: ${percentage}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {fieldData.options.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]}
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [`${value} responses`, 'Count']}
                    contentStyle={{ 
                      backgroundColor: 'white',
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : fieldData.type === 'number' || fieldData.type === 'rating' || fieldData.type === 'scale' ? (
            <div className="numeric-analysis">
              <div className="stats-overview">
                <div className="stat-box">
                  <h4>Average</h4>
                  <p className="stat-value">{fieldData.average?.toFixed(2) || 'N/A'}</p>
                </div>
                <div className="stat-box">
                  <h4>Minimum</h4>
                  <p className="stat-value">{fieldData.min || 'N/A'}</p>
                </div>
                <div className="stat-box">
                  <h4>Maximum</h4>
                  <p className="stat-value">{fieldData.max || 'N/A'}</p>
                </div>
                <div className="stat-box">
                  <h4>Range</h4>
                  <p className="stat-value">
                    {fieldData.min && fieldData.max ? (fieldData.max - fieldData.min).toFixed(2) : 'N/A'}
                  </p>
                </div>
              </div>
              {fieldData.distribution && (
                <div className="distribution-chart">
                  <h4>Distribution</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={fieldData.distribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis 
                        dataKey="value" 
                        stroke="#6B7280"
                        tick={{ fill: '#6B7280' }}
                      />
                      <YAxis 
                        stroke="#6B7280"
                        tick={{ fill: '#6B7280' }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'white',
                          border: '1px solid #E5E7EB',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar 
                        dataKey="count" 
                        fill="#8B5CF6" 
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          ) : fieldData.type === 'text' || fieldData.type === 'textarea' || fieldData.type === 'email' ? (
            <div className="text-analysis">
              <h4>Sample Responses</h4>
              <div className="response-samples">
                {fieldData.sampleAnswers?.map((answer, idx) => (
                  <div 
                    key={idx} 
                    className="sample-card"
                  >
                    <div className="sample-content">
                      {answer}
                    </div>
                    <div className="sample-meta">
                      Response #{idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
};

export default Analytics;