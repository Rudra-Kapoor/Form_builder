import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FiCheckCircle, 
  FiArrowLeft, 
  FiClock,
  FiUser,
  FiRefreshCw,
  FiSend,
  FiAlertCircle,
  FiBarChart,
  FiLock,
  FiHeart,
  FiShare2,
  FiChevronRight,
  FiChevronLeft,
  FiCheck,
  FiX,
  FiDownload,
  FiEye
} from 'react-icons/fi';
import { IoMdTime, IoMdRocket } from 'react-icons/io';
import { MdOutlineEmojiObjects, MdOutlineSecurity, MdOutlineVerified } from 'react-icons/md';
import { HiOutlineSparkles, HiOutlineLightningBolt } from 'react-icons/hi';
import './FormPreview.css';

const API_URL = window.location.origin.includes('localhost') 
  ? 'http://localhost:5000/api' 
  : '/api'; // Use relative path when deployed

// Add logging to debug:
console.log('Frontend API URL:', API_URL);
console.log('Window location:', window.location.origin); 

const FormPreview = () => {
  const { formId, linkId } = useParams();
  const navigate = useNavigate();
  
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const [currentField, setCurrentField] = useState(0);
  const [formProgress, setFormProgress] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);

  useEffect(() => {
    fetchForm();
    setStartTime(Date.now());
  }, [formId, linkId]);

  useEffect(() => {
    const answeredCount = Object.values(responses).filter(v => 
      v && (Array.isArray(v) ? v.length > 0 : v.toString().trim() !== '')
    ).length;
    const progress = form ? (answeredCount / form.fields.length) * 100 : 0;
    setFormProgress(progress);
  }, [responses, form]);

  const fetchForm = async () => {
    try {
      const identifier = linkId || formId;
      const response = await axios.get(`${API_URL}/forms/${identifier}`);
      setForm(response.data);
      
      // Initialize responses
      const initialResponses = {};
      response.data.fields.forEach(field => {
        if (field.type === 'checkbox') {
          initialResponses[field.id] = [];
        } else {
          initialResponses[field.id] = '';
        }
      });
      setResponses(initialResponses);
    } catch (error) {
      toast.error('Form not found');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleResponseChange = (fieldId, value, fieldType) => {
    setIsTyping(true);
    
    if (fieldType === 'checkbox') {
      setResponses(prev => {
        const currentValues = prev[fieldId] || [];
        if (currentValues.includes(value)) {
          return {
            ...prev,
            [fieldId]: currentValues.filter(v => v !== value)
          };
        } else {
          return {
            ...prev,
            [fieldId]: [...currentValues, value]
          };
        }
      });
    } else {
      setResponses(prev => ({
        ...prev,
        [fieldId]: value
      }));
    }

    // Auto-advance for certain field types
    if (fieldType === 'radio' || fieldType === 'select') {
      setTimeout(() => {
        goToNextField();
      }, 300);
    }

    setTimeout(() => setIsTyping(false), 500);
  };

  const validateForm = () => {
    if (!form) return false;

    for (const field of form.fields) {
      if (field.required) {
        const response = responses[field.id];
        if (!response || (Array.isArray(response) && response.length === 0) || response.toString().trim() === '') {
          toast.error(`"${field.label}" is required`);
          scrollToField(field.id);
          return false;
        }
      }
    }
    return true;
  };

  const scrollToField = (fieldId) => {
    const element = document.getElementById(`field-${fieldId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setSubmitting(true);
    const endTime = Date.now();
    const duration = Math.round((endTime - startTime) / 1000);

    try {
      const answers = form.fields.map(field => ({
        fieldId: field.id,
        fieldType: field.type,
        label: field.label,
        value: responses[field.id]
      }));

      await axios.post(`${API_URL}/responses`, {
        formId: form._id,
        answers,
        metadata: {
          userAgent: navigator.userAgent,
          duration,
          screenWidth: window.screen.width,
          submittedAt: new Date().toISOString()
        }
      });

      setSubmitted(true);
      toast.success('🎉 Form submitted successfully!');
    } catch (error) {
      toast.error('Failed to submit form');
    } finally {
      setSubmitting(false);
    }
  };

  const goToNextField = () => {
    if (currentField < (form?.fields.length - 1)) {
      setCurrentField(currentField + 1);
      const nextFieldId = form.fields[currentField + 1].id;
      setTimeout(() => scrollToField(nextFieldId), 100);
    }
  };

  const goToPrevField = () => {
    if (currentField > 0) {
      setCurrentField(currentField - 1);
      const prevFieldId = form.fields[currentField - 1].id;
      setTimeout(() => scrollToField(prevFieldId), 100);
    }
  };

  const renderField = (field) => {
    const fieldId = `field-${field.id}`;
    const value = responses[field.id] || '';
    const themeColor = form?.settings?.themeColor || '#6366F1';

    switch (field.type) {
      case 'text':
      case 'email':
      case 'number':
        return (
          <div className="input-container">
            <input
              id={fieldId}
              type={field.type}
              value={value}
              onChange={(e) => handleResponseChange(field.id, e.target.value, field.type)}
              placeholder={field.placeholder || 'Type your answer here...'}
              className={`form-input ${field.required ? 'required' : ''}`}
              required={field.required}
              min={field.min}
              max={field.max}
            />
            {isTyping && field.id === form?.fields[currentField]?.id && (
              <div className="typing-indicator"></div>
            )}
          </div>
        );

      case 'textarea':
        return (
          <div className="textarea-container">
            <textarea
              id={fieldId}
              value={value}
              onChange={(e) => handleResponseChange(field.id, e.target.value, field.type)}
              placeholder={field.placeholder || 'Enter detailed response...'}
              className={`form-textarea ${field.required ? 'required' : ''}`}
              required={field.required}
              rows={field.rows || 4}
            />
            <div className="textarea-footer">
              <span className="char-count">{value.length} characters</span>
              {isTyping && <div className="typing-dots">● ● ●</div>}
            </div>
          </div>
        );

      case 'select':
        return (
          <div className="select-container">
            <select
              id={fieldId}
              value={value}
              onChange={(e) => handleResponseChange(field.id, e.target.value, field.type)}
              className={`form-select ${field.required ? 'required' : ''}`}
              required={field.required}
              style={{ '--theme-color': themeColor }}
            >
              <option value="">Select an option...</option>
              {field.options?.map((option, idx) => (
                <option key={idx} value={option}>{option}</option>
              ))}
            </select>
            <div className="select-arrow">▼</div>
          </div>
        );

      case 'radio':
        return (
          <div className="radio-group">
            {field.options?.map((option, idx) => (
              <label key={idx} className="radio-label">
                <div className="radio-container">
                  <input
                    type="radio"
                    name={field.id}
                    value={option}
                    checked={value === option}
                    onChange={(e) => handleResponseChange(field.id, e.target.value, field.type)}
                    required={field.required}
                  />
                  <span className="radio-checkmark" style={{ '--theme-color': themeColor }}>
                    {value === option && <FiCheck />}
                  </span>
                </div>
                <span className="radio-text">{option}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div className="checkbox-group">
            {field.options?.map((option, idx) => (
              <label key={idx} className="checkbox-label">
                <div className="checkbox-container">
                  <input
                    type="checkbox"
                    value={option}
                    checked={value.includes(option)}
                    onChange={(e) => handleResponseChange(field.id, option, field.type)}
                  />
                  <span className="checkbox-checkmark" style={{ '--theme-color': themeColor }}>
                    {value.includes(option) && <FiCheck />}
                  </span>
                </div>
                <span className="checkbox-text">{option}</span>
              </label>
            ))}
          </div>
        );

      case 'rating':
        return (
          <div className="rating-container">
            <div className="rating-stars">
              {Array.from({ length: field.max || 5 }, (_, i) => i + 1).map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleResponseChange(field.id, star, field.type)}
                  className={`rating-star ${star <= value ? 'active' : ''}`}
                  aria-label={`Rate ${star} stars`}
                >
                  ★
                </button>
              ))}
            </div>
            <div className="rating-labels">
              <span className="rating-min">{field.min || 1}</span>
              <span className="rating-value">{value || 0} / {field.max || 5}</span>
              <span className="rating-max">{field.max || 5}</span>
            </div>
          </div>
        );

      case 'scale':
        return (
          <div className="scale-container">
            <div className="scale-labels">
              <span className="scale-min">{field.min || 1}</span>
              <span className="scale-max">{field.max || 10}</span>
            </div>
            <div className="scale-slider">
              <input
                type="range"
                id={fieldId}
                min={field.min || 1}
                max={field.max || 10}
                step={field.step || 1}
                value={value || field.min || 1}
                onChange={(e) => handleResponseChange(field.id, parseInt(e.target.value), field.type)}
                className="scale-input"
                required={field.required}
                style={{ '--theme-color': themeColor }}
              />
              <div className="scale-ticks">
                {Array.from({ length: (field.max || 10) - (field.min || 1) + 1 }, (_, i) => (
                  <span key={i} className="scale-tick"></span>
                ))}
              </div>
            </div>
            <div className="scale-value-display">
              <span className="scale-current-value">{value || field.min || 1}</span>
            </div>
          </div>
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleResponseChange(field.id, e.target.value, field.type)}
            className="form-input"
            placeholder={field.placeholder || 'Enter your answer...'}
            required={field.required}
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="form-preview-loading">
        <div className="loading-animation">
          <div className="loading-spinner"></div>
          <div className="loading-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
        <p className="loading-text">Loading your form...</p>
      </div>
    );
  }

  if (submitted) {
    const submitTime = new Date();
    const formattedTime = submitTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const formattedDate = submitTime.toLocaleDateString();

    return (
      <div className="success-screen">
        <div className="success-content">
          <div className="success-icon">
            <FiCheckCircle />
            <div className="success-particles">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="particle" style={{ '--i': i }}></div>
              ))}
            </div>
          </div>
          
          <h1 className="success-title">Thank You! 🎉</h1>
          <p className="success-message">
            Your response has been recorded successfully.
          </p>
          
          <div className="success-details">
            <div className="detail-card">
              <FiClock />
              <div>
                <span className="detail-label">Submitted at</span>
                <span className="detail-value">{formattedTime} • {formattedDate}</span>
              </div>
            </div>
            {form?.settings?.enableAnalytics && (
              <div className="detail-card">
                <FiBarChart />
                <div>
                  <span className="detail-label">Response #</span>
                  <span className="detail-value">Coming soon</span>
                </div>
              </div>
            )}
            <div className="detail-card">
              <MdOutlineSecurity />
              <div>
                <span className="detail-label">Privacy</span>
                <span className="detail-value">Your data is secure</span>
              </div>
            </div>
          </div>

          <div className="success-actions">
            {form?.settings?.allowMultipleResponses ? (
              <>
                <button 
                  className="btn-primary"
                  onClick={() => {
                    setSubmitted(false);
                    setResponses({});
                    setStartTime(Date.now());
                    setCurrentField(0);
                  }}
                >
                  <FiRefreshCw /> Submit Another Response
                </button>
                <button 
                  className="btn-secondary"
                  onClick={() => navigate('/')}
                >
                  <FiArrowLeft /> Back to Home
                </button>
              </>
            ) : (
              <>
                <button 
                  className="btn-primary"
                  onClick={() => navigate('/')}
                >
                  <FiArrowLeft /> Back to Home
                </button>
                <button 
                  className="btn-secondary"
                  onClick={() => window.print()}
                >
                  <FiDownload /> Download Receipt
                </button>
              </>
            )}
          </div>

          <div className="success-footer">
            <MdOutlineVerified />
            <span>Form powered by FormFlow</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="form-preview-container">
      {/* Background Effects */}
      <div className="background-effects">
        <div className="floating-shape shape-1"></div>
        <div className="floating-shape shape-2"></div>
        <div className="floating-shape shape-3"></div>
      </div>

      {/* Form Header */}
      <div className="form-header">
        <div className="header-content">
          <div className="header-left">
            <button 
              className="back-btn"
              onClick={() => navigate('/dashboard')}
            >
              <FiArrowLeft /> Back
            </button>
            <div className="form-meta">
              <h1 className="form-title">{form?.title}</h1>
              {form?.description && (
                <p className="form-description">{form?.description}</p>
              )}
            </div>
          </div>
          <div className="header-right">
            <div className="form-stats">
              <div className="stat-item">
                <FiUser />
                <span>Response Preview</span>
              </div>
              <div className="stat-item">
                <FiClock />
                <span>{Math.round((Date.now() - startTime) / 1000)}s</span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        {form?.settings?.showProgressBar && (
          <div className="progress-container">
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ 
                  width: `${formProgress}%`,
                  background: form?.settings?.themeColor || '#6366F1'
                }}
              >
                <div className="progress-glow"></div>
              </div>
            </div>
            <div className="progress-info">
              <span className="progress-text">
                {Math.round(formProgress)}% Complete
              </span>
              <span className="progress-details">
                {Object.values(responses).filter(v => v && (Array.isArray(v) ? v.length > 0 : v.toString().trim() !== '')).length} of {form?.fields?.length} questions
              </span>
            </div>
          </div>
        )}

        {/* Mobile Navigation */}
        <div className="mobile-nav">
          <button 
            className="nav-btn prev"
            onClick={goToPrevField}
            disabled={currentField === 0}
          >
            <FiChevronLeft /> Previous
          </button>
          <span className="nav-position">
            {currentField + 1} / {form?.fields?.length}
          </span>
          <button 
            className="nav-btn next"
            onClick={goToNextField}
            disabled={currentField === form?.fields?.length - 1}
          >
            Next <FiChevronRight />
          </button>
        </div>
      </div>

      {/* Form Content */}
      <div className="form-content">
        <form onSubmit={handleSubmit} className="form-container">
          {form?.fields.map((field, index) => (
            <div 
              key={field.id} 
              className={`form-field ${index === currentField ? 'active' : ''}`}
              id={`field-container-${field.id}`}
            >
              <div className="field-header">
                <div className="field-number">
                  <span>{index + 1}</span>
                </div>
                <label className="field-label">
                  {field.label}
                  {field.required && (
                    <span className="required-star" style={{ color: form?.settings?.themeColor || '#EF4444' }}>
                      *
                    </span>
                  )}
                </label>
                {field.required && (
                  <span className="required-badge">
                    Required
                  </span>
                )}
              </div>

              {field.placeholder && ['text', 'textarea', 'email'].includes(field.type) ? (
                <p className="field-hint">
                  <FiAlertCircle /> {field.placeholder}
                </p>
              ) : null}

              <div className="field-input-container">
                {renderField(field)}
              </div>

              {field.description && (
                <p className="field-description-text">
                  {field.description}
                </p>
              )}

              {/* Field Navigation */}
              {index === currentField && (
                <div className="field-navigation">
                  {index > 0 && (
                    <button 
                      type="button"
                      className="nav-btn-small prev"
                      onClick={goToPrevField}
                    >
                      <FiChevronLeft /> Previous
                    </button>
                  )}
                  {index < form.fields.length - 1 ? (
                    <button 
                      type="button"
                      className="nav-btn-small next"
                      onClick={goToNextField}
                    >
                      Next <FiChevronRight />
                    </button>
                  ) : (
                    <button 
                      type="submit"
                      className="nav-btn-small submit"
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting...' : 'Submit Form'} <FiSend />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Form Actions */}
          <div className="form-actions">
            <div className="actions-left">
              <button 
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setResponses({});
                  setStartTime(Date.now());
                  setCurrentField(0);
                  toast.success('Form cleared');
                }}
              >
                <FiRefreshCw /> Clear Form
              </button>
              <button 
                type="button"
                className="btn-secondary"
                onClick={() => window.print()}
              >
                <FiDownload /> Print
              </button>
            </div>
            <div className="actions-right">
              <button 
                type="submit"
                className="btn-primary submit-btn"
                disabled={submitting}
                style={{ '--theme-color': form?.settings?.themeColor || '#6366F1' }}
              >
                {submitting ? (
                  <>
                    <div className="submit-spinner"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <FiSend /> Submit Form
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Form Sidebar */}
        <div className="form-sidebar">
          <div className="sidebar-card">
            <h3 className="sidebar-title">
              <FiEye /> Live Preview
            </h3>
            <p className="sidebar-description">
              Fill out the form to see how it works for your respondents
            </p>
            
            <div className="preview-stats">
              <div className="preview-stat">
                <div className="stat-icon">
                  <IoMdRocket />
                </div>
                <div className="stat-content">
                  <span className="stat-value">{form?.fields?.length || 0}</span>
                  <span className="stat-label">Questions</span>
                </div>
              </div>
              <div className="preview-stat">
                <div className="stat-icon">
                  <FiClock />
                </div>
                <div className="stat-content">
                  <span className="stat-value">
                    {Math.round((Date.now() - startTime) / 1000)}s
                  </span>
                  <span className="stat-label">Time spent</span>
                </div>
              </div>
            </div>

            <div className="sidebar-tips">
              <h4 className="tips-title">
                <HiOutlineSparkles /> Tips
              </h4>
              <ul className="tips-list">
                <li>All required fields are marked with *</li>
                <li>You can navigate using arrow keys</li>
                <li>Progress is saved automatically</li>
              </ul>
            </div>

            {form?.settings?.themeColor && (
              <div className="theme-preview">
                <div 
                  className="theme-color" 
                  style={{ background: form.settings.themeColor }}
                ></div>
                <span>Theme: {form.settings.themeColor}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Navigation */}
      {form?.fields.length > 5 && (
        <div className="quick-nav">
          <div className="quick-nav-content">
            <span className="quick-nav-title">Jump to:</span>
            <div className="quick-nav-buttons">
              {form.fields.slice(0, 5).map((field, idx) => (
                <button
                  key={field.id}
                  className={`quick-nav-btn ${idx === currentField ? 'active' : ''}`}
                  onClick={() => {
                    setCurrentField(idx);
                    scrollToField(field.id);
                  }}
                >
                  Q{idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FormPreview;