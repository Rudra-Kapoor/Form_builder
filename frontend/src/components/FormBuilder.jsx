import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { TouchBackend } from 'react-dnd-touch-backend';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FiType, FiMail, FiCalendar, FiCheckSquare, 
  FiRadio, FiStar, FiSliders, FiHash,
  FiTrash2, FiCopy, FiArrowUp, FiArrowDown,
  FiSave, FiShare2, FiEye, FiMessageSquare,
  FiSettings, FiLayers, FiPlus, FiGrid,
  FiTool, FiLock, FiUnlock, FiDownload,
  FiRefreshCw, FiMoreVertical, FiTrendingUp,
  FiSmartphone, FiTablet, FiChevronRight, 
  FiChevronLeft, FiZap, FiAward, FiArrowLeft,
  FiMenu, FiHome
} from 'react-icons/fi';
import { 
  MdOutlineDragIndicator, 
  MdOutlineAutoAwesome,
  MdOutlineAnalytics
} from 'react-icons/md';
import { 
  HiOutlineLightningBolt,
  HiOutlineTemplate
} from 'react-icons/hi';
import './FormBuilder.css';
const API_URL = window.location.origin.includes('localhost') 
  ? 'http://localhost:5000/api' 
  : '/api'; // Use relative path when deployed

// Add logging to debug:
console.log('Frontend API URL:', API_URL);
console.log('Window location:', window.location.origin); 

// Field types with modern icons and colors
const FIELD_TYPES = [
  { 
    type: 'text', 
    icon: <FiType />, 
    label: 'Text Field', 
    color: '#3B82F6',
    description: 'Single line text input',
    default: { placeholder: 'Enter your answer...' } 
  },
  { 
    type: 'textarea', 
    icon: <FiMessageSquare />, 
    label: 'Text Area', 
    color: '#10B981',
    description: 'Multi-line text input',
    default: { rows: 4, placeholder: 'Enter detailed answer...' } 
  },
  { 
    type: 'email', 
    icon: <FiMail />, 
    label: 'Email', 
    color: '#EC4899',
    description: 'Email input with validation',
    default: { placeholder: 'example@email.com' } 
  },
  { 
    type: 'number', 
    icon: <FiHash />, 
    label: 'Number', 
    color: '#8B5CF6',
    description: 'Numeric input',
    default: { placeholder: '0', min: 0, max: 100 } 
  },
  { 
    type: 'date', 
    icon: <FiCalendar />, 
    label: 'Date', 
    color: '#F59E0B',
    description: 'Date picker',
    default: {} 
  },
  { 
    type: 'select', 
    icon: <FiCheckSquare />, 
    label: 'Dropdown', 
    color: '#6366F1',
    description: 'Select from options',
    default: { options: ['Option 1', 'Option 2', 'Option 3'] } 
  },
  { 
    type: 'radio', 
    icon: <FiRadio />, 
    label: 'Multiple Choice', 
    color: '#06B6D4',
    description: 'Single selection',
    default: { options: ['Choice 1', 'Choice 2', 'Choice 3'] } 
  },
  { 
    type: 'checkbox', 
    icon: <FiCheckSquare />, 
    label: 'Checkboxes', 
    color: '#14B8A6',
    description: 'Multiple selections',
    default: { options: ['Item 1', 'Item 2', 'Item 3'] } 
  },
  { 
    type: 'rating', 
    icon: <FiStar />, 
    label: 'Star Rating', 
    color: '#F97316',
    description: '5-star rating',
    default: { min: 1, max: 5 } 
  },
  { 
    type: 'scale', 
    icon: <FiSliders />, 
    label: 'Scale', 
    color: '#8B5CF6',
    description: 'Numeric scale slider',
    default: { min: 1, max: 10, step: 1 } 
  }
];

// Draggable Field Component
const DraggableField = ({ fieldType, icon, label, color, description }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'field',
    item: { fieldType },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  }));

  return (
    <div 
      ref={drag} 
      className={`field-draggable ${isDragging ? 'dragging' : ''}`}
      style={{ '--field-color': color }}
    >
      <div className="field-draggable-header">
        <div className="field-icon-wrapper" style={{ background: `${color}15`, color: color }}>
          {icon}
        </div>
        <div className="field-info">
          <span className="field-label">{label}</span>
          <span className="field-description">{description}</span>
        </div>
        <MdOutlineDragIndicator className="drag-handle" />
      </div>
    </div>
  );
};

// Form Field Component
const FormField = ({ field, index, onUpdate, onDelete, onMove, isSelected, onSelect }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localField, setLocalField] = useState(field);
  const fieldConfig = FIELD_TYPES.find(f => f.type === field.type);

  useEffect(() => {
    setLocalField(field);
  }, [field]);

  const handleChange = (key, value) => {
    const updated = { ...localField, [key]: value };
    setLocalField(updated);
    onUpdate(index, updated);
  };

  const handleOptionChange = (optIndex, value) => {
    const options = [...(localField.options || [])];
    options[optIndex] = value;
    handleChange('options', options);
  };

  const addOption = () => {
    const options = [...(localField.options || []), `Option ${(localField.options?.length || 0) + 1}`];
    handleChange('options', options);
  };

  const removeOption = (optIndex) => {
    const options = localField.options.filter((_, i) => i !== optIndex);
    handleChange('options', options);
  };

  const renderFieldPreview = () => {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'number':
        return (
          <input
            type={field.type}
            className="field-preview-input"
            placeholder={field.placeholder || 'Enter your answer...'}
            disabled
          />
        );
      case 'textarea':
        return (
          <textarea
            className="field-preview-textarea"
            placeholder={field.placeholder || 'Enter detailed answer...'}
            rows={field.rows || 4}
            disabled
          />
        );
      case 'select':
        return (
          <div className="select-preview">
            <select className="field-preview-select" disabled>
              <option value="">Select an option</option>
              {field.options?.map((opt, i) => (
                <option key={i} value={opt}>{opt}</option>
              ))}
            </select>
            <div className="select-arrow">▼</div>
          </div>
        );
      case 'radio':
        return (
          <div className="radio-group">
            {field.options?.map((opt, i) => (
              <label key={i} className="radio-label">
                <div className="radio-container">
                  <input type="radio" name={`radio-${field.id}`} disabled />
                  <span className="radio-checkmark"></span>
                </div>
                <span className="radio-text">{opt}</span>
              </label>
            ))}
          </div>
        );
      case 'checkbox':
        return (
          <div className="checkbox-group">
            {field.options?.map((opt, i) => (
              <label key={i} className="checkbox-label">
                <div className="checkbox-container">
                  <input type="checkbox" disabled />
                  <span className="checkbox-checkmark"></span>
                </div>
                <span className="checkbox-text">{opt}</span>
              </label>
            ))}
          </div>
        );
      case 'rating':
        return (
          <div className="rating-preview">
            {Array.from({ length: field.max || 5 }, (_, i) => (
              <button key={i} type="button" className="rating-star">
                ★
              </button>
            ))}
            <span className="rating-label">{field.min || 1} - {field.max || 5} stars</span>
          </div>
        );
      case 'scale':
        return (
          <div className="scale-preview">
            <div className="scale-labels">
              <span className="scale-min">{field.min || 1}</span>
              <span className="scale-max">{field.max || 10}</span>
            </div>
            <div className="scale-slider">
              <input 
                type="range" 
                min={field.min || 1} 
                max={field.max || 10} 
                step={field.step || 1}
                className="scale-input"
                disabled
              />
              <div className="scale-ticks">
                {Array.from({ length: (field.max || 10) - (field.min || 1) + 1 }, (_, i) => (
                  <span key={i} className="scale-tick"></span>
                ))}
              </div>
            </div>
          </div>
        );
      default:
        return <input type="text" className="field-preview-input" disabled />;
    }
  };

  return (
    <div 
      className={`form-field-container ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(index)}
    >
      <div className="form-field-header">
        <div className="field-type-indicator" style={{ background: fieldConfig?.color }}>
          {fieldConfig?.icon}
        </div>
        <div className="field-title-section">
          <input
            type="text"
            className="field-title-input"
            value={localField.label}
            onChange={(e) => handleChange('label', e.target.value)}
            placeholder="Field label"
            onClick={(e) => e.stopPropagation()}
          />
          {field.required && <span className="required-badge">Required</span>}
        </div>
        <div className="field-actions">
          <button className="field-action-btn move-up" onClick={(e) => { e.stopPropagation(); onMove(index, -1); }}>
            <FiArrowUp />
          </button>
          <button className="field-action-btn move-down" onClick={(e) => { e.stopPropagation(); onMove(index, 1); }}>
            <FiArrowDown />
          </button>
          <button className="field-action-btn delete" onClick={(e) => { e.stopPropagation(); onDelete(index); }}>
            <FiTrash2 />
          </button>
        </div>
      </div>

      <div className="field-preview">
        {renderFieldPreview()}
      </div>

      <div className="field-settings-panel">
        <div className="settings-section">
          <h4 className="settings-title">
            <FiSettings /> Field Settings
          </h4>
          
          <div className="settings-grid">
            <div className="setting-item">
              <label className="setting-label">
                <input
                  type="checkbox"
                  className="setting-toggle"
                  checked={localField.required || false}
                  onChange={(e) => handleChange('required', e.target.checked)}
                />
                <span className="setting-text">Required field</span>
              </label>
            </div>

            {(field.type === 'text' || field.type === 'textarea' || field.type === 'email') && (
              <div className="setting-item">
                <label className="setting-label">Placeholder</label>
                <input
                  type="text"
                  className="setting-input"
                  value={localField.placeholder || ''}
                  onChange={(e) => handleChange('placeholder', e.target.value)}
                  placeholder="Enter placeholder text..."
                />
              </div>
            )}

            {(field.type === 'textarea') && (
              <div className="setting-item">
                <label className="setting-label">Rows</label>
                <input
                  type="number"
                  className="setting-input"
                  value={localField.rows || 4}
                  onChange={(e) => handleChange('rows', parseInt(e.target.value))}
                  min="1"
                  max="20"
                />
              </div>
            )}

            {(field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') && (
              <div className="setting-item full-width">
                <div className="options-header">
                  <label className="setting-label">Options</label>
                  <button className="add-option-btn" onClick={addOption}>
                    <FiPlus /> Add Option
                  </button>
                </div>
                <div className="options-list">
                  {localField.options?.map((option, i) => (
                    <div key={i} className="option-item">
                      <div className="option-handle">
                        <MdOutlineDragIndicator />
                      </div>
                      <input
                        type="text"
                        className="option-input"
                        value={option}
                        onChange={(e) => handleOptionChange(i, e.target.value)}
                        placeholder={`Option ${i + 1}`}
                      />
                      <button 
                        className="option-remove-btn"
                        onClick={() => removeOption(i)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(field.type === 'number' || field.type === 'rating' || field.type === 'scale') && (
              <>
                <div className="setting-item">
                  <label className="setting-label">Minimum</label>
                  <input
                    type="number"
                    className="setting-input"
                    value={localField.min || ''}
                    onChange={(e) => handleChange('min', parseInt(e.target.value))}
                  />
                </div>
                <div className="setting-item">
                  <label className="setting-label">Maximum</label>
                  <input
                    type="number"
                    className="setting-input"
                    value={localField.max || ''}
                    onChange={(e) => handleChange('max', parseInt(e.target.value))}
                  />
                </div>
              </>
            )}

            {(field.type === 'scale') && (
              <div className="setting-item">
                <label className="setting-label">Step</label>
                <input
                  type="number"
                  className="setting-input"
                  value={localField.step || 1}
                  onChange={(e) => handleChange('step', parseInt(e.target.value))}
                  min="1"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Droppable Area
const DroppableArea = ({ fields, onDrop, onUpdateField, onDeleteField, onMoveField, selectedField, onSelectField }) => {
  const [{ isOver, canDrop }, drop] = useDrop(() => ({
    accept: 'field',
    drop: (item) => onDrop(item.fieldType),
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop()
    })
  }));

  return (
    <div 
      ref={drop} 
      className={`droppable-area ${isOver ? 'over' : ''} ${canDrop ? 'can-drop' : ''}`}
    >
      {fields.length === 0 ? (
        <div className="empty-form-state">
          <div className="empty-illustration">
            <FiLayers />
            <HiOutlineLightningBolt className="spark" />
          </div>
          <h3>Build Your Form</h3>
          <p>Drag and drop fields from the left panel to get started</p>
          <div className="empty-hints">
            <div className="hint-item">
              <FiZap />
              <span>Use AI suggestions for instant forms</span>
            </div>
            <div className="hint-item">
              <HiOutlineTemplate />
              <span>Start with pre-made templates</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="form-fields-list">
          {fields.map((field, index) => (
            <FormField
              key={field.id}
              field={field}
              index={index}
              onUpdate={onUpdateField}
              onDelete={onDeleteField}
              onMove={onMoveField}
              isSelected={selectedField === index}
              onSelect={onSelectField}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// AI Suggestion Component
const AISuggestionItem = ({ suggestion, onAdd }) => {
  const fieldConfig = FIELD_TYPES.find(f => f.type === suggestion.type);

  return (
    <div className="ai-suggestion-item" onClick={() => onAdd(suggestion)}>
      <div className="ai-suggestion-header">
        <div className="ai-field-icon" style={{ background: `${fieldConfig?.color}15`, color: fieldConfig?.color }}>
          {fieldConfig?.icon}
          <FiAward className="ai-sparkle" />
        </div>
        <div className="ai-suggestion-info">
          <span className="ai-field-type">{suggestion.type}</span>
          <h4 className="ai-field-label">{suggestion.label}</h4>
        </div>
        <button className="ai-add-btn">
          <FiPlus />
        </button>
      </div>
      {suggestion.description && (
        <p className="ai-suggestion-description">{suggestion.description}</p>
      )}
      {suggestion.options && suggestion.options.length > 0 && (
        <div className="ai-options-preview">
          {suggestion.options.slice(0, 3).map((opt, i) => (
            <span key={i} className="ai-option-chip">{opt}</span>
          ))}
          {suggestion.options.length > 3 && (
            <span className="ai-option-more">+{suggestion.options.length - 3} more</span>
          )}
        </div>
      )}
    </div>
  );
};

// Main FormBuilder Component
const FormBuilder = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  
  const [form, setForm] = useState({
    title: 'Untitled Form',
    description: '',
    purpose: '',
    fields: [],
    settings: {
      allowMultipleResponses: true,
      themeColor: '#6366F1',
      showProgressBar: true,
      submitButtonText: 'Submit',
      submitMessage: 'Thank you for your submission!',
      redirectUrl: '',
      enableAnalytics: true
    }
  });

  const [aiPurpose, setAiPurpose] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedField, setSelectedField] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('fields');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  useEffect(() => {
    if (formId && formId !== 'new') {
      loadForm(formId);
    }
    
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, [formId]);

  // Choose backend based on device
  const getBackend = () => {
    return isMobile ? TouchBackend : HTML5Backend;
  };

  const loadForm = async (id) => {
    try {
      const response = await axios.get(`${API_URL}/forms/${id}`);
      setForm(response.data);
      setAiPurpose(response.data.purpose || '');
    } catch (error) {
      toast.error('Failed to load form');
      navigate('/dashboard');
    }
  };

  const handleDrop = (fieldType) => {
    const fieldConfig = FIELD_TYPES.find(f => f.type === fieldType);
    const newField = {
      id: uuidv4(),
      type: fieldType,
      label: `${fieldConfig?.label || fieldType}`,
      ...(fieldConfig?.default || {}),
      required: false
    };
    
    setForm(prev => {
      const newFields = [...prev.fields, newField];
      
      // Select the newly added field
      setTimeout(() => {
        setSelectedField(newFields.length - 1);
      }, 0);
      
      return {
        ...prev,
        fields: newFields
      };
    });
  };

  const updateField = (index, updatedField) => {
    setForm(prev => ({
      ...prev,
      fields: prev.fields.map((field, i) => 
        i === index ? updatedField : field
      )
    }));
  };

  const deleteField = (index) => {
    setForm(prev => ({
      ...prev,
      fields: prev.fields.filter((_, i) => i !== index)
    }));
    setSelectedField(null);
  };

  const moveField = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= form.fields.length) return;
    
    const newFields = [...form.fields];
    [newFields[index], newFields[newIndex]] = [newFields[newIndex], newFields[index]];
    
    setForm(prev => ({ ...prev, fields: newFields }));
    setSelectedField(newIndex);
  };

  const getAISuggestions = async () => {
    if (!aiPurpose.trim()) {
      toast.error('Please describe what this form is for');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}/forms/ai/suggest`, {
        purpose: aiPurpose,
        numberOfQuestions: 5,
        tone: 'professional'
      });
      
      const suggestions = response.data.suggestions || [];
      setAiSuggestions(suggestions);
      toast.success(`✨ Generated ${suggestions.length} AI suggestions`);
    } catch (error) {
      // Mock suggestions if API fails
      const mockSuggestions = [
        { type: 'text', label: `What is your main opinion about ${aiPurpose}?`, description: 'Open-ended question' },
        { type: 'rating', label: `Rate your experience with ${aiPurpose}`, min: 1, max: 5 },
        { type: 'select', label: `Which aspect of ${aiPurpose} is most important?`, options: ['Quality', 'Price', 'Service', 'Features'] },
        { type: 'checkbox', label: `What do you like about ${aiPurpose}?`, options: ['Everything', 'Some aspects', 'Not sure'] },
        { type: 'textarea', label: `Additional comments about ${aiPurpose}`, description: 'Share your thoughts' }
      ];
      setAiSuggestions(mockSuggestions);
      toast.success('✨ Generated 5 mock suggestions');
    } finally {
      setIsLoading(false);
    }
  };

  const addAISuggestion = (suggestion) => {
    const newField = {
      id: uuidv4(),
      ...suggestion,
      required: false,
      options: suggestion.options || []
    };
    
    setForm(prev => ({
      ...prev,
      fields: [...prev.fields, newField]
    }));
    
    setSelectedField(form.fields.length);
    toast.success('✨ Field added from AI suggestion');
  };

  const saveForm = async () => {
    if (!form.title.trim()) {
      toast.error('Please enter a form title');
      return;
    }

    setIsSaving(true);
    try {
      let response;
      
      if (formId && formId !== 'new') {
        response = await axios.put(`${API_URL}/forms/${form._id}`, {
          ...form,
          purpose: aiPurpose,
          updatedAt: new Date().toISOString()
        });
      } else {
        response = await axios.post(`${API_URL}/forms`, {
          ...form,
          purpose: aiPurpose
        });
      }
      
      const savedForm = response.data;
      toast.success('🎉 Form saved successfully!');
      
      if (formId === 'new') {
        navigate(`/builder/${savedForm._id}`);
      }
    } catch (error) {
      toast.error('Failed to save form');
    } finally {
      setIsSaving(false);
    }
  };

  const previewForm = () => {
    if (form._id) {
      window.open(`/form/${form._id}`, '_blank');
    } else {
      toast.error('Please save the form first');
    }
  };

  const shareForm = () => {
    if (form._id) {
      const shareUrl = `${window.location.origin}/form/${form._id}`;
      navigator.clipboard.writeText(shareUrl)
        .then(() => toast.success('📋 Form link copied to clipboard!'))
        .catch(() => toast.error('Failed to copy link'));
    } else {
      toast.error('Please save the form first');
    }
  };

  const exportForm = () => {
    const formData = {
      title: form.title,
      description: form.description,
      fields: form.fields,
      settings: form.settings
    };
    
    const dataStr = JSON.stringify(formData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `${form.title.toLowerCase().replace(/\s+/g, '-')}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Handle mobile menu
  const toggleMobileMenu = () => {
    setShowMobileMenu(!showMobileMenu);
  };

  return (
    <DndProvider backend={getBackend()} options={{ enableMouseEvents: true, enableTouchEvents: true }}>
      <div className="form-builder-container">
        {/* Mobile Navigation Menu */}
        {isMobile && showMobileMenu && (
          <div className="mobile-nav-menu">
            <div className="mobile-nav-header">
              <h3>Navigation</h3>
              <button className="close-menu-btn" onClick={toggleMobileMenu}>
                ✕
              </button>
            </div>
            <div className="mobile-nav-links">
              <button className="mobile-nav-link" onClick={() => { navigate('/dashboard'); toggleMobileMenu(); }}>
                <FiArrowLeft /> Dashboard
              </button>
              <button className="mobile-nav-link" onClick={() => { navigate('/'); toggleMobileMenu(); }}>
                <FiHome /> Home
              </button>
              <button className="mobile-nav-link" onClick={() => { previewForm(); toggleMobileMenu(); }}>
                <FiEye /> Preview Form
              </button>
              <button className="mobile-nav-link" onClick={() => { shareForm(); toggleMobileMenu(); }}>
                <FiShare2 /> Share Form
              </button>
              <button className="mobile-nav-link" onClick={() => { exportForm(); toggleMobileMenu(); }}>
                <FiDownload /> Export Form
              </button>
              <button className="mobile-nav-link" onClick={() => { saveForm(); toggleMobileMenu(); }}>
                <FiSave /> Save Form
              </button>
            </div>
          </div>
        )}

        {/* Mobile Menu Overlay */}
        {isMobile && showMobileMenu && (
          <div className="mobile-menu-overlay" onClick={toggleMobileMenu}></div>
        )}

        {/* Left Sidebar - Toolbox */}
        <div className={`toolbox-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${isMobile ? 'mobile' : ''}`}>
          <div className="sidebar-header">
            <h3>
              {!sidebarCollapsed && 'Toolbox'}
              <button 
                className="collapse-btn"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              >
                {sidebarCollapsed ? <FiChevronRight /> : <FiChevronLeft />}
              </button>
            </h3>
          </div>
          
          {!sidebarCollapsed && (
            <>
              <div className="field-categories">
                <button className={`category-btn ${activeTab === 'fields' ? 'active' : ''}`}
                  onClick={() => setActiveTab('fields')}>
                  <FiGrid /> {!isMobile && 'Fields'}
                </button>
                <button className={`category-btn ${activeTab === 'ai' ? 'active' : ''}`}
                  onClick={() => setActiveTab('ai')}>
                  <FiAward /> {!isMobile && 'AI'}
                </button>
                <button className={`category-btn ${activeTab === 'settings' ? 'active' : ''}`}
                  onClick={() => setActiveTab('settings')}>
                  <FiSettings /> {!isMobile && 'Settings'}
                </button>
              </div>

              {activeTab === 'fields' && (
                <div className="fields-toolbox">
                  <h4 className="toolbox-title">Fields</h4>
                  <div className="fields-grid">
                    {FIELD_TYPES.map((fieldType) => (
                      <DraggableField
                        key={fieldType.type}
                        fieldType={fieldType.type}
                        icon={fieldType.icon}
                        label={fieldType.label}
                        color={fieldType.color}
                        description={fieldType.description}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'ai' && (
                <div className="ai-toolbox">
                  <h4 className="toolbox-title">AI Assistant</h4>
                  <div className="ai-input-group">
                    <textarea
                      className="ai-purpose-input"
                      value={aiPurpose}
                      onChange={(e) => setAiPurpose(e.target.value)}
                      placeholder="Describe what this form is for... 
(e.g., Employee satisfaction survey, Customer feedback form, Event registration)"
                      rows={4}
                    />
                    <button 
                      className={`ai-generate-btn ${isLoading ? 'loading' : ''}`}
                      onClick={getAISuggestions}
                      disabled={isLoading}
                    >
                      <FiAward /> 
                      {isLoading ? 'Generating...' : 'Generate'}
                    </button>
                  </div>

                  {aiSuggestions.length > 0 && (
                    <div className="ai-suggestions">
                      <div className="suggestions-header">
                        <h5>AI Suggestions</h5>
                        <span className="suggestions-count">{aiSuggestions.length}</span>
                      </div>
                      <div className="suggestions-list">
                        {aiSuggestions.map((suggestion, index) => (
                          <AISuggestionItem
                            key={index}
                            suggestion={suggestion}
                            onAdd={addAISuggestion}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="settings-toolbox">
                  <h4 className="toolbox-title">Form Settings</h4>
                  <div className="settings-list">
                    <div className="setting-item">
                      <label className="setting-label">
                        <input
                          type="checkbox"
                          className="setting-toggle"
                          checked={form.settings.allowMultipleResponses}
                          onChange={(e) => setForm(prev => ({
                            ...prev,
                            settings: { ...prev.settings, allowMultipleResponses: e.target.checked }
                          }))}
                        />
                        <span className="setting-text">Multiple responses</span>
                      </label>
                    </div>
                    <div className="setting-item">
                      <label className="setting-label">
                        <input
                          type="checkbox"
                          className="setting-toggle"
                          checked={form.settings.showProgressBar}
                          onChange={(e) => setForm(prev => ({
                            ...prev,
                            settings: { ...prev.settings, showProgressBar: e.target.checked }
                          }))}
                        />
                        <span className="setting-text">Progress bar</span>
                      </label>
                    </div>
                    <div className="setting-item">
                      <label className="setting-label">
                        <input
                          type="checkbox"
                          className="setting-toggle"
                          checked={form.settings.enableAnalytics}
                          onChange={(e) => setForm(prev => ({
                            ...prev,
                            settings: { ...prev.settings, enableAnalytics: e.target.checked }
                          }))}
                        />
                        <span className="setting-text">Analytics</span>
                      </label>
                    </div>
                    <div className="setting-item">
                      <label className="setting-label">Theme Color</label>
                      <div className="color-picker">
                        <input
                          type="color"
                          value={form.settings.themeColor}
                          onChange={(e) => setForm(prev => ({
                            ...prev,
                            settings: { ...prev.settings, themeColor: e.target.value }
                          }))}
                        />
                        <span className="color-value">{form.settings.themeColor}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Main Builder Area */}
        <div className="builder-main">
          {/* Top Bar */}
          <div className="builder-topbar">
            <div className="topbar-left">
              {/* Mobile Menu Button */}
              {isMobile && (
                <button className="mobile-menu-btn" onClick={toggleMobileMenu}>
                  <FiMenu />
                </button>
              )}
              
              {/* Back Button */}
              <button 
                className="back-btn"
                onClick={() => navigate('/dashboard')}
              >
                <FiArrowLeft /> {!isMobile && 'Dashboard'}
              </button>
              
              <input
                type="text"
                className="form-title-editor"
                value={form.title}
                onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Form Title"
              />
              <div className="form-stats">
                <span className="stat-item">
                  <FiGrid /> {form.fields.length}
                </span>
                {form._id && (
                  <span className="stat-item">
                    <FiEye /> {!isMobile && 'Preview'}
                  </span>
                )}
              </div>
            </div>
            <div className="topbar-right">
              <div className="action-buttons">
                {!isMobile && (
                  <>
                    <button className="action-btn secondary" onClick={exportForm}>
                      <FiDownload /> Export
                    </button>
                    <button className="action-btn secondary" onClick={shareForm} disabled={!form._id}>
                      <FiShare2 /> Share
                    </button>
                    <button className="action-btn secondary" onClick={previewForm} disabled={!form._id}>
                      <FiEye /> Preview
                    </button>
                  </>
                )}
                <button className={`action-btn primary ${isSaving ? 'saving' : ''}`} onClick={saveForm} disabled={isSaving}>
                  <FiSave /> {isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>

          {/* Form Description */}
          <div className="form-description-editor">
            <textarea
              className="description-input"
              value={form.description}
              onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Form description (optional)"
              rows={2}
            />
          </div>

          {/* Droppable Area */}
          <DroppableArea
            fields={form.fields}
            onDrop={handleDrop}
            onUpdateField={updateField}
            onDeleteField={deleteField}
            onMoveField={moveField}
            selectedField={selectedField}
            onSelectField={setSelectedField}
          />

          {/* Mobile Quick Actions */}
          {isMobile && form.fields.length > 0 && (
            <div className="mobile-quick-actions">
              <button className="quick-action-btn" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                <FiArrowUp />
              </button>
              <button className="quick-action-btn" onClick={saveForm} disabled={isSaving}>
                <FiSave />
              </button>
              <button className="quick-action-btn" onClick={previewForm} disabled={!form._id}>
                <FiEye />
              </button>
            </div>
          )}
        </div>
      </div>
    </DndProvider>
  );
};

export default FormBuilder;