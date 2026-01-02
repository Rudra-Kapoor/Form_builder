import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FiPlus, 
  FiEye, 
  FiBarChart2, 
  FiLink, 
  FiTrash2, 
  FiEdit2, 
  FiUsers, 
  FiFileText,
  FiDownload,
  FiShare2,
  FiCopy,
  FiCalendar,
  FiCheck,
  FiX,
  FiChevronRight,
  FiFilter
} from 'react-icons/fi';
import { HiOutlineQrcode } from 'react-icons/hi';
import { MdOutlineAnalytics } from 'react-icons/md';
import QRCode from 'qrcode.react';
import './Dashboard.css';

const API_URL = window.location.origin.includes('localhost') 
  ? 'http://localhost:5000/api' 
  : '/api'; // Use relative path when deployed

// Add logging to debug:
console.log('Frontend API URL:', API_URL);
console.log('Window location:', window.location.origin); 

const Dashboard = () => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [responsesModal, setResponsesModal] = useState(null);
  const [shareModal, setShareModal] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchForms();
  }, []);

  const fetchForms = async () => {
    try {
      const response = await axios.get(`${API_URL}/forms`);
      setForms(response.data);
    } catch (error) {
      toast.error('Failed to load forms');
    } finally {
      setLoading(false);
    }
  };

  const createNewForm = () => {
    navigate('/builder/new');
  };

  const editForm = (formId) => {
    navigate(`/builder/${formId}`);
  };

  const viewAnalytics = (formId) => {
    navigate(`/analytics/${formId}`);
  };

  const viewResponses = async (form) => {
    try {
      const response = await axios.get(`${API_URL}/forms/${form._id}/responses`);
      setResponsesModal({
        form,
        responses: response.data
      });
    } catch (error) {
      toast.error('Failed to load responses');
    }
  };

  const openShareModal = (form) => {
    const url = form.shareableLink 
      ? `${window.location.origin}/form/link/${form.shareableLink}`
      : `${window.location.origin}/form/${form._id}`;
    
    setShareModal({
      form,
      url
    });
  };

  const copyToClipboard = (text, message = 'Link copied to clipboard!') => {
    navigator.clipboard.writeText(text)
      .then(() => toast.success(message))
      .catch(() => toast.error('Failed to copy'));
  };

  const deleteForm = async (formId) => {
    if (!window.confirm('Are you sure you want to delete this form? This action cannot be undone.')) return;

    try {
      await axios.delete(`${API_URL}/forms/${formId}`);
      toast.success('Form deleted successfully');
      fetchForms();
    } catch (error) {
      toast.error('Failed to delete form');
    }
  };

  const closeModal = () => {
    setResponsesModal(null);
    setShareModal(null);
  };

  const getFilteredForms = () => {
    let filtered = [...forms];
    
    if (activeFilter === 'recent') {
      filtered = filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    } else if (activeFilter === 'popular') {
      filtered = filtered.sort((a, b) => (b.responseCount || 0) - (a.responseCount || 0));
    }
    
    if (searchQuery) {
      filtered = filtered.filter(form => 
        form.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        form.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    return filtered;
  };

  const getFormStats = (form) => {
    const responseCount = form.responseCount || 0;
    const daysSinceCreation = Math.floor((new Date() - new Date(form.createdAt)) / (1000 * 60 * 60 * 24));
    
    let status = 'draft';
    if (responseCount > 0) status = 'active';
    if (daysSinceCreation > 30 && responseCount === 0) status = 'inactive';
    
    return {
      responseCount,
      daysSinceCreation,
      status
    };
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner large"></div>
        <p>Loading your forms...</p>
      </div>
    );
  }

  const filteredForms = getFilteredForms();

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <div>
            <h1>Form Dashboard</h1>
            <p className="subtitle">Manage all your forms and responses in one place</p>
          </div>
          <button className="btn-primary" onClick={createNewForm}>
            <FiPlus /> Create New Form
          </button>
        </div>

        {/* Stats */}
        <div className="dashboard-stats">
          <div className="stat-card">
            <div className="stat-icon total">
              <FiFileText />
            </div>
            <div className="stat-content">
              <h3>{forms.length}</h3>
              <p>Total Forms</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon responses">
              <FiUsers />
            </div>
            <div className="stat-content">
              <h3>{forms.reduce((acc, form) => acc + (form.responseCount || 0), 0)}</h3>
              <p>Total Responses</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon active">
              <FiBarChart2 />
            </div>
            <div className="stat-content">
              <h3>{forms.filter(f => (f.responseCount || 0) > 0).length}</h3>
              <p>Active Forms</p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="dashboard-controls">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search forms..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <FiFilter />
          </div>
          
          <div className="filter-tabs">
            <button 
              className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFilter('all')}
            >
              All Forms
            </button>
            <button 
              className={`filter-btn ${activeFilter === 'recent' ? 'active' : ''}`}
              onClick={() => setActiveFilter('recent')}
            >
              Recently Updated
            </button>
            <button 
              className={`filter-btn ${activeFilter === 'popular' ? 'active' : ''}`}
              onClick={() => setActiveFilter('popular')}
            >
              Most Responses
            </button>
          </div>
        </div>
      </div>

      {/* Forms Grid */}
      {filteredForms.length === 0 ? (
        <div className="empty-state">
          <div className="empty-illustration">
            <FiFileText />
          </div>
          <h2>No Forms Found</h2>
          <p>{searchQuery ? 'Try a different search term' : 'Create your first form to get started'}</p>
          {!searchQuery && (
            <button className="btn-primary" onClick={createNewForm}>
              <FiPlus /> Create Your First Form
            </button>
          )}
        </div>
      ) : (
        <div className="forms-grid">
          {filteredForms.map((form) => {
            const stats = getFormStats(form);
            
            return (
              <div key={form._id} className="form-card">
                <div className="card-header">
                  <div className="form-status">
                    <span className={`status-badge ${stats.status}`}>
                      {stats.status.charAt(0).toUpperCase() + stats.status.slice(1)}
                    </span>
                    <span className="form-date">
                      <FiCalendar /> {new Date(form.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <button 
                    className="menu-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      // Add dropdown menu here
                    }}
                  >
                    ⋮
                  </button>
                </div>

                <div className="card-body">
                  <h3 className="form-title">{form.title}</h3>
                  <p className="form-description">{form.description || 'No description provided'}</p>
                  
                  <div className="form-meta">
                    <span className="meta-item">
                      <FiFileText /> {form.fields.length} fields
                    </span>
                    <span className="meta-item">
                      <FiUsers /> {stats.responseCount} responses
                    </span>
                  </div>
                </div>

                <div className="card-footer">
                  <div className="form-stats">
                    <div className="stat-item">
                      <span className="stat-label">Completion</span>
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${Math.min((stats.responseCount / 50) * 100, 100)}%` }}
                        ></div>
                      </div>
                      <span className="stat-value">{stats.responseCount}/50</span>
                    </div>
                  </div>

                  <div className="action-buttons">
                    <button 
                      className="icon-btn edit"
                      onClick={() => editForm(form._id)}
                      title="Edit Form"
                    >
                      <FiEdit2 />
                    </button>
                    <button 
                      className="icon-btn share"
                      onClick={() => openShareModal(form)}
                      title="Share Form"
                    >
                      <FiShare2 />
                    </button>
                    <button 
                      className="icon-btn analytics"
                      onClick={() => viewAnalytics(form._id)}
                      title="View Analytics"
                    >
                      <MdOutlineAnalytics />
                    </button>
                    <button 
                      className="icon-btn responses"
                      onClick={() => viewResponses(form)}
                      title="View Responses"
                    >
                      <FiUsers />
                    </button>
                    <button 
                      className="icon-btn delete"
                      onClick={() => deleteForm(form._id)}
                      title="Delete Form"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Share Modal */}
      {shareModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content share-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Share Form</h2>
              <button className="close-btn" onClick={closeModal}>
                <FiX />
              </button>
            </div>
            
            <div className="modal-body">
              <h3 className="modal-title">{shareModal.form.title}</h3>
              
              <div className="share-url">
                <input 
                  type="text" 
                  value={shareModal.url} 
                  readOnly 
                  className="url-input"
                />
                <button 
                  className="copy-btn"
                  onClick={() => copyToClipboard(shareModal.url)}
                >
                  <FiCopy /> Copy
                </button>
              </div>

              <div className="qr-section">
                <div className="qr-container">
                  <QRCode 
                    value={shareModal.url}
                    size={160}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <div className="qr-info">
                  <HiOutlineQrcode size={24} />
                  <h4>Mobile Access</h4>
                  <p>Scan this QR code to open the form on mobile devices</p>
                  <button 
                    className="btn-secondary"
                    onClick={() => copyToClipboard(shareModal.url, 'QR code URL copied!')}
                  >
                    <FiCopy /> Copy URL
                  </button>
                </div>
              </div>

              <div className="share-options">
                <h4>Quick Share</h4>
                <div className="share-buttons">
                  <button className="social-btn whatsapp">
                    WhatsApp
                  </button>
                  <button className="social-btn email">
                    Email
                  </button>
                  <button className="social-btn link">
                    Copy Link
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Responses Modal */}
      {responsesModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content responses-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{responsesModal.form.title} - Responses</h2>
              <button className="close-btn" onClick={closeModal}>
                <FiX />
              </button>
            </div>

            {responsesModal.responses.length === 0 ? (
              <div className="empty-responses">
                <div className="empty-icon">
                  <FiUsers />
                </div>
                <h3>No Responses Yet</h3>
                <p>Share your form to start collecting responses</p>
                <div className="empty-actions">
                  <button 
                    className="btn-primary"
                    onClick={() => {
                      openShareModal(responsesModal.form);
                      closeModal();
                    }}
                  >
                    <FiShare2 /> Share Form
                  </button>
                  <button 
                    className="btn-secondary"
                    onClick={() => copyToClipboard(
                      responsesModal.form.shareableLink 
                        ? `${window.location.origin}/form/link/${responsesModal.form.shareableLink}`
                        : `${window.location.origin}/form/${responsesModal.form._id}`,
                      'Form link copied!'
                    )}
                  >
                    <FiLink /> Copy Link
                  </button>
                </div>
              </div>
            ) : (
              <div className="responses-content">
                <div className="responses-header">
                  <div className="responses-stats">
                    <div className="stat-badge">
                      <FiUsers />
                      <span>{responsesModal.responses.length} Total Responses</span>
                    </div>
                    <div className="stat-badge">
                      <FiCalendar />
                      <span>Last: {new Date(responsesModal.responses[responsesModal.responses.length - 1].submittedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="header-actions">
                    <button 
                      className="btn-secondary"
                      onClick={() => viewAnalytics(responsesModal.form._id)}
                    >
                      <MdOutlineAnalytics /> View Analytics
                    </button>
                    <button className="btn-secondary">
                      <FiDownload /> Export CSV
                    </button>
                  </div>
                </div>

                <div className="responses-list">
                  {responsesModal.responses.map((response, index) => (
                    <div key={response._id} className="response-card">
                      <div className="response-header">
                        <div className="response-title">
                          <span className="response-number">Response #{index + 1}</span>
                          <span className="response-time">
                            {new Date(response.submittedAt).toLocaleString()}
                          </span>
                        </div>
                        <button className="expand-btn">
                          <FiChevronRight />
                        </button>
                      </div>
                      
                      <div className="response-answers">
                        {response.answers.slice(0, 3).map((answer, ansIndex) => (
                          <div key={ansIndex} className="answer-item">
                            <div className="answer-label">{answer.label}</div>
                            <div className="answer-value">
                              {Array.isArray(answer.value) ? (
                                <div className="multi-value">
                                  {answer.value.map((item, idx) => (
                                    <span key={idx} className="value-chip">
                                      {item}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span>{answer.value || <em>No response</em>}</span>
                              )}
                            </div>
                          </div>
                        ))}
                        
                        {response.answers.length > 3 && (
                          <div className="more-answers">
                            +{response.answers.length - 3} more fields
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;