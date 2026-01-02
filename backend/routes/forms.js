const express = require('express');
const router = express.Router();
const Form = require('../models/Form');
const Response = require('../models/Response');
const Groq = require('groq-sdk');

// Initialize Groq AI
let groq = null;
try {
  if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '') {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    console.log('✅ Groq AI initialized');
  } else {
    console.log('⚠️  GROQ_API_KEY not found in .env');
  }
} catch (error) {
  console.log('❌ Failed to initialize Groq AI:', error.message);
}

// Get all forms
router.get('/', async (req, res) => {
  try {
    const forms = await Form.find().sort({ createdAt: -1 });
    res.json(forms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get form by ID or shareable link
router.get('/:identifier', async (req, res) => {
  try {
    let form;
    if (req.params.identifier.length === 24) { // ObjectId length
      form = await Form.findById(req.params.identifier);
    } else {
      form = await Form.findOne({ shareableLink: req.params.identifier });
    }
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }
    res.json(form);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new form
router.post('/', async (req, res) => {
  try {
    const form = new Form(req.body);
    await form.save();
    res.status(201).json(form);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update form
router.put('/:id', async (req, res) => {
  try {
    const form = await Form.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    res.json(form);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete form
router.delete('/:id', async (req, res) => {
  try {
    await Form.findByIdAndDelete(req.params.id);
    await Response.deleteMany({ formId: req.params.id });
    res.json({ message: 'Form deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// AI Suggestions for form fields - UPDATED WITH WORKING GROQ MODELS
router.post('/ai/suggest', async (req, res) => {
  try {
    const { purpose, numberOfQuestions = 5 } = req.body;
    
    if (!purpose) {
      return res.status(400).json({ error: 'Form purpose is required' });
    }

    // Check if Groq is initialized
    if (!groq) {
      throw new Error('Groq AI not initialized. Check your API key.');
    }

    // ENHANCED PROMPT - Asks for options too
    const prompt = `
      You are a professional survey designer. Create ${numberOfQuestions} form questions for: "${purpose}"
      
      IMPORTANT RULES:
      1. Return ONLY a valid JSON array, no other text
      2. Mix different field types: text, textarea, select, radio, checkbox, rating, scale, email, number, date
      3. For select/radio/checkbox fields, provide 3-5 relevant options
      4. For rating fields, set min=1, max=5
      5. For scale fields, set min=1, max=10, step=1
      
      Each object must have:
      {
        "type": "text|textarea|select|radio|checkbox|rating|scale|email|number|date",
        "label": "Question text",
        "placeholder": "Optional placeholder",
        "required": true/false,
        "options": ["Option 1", "Option 2", "Option 3"] // Only for select/radio/checkbox
      }
      
      Make questions SMART and RELEVANT to "${purpose}"
    `;

    console.log(`🤖 Calling Groq API for: "${purpose}"`);
    
    // Use currently available Groq models
    const modelNames = [
      "llama3-8b-8192",
      "llama-3.3-70b-versatile",
      "llama-3.2-90b-vision-preview", 
      "llama-3.2-3b-preview",
      "llama-3.2-1b-preview",
      "llama-3.1-70b-versatile"
    ];
    
    let response;
    
    for (const modelName of modelNames) {
      try {
        console.log(`Trying model: ${modelName}`);
        response = await groq.chat.completions.create({
          messages: [{ role: "user", content: prompt }],
          model: modelName,
          temperature: 0.3,
          max_tokens: 2000
        });
        console.log(`✅ Success with Groq model: ${modelName}`);
        break;
      } catch (modelError) {
        console.log(`❌ Groq model ${modelName} failed: ${modelError.message}`);
        continue;
      }
    }

    if (!response || !response.choices || response.choices.length === 0) {
      throw new Error('All Groq models failed or returned no response');
    }

    const text = response.choices[0]?.message?.content?.trim() || '';
    console.log('✅ Groq Response received');
    
    // Process the response
    let suggestions = processAIResponse(text, purpose, numberOfQuestions);
    
    res.json({ 
      suggestions,
      source: 'groq-api',
      note: 'AI-generated suggestions with options'
    });
    
  } catch (error) {
    console.error('❌ Groq AI Error:', error.message);
    
    // Use smart fallback with options
    const fallbackSuggestions = createSmartSuggestionsWithOptions(
      req.body.purpose || 'feedback',
      req.body.numberOfQuestions || 5
    );
    
    res.json({ 
      suggestions: fallbackSuggestions,
      source: 'fallback-smart-suggestions',
      note: 'Using smart suggestions with options'
    });
  }
});

// Helper: Process AI response and ensure options are included
function processAIResponse(text, purpose, count) {
  let suggestions = [];
  
  // Try to extract JSON
  try {
    // Clean text
    let cleaned = text.replace(/```json|```/g, '').trim();
    
    // Extract JSON array
    const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      suggestions = JSON.parse(jsonMatch[0]);
    } else {
      suggestions = JSON.parse(cleaned);
    }
  } catch (parseError) {
    console.log('Failed to parse JSON, creating from text');
    suggestions = createSuggestionsFromText(text, purpose, count);
  }
  
  // Enhance suggestions with options if missing
  return suggestions.map((suggestion, index) => {
    const enhanced = { ...suggestion };
    
    // Ensure type is valid
    const validTypes = ['text', 'textarea', 'select', 'radio', 'checkbox', 'rating', 'scale', 'email', 'number', 'date'];
    if (!validTypes.includes(enhanced.type)) {
      // Assign type based on index or purpose
      if (index % 3 === 0) enhanced.type = 'text';
      else if (index % 3 === 1) enhanced.type = 'select';
      else enhanced.type = 'rating';
    }
    
    // Add options for select/radio/checkbox if missing
    if (['select', 'radio', 'checkbox'].includes(enhanced.type)) {
      if (!enhanced.options || enhanced.options.length === 0) {
        enhanced.options = generateOptionsForType(enhanced.type, purpose, enhanced.label);
      }
    }
    
    // Add defaults for rating/scale
    if (enhanced.type === 'rating') {
      if (!enhanced.min) enhanced.min = 1;
      if (!enhanced.max) enhanced.max = 5;
    }
    
    if (enhanced.type === 'scale') {
      if (!enhanced.min) enhanced.min = 1;
      if (!enhanced.max) enhanced.max = 10;
      if (!enhanced.step) enhanced.step = 1;
    }
    
    // Ensure placeholder
    if (!enhanced.placeholder) {
      enhanced.placeholder = getPlaceholderForType(enhanced.type);
    }
    
    // Ensure required
    if (enhanced.required === undefined) {
      enhanced.required = index === 0; // First question is required
    }
    
    return enhanced;
  }).slice(0, count);
}

// Helper: Generate smart options based on field type and purpose
function generateOptionsForType(type, purpose, label) {
  const purposeLower = purpose.toLowerCase();
  const labelLower = label.toLowerCase();
  
  // Common option sets
  const optionSets = {
    frequency: ['Daily', 'Weekly', 'Monthly', 'Rarely', 'Never'],
    agreement: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
    satisfaction: ['Very Satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very Dissatisfied'],
    priority: ['Very High', 'High', 'Medium', 'Low', 'Very Low'],
    likelihood: ['Very Likely', 'Likely', 'Neutral', 'Unlikely', 'Very Unlikely'],
    quality: ['Excellent', 'Good', 'Average', 'Poor', 'Very Poor'],
    boolean: ['Yes', 'No', 'Maybe'],
    gender: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
    age: ['Under 18', '18-24', '25-34', '35-44', '45-54', '55+'],
    education: ['High School', 'Bachelor\'s', 'Master\'s', 'PhD', 'Other']
  };
  
  // Determine which option set to use
  let optionSet = optionSets.agreement; // Default
  
  if (labelLower.includes('often') || labelLower.includes('frequency')) {
    optionSet = optionSets.frequency;
  } else if (labelLower.includes('agree') || labelLower.includes('opinion')) {
    optionSet = optionSets.agreement;
  } else if (labelLower.includes('satisf') || labelLower.includes('happy')) {
    optionSet = optionSets.satisfaction;
  } else if (labelLower.includes('priority') || labelLower.includes('important')) {
    optionSet = optionSets.priority;
  } else if (labelLower.includes('likely') || labelLower.includes('probability')) {
    optionSet = optionSets.likelihood;
  } else if (labelLower.includes('quality') || labelLower.includes('rate')) {
    optionSet = optionSets.quality;
  } else if (labelLower.includes('yes') || labelLower.includes('no')) {
    optionSet = optionSets.boolean;
  } else if (labelLower.includes('gender') || labelLower.includes('sex')) {
    optionSet = optionSets.gender;
  } else if (labelLower.includes('age')) {
    optionSet = optionSets.age;
  } else if (labelLower.includes('education') || labelLower.includes('degree')) {
    optionSet = optionSets.education;
  }
  
  // Custom options based on purpose
  if (purposeLower.includes('feedback')) {
    return ['User Interface', 'Features', 'Performance', 'Customer Support', 'Pricing'];
  } else if (purposeLower.includes('survey')) {
    return ['Social Media', 'Friends/Family', 'Advertisement', 'Search Engine', 'Other'];
  } else if (purposeLower.includes('employee')) {
    return ['Salary', 'Work Environment', 'Management', 'Career Growth', 'Work-Life Balance'];
  } else if (purposeLower.includes('event')) {
    return ['Networking', 'Learning', 'Entertainment', 'Food', 'Location'];
  } else if (purposeLower.includes('product')) {
    return ['Design', 'Functionality', 'Price', 'Quality', 'Customer Service'];
  }
  
  return optionSet;
}

// Helper: Get placeholder based on field type
function getPlaceholderForType(type) {
  const placeholders = {
    text: 'Please enter your response...',
    textarea: 'Please provide detailed feedback...',
    email: 'your.email@example.com',
    number: 'Enter a number...',
    date: 'Select a date',
    select: 'Choose an option...',
    radio: 'Select one option',
    checkbox: 'Select all that apply',
    rating: 'Rate from 1 to 5',
    scale: 'Select a value from 1 to 10'
  };
  
  return placeholders[type] || 'Enter your response...';
}

// Helper: Create smart suggestions with options
function createSmartSuggestionsWithOptions(purpose, count) {
  const purposeLower = purpose.toLowerCase();
  
  // Template based on purpose
  let templates = [];
  
  if (purposeLower.includes('feedback')) {
    templates = [
      {
        type: 'rating',
        label: 'Overall satisfaction with our service',
        placeholder: 'Rate from 1 (poor) to 5 (excellent)',
        required: true,
        min: 1,
        max: 5
      },
      {
        type: 'select',
        label: 'Which aspect needs most improvement?',
        placeholder: 'Choose an area',
        required: true,
        options: ['Website Interface', 'Product Quality', 'Customer Support', 'Delivery Speed', 'Pricing']
      },
      {
        type: 'checkbox',
        label: 'What features do you use most?',
        placeholder: 'Select all that apply',
        required: false,
        options: ['Mobile App', 'Web Dashboard', 'Email Reports', 'Analytics', 'Notifications']
      },
      {
        type: 'textarea',
        label: 'Specific suggestions for improvement',
        placeholder: 'Please provide detailed feedback...',
        required: false,
        rows: 4
      },
      {
        type: 'radio',
        label: 'Would you recommend us to others?',
        placeholder: 'Select one option',
        required: true,
        options: ['Definitely Yes', 'Probably Yes', 'Not Sure', 'Probably No', 'Definitely No']
      }
    ];
  } else if (purposeLower.includes('survey')) {
    templates = [
      {
        type: 'select',
        label: 'Age group',
        placeholder: 'Select your age range',
        required: true,
        options: ['Under 18', '18-24', '25-34', '35-44', '45-54', '55+']
      },
      {
        type: 'radio',
        label: 'Gender',
        placeholder: 'Select your gender',
        required: false,
        options: ['Male', 'Female', 'Non-binary', 'Prefer not to say']
      },
      {
        type: 'checkbox',
        label: 'Interests',
        placeholder: 'Select all your interests',
        required: false,
        options: ['Technology', 'Sports', 'Music', 'Reading', 'Travel', 'Cooking', 'Gaming']
      },
      {
        type: 'text',
        label: 'Occupation',
        placeholder: 'Enter your profession',
        required: false
      },
      {
        type: 'scale',
        label: 'How important is technology in your daily life?',
        placeholder: 'Scale from 1 (not important) to 10 (very important)',
        required: true,
        min: 1,
        max: 10,
        step: 1
      }
    ];
  } else if (purposeLower.includes('employee')) {
    templates = [
      {
        type: 'rating',
        label: 'Overall job satisfaction',
        placeholder: 'Rate from 1 (very dissatisfied) to 5 (very satisfied)',
        required: true,
        min: 1,
        max: 5
      },
      {
        type: 'select',
        label: 'Work-life balance',
        placeholder: 'How would you rate your work-life balance?',
        required: true,
        options: ['Excellent', 'Good', 'Average', 'Poor', 'Very Poor']
      },
      {
        type: 'checkbox',
        label: 'What benefits are most important to you?',
        placeholder: 'Select top 3 benefits',
        required: false,
        options: ['Health Insurance', 'Remote Work', 'Learning Budget', 'Bonuses', 'Paid Time Off', 'Retirement Plan']
      },
      {
        type: 'textarea',
        label: 'Suggestions for workplace improvement',
        placeholder: 'What can management do better?',
        required: false,
        rows: 3
      },
      {
        type: 'radio',
        label: 'Likelihood of staying with company for next 2 years',
        placeholder: 'Select your likelihood',
        required: true,
        options: ['Very Likely', 'Likely', 'Neutral', 'Unlikely', 'Very Unlikely']
      }
    ];
  } else {
    // Default template
    templates = [
      {
        type: 'text',
        label: `What is your main goal for "${purpose}"?`,
        placeholder: 'Please describe your primary objective...',
        required: true
      },
      {
        type: 'select',
        label: 'Priority level',
        placeholder: 'How urgent is this?',
        required: true,
        options: ['Very High', 'High', 'Medium', 'Low', 'Very Low']
      },
      {
        type: 'checkbox',
        label: 'Key requirements',
        placeholder: 'Select all that apply',
        required: false,
        options: ['Budget Friendly', 'Quick Delivery', 'High Quality', 'Easy to Use', 'Scalable']
      },
      {
        type: 'rating',
        label: 'Importance level',
        placeholder: 'Rate importance from 1 to 5',
        required: true,
        min: 1,
        max: 5
      },
      {
        type: 'textarea',
        label: 'Additional comments or requirements',
        placeholder: 'Any other important details...',
        required: false,
        rows: 3
      }
    ];
  }
  
  return templates.slice(0, count);
}

// Helper: Create suggestions from raw text
function createSuggestionsFromText(text, purpose, count) {
  const lines = text.split('\n').filter(line => line.trim().length > 10);
  const suggestions = [];
  
  const fieldTypes = [
    { type: 'text', hasOptions: false },
    { type: 'select', hasOptions: true },
    { type: 'radio', hasOptions: true },
    { type: 'checkbox', hasOptions: true },
    { type: 'rating', hasOptions: false },
    { type: 'textarea', hasOptions: false }
  ];
  
  for (let i = 0; i < Math.min(count, lines.length); i++) {
    const fieldType = fieldTypes[i % fieldTypes.length];
    const suggestion = {
      type: fieldType.type,
      label: lines[i].substring(0, 100), // Limit length
      placeholder: getPlaceholderForType(fieldType.type),
      required: i === 0
    };
    
    if (fieldType.hasOptions) {
      suggestion.options = generateOptionsForType(fieldType.type, purpose, suggestion.label);
    }
    
    if (fieldType.type === 'rating') {
      suggestion.min = 1;
      suggestion.max = 5;
    }
    
    suggestions.push(suggestion);
  }
  
  return suggestions;
}

// Helper: Create simple suggestions from AI response
function createSimpleSuggestions(text, purpose, count) {
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  const suggestions = [];
  
  const fieldTypes = ['text', 'textarea', 'select', 'radio', 'rating'];
  
  for (let i = 0; i < Math.min(count, lines.length); i++) {
    suggestions.push({
      type: fieldTypes[i % fieldTypes.length],
      label: lines[i] || `Question about ${purpose} ${i + 1}`,
      placeholder: 'Please provide your response...',
      required: i === 0 // First question is required
    });
  }
  
  return suggestions;
}

// Helper: Format suggestions properly
function formatSuggestions(suggestions, count) {
  if (!Array.isArray(suggestions)) {
    suggestions = [suggestions];
  }
  
  const fieldTypes = ['text', 'textarea', 'select', 'radio', 'checkbox', 'rating', 'scale', 'email', 'number', 'date'];
  
  return suggestions.slice(0, count).map((suggestion, index) => {
    const type = fieldTypes.includes(suggestion.type) ? suggestion.type : fieldTypes[index % fieldTypes.length];
    
    return {
      type: type,
      label: suggestion.label || suggestion.question || `Question ${index + 1}`,
      placeholder: suggestion.placeholder || 'Enter your response...',
      required: typeof suggestion.required === 'boolean' ? suggestion.required : (index === 0),
      options: suggestion.options || (['select', 'radio', 'checkbox'].includes(type) ? ['Option 1', 'Option 2', 'Option 3'] : []),
      rows: type === 'textarea' ? 3 : undefined
    };
  });
}

// Helper: Create smart fallback suggestions
function createSmartFallbackSuggestions(purpose, count) {
  const purposeLower = purpose.toLowerCase();
  const suggestions = [];
  
  // Map purpose to relevant questions
  const questionTemplates = {
    feedback: [
      { type: 'rating', label: 'Overall satisfaction', min: 1, max: 5 },
      { type: 'textarea', label: 'What did you like most?' },
      { type: 'textarea', label: 'What could be improved?' },
      { type: 'radio', label: 'Would you recommend this?', options: ['Yes', 'No', 'Maybe'] }
    ],
    survey: [
      { type: 'text', label: 'What is your age?', placeholder: 'Enter age' },
      { type: 'select', label: 'Gender', options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
      { type: 'checkbox', label: 'Interests', options: ['Technology', 'Sports', 'Music', 'Reading', 'Travel'] }
    ],
    registration: [
      { type: 'text', label: 'Full Name', required: true },
      { type: 'email', label: 'Email Address', required: true },
      { type: 'text', label: 'Phone Number', placeholder: '+1 (555) 123-4567' }
    ],
    employee: [
      { type: 'rating', label: 'Job satisfaction', min: 1, max: 5 },
      { type: 'textarea', label: 'Feedback for management' },
      { type: 'select', label: 'Work environment', options: ['Excellent', 'Good', 'Average', 'Poor'] }
    ],
    customer: [
      { type: 'rating', label: 'Product satisfaction', min: 1, max: 5 },
      { type: 'textarea', label: 'What features do you like?' },
      { type: 'text', label: 'How can we improve?' }
    ],
    event: [
      { type: 'text', label: 'Name', required: true },
      { type: 'email', label: 'Email', required: true },
      { type: 'select', label: 'Attending?', options: ['Yes', 'No', 'Maybe'] }
    ]
  };
  
  // Find matching template or use default
  let template = questionTemplates.feedback;
  for (const [key, questions] of Object.entries(questionTemplates)) {
    if (purposeLower.includes(key)) {
      template = questions;
      break;
    }
  }
  
  // Generate suggestions
  for (let i = 0; i < Math.min(count, template.length); i++) {
    suggestions.push({
      type: template[i].type,
      label: template[i].label,
      placeholder: 'Please provide your response...',
      required: i === 0,
      options: template[i].options || [],
      min: template[i].min,
      max: template[i].max
    });
  }
  
  return suggestions;
}

// Get form responses
router.get('/:id/responses', async (req, res) => {
  try {
    const responses = await Response.find({ formId: req.params.id });
    res.json(responses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;