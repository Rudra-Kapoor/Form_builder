const express = require('express');
const router = express.Router();
const Response = require('../models/Response');
const Form = require('../models/Form');

// Submit response
router.post('/', async (req, res) => {
  try {
    const { formId, answers, metadata } = req.body;
    
    // Validate form exists
    const form = await Form.findById(formId);
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }
    
    // Validate required fields
    const requiredFields = form.fields.filter(f => f.required);
    const missingFields = requiredFields.filter(f => 
      !answers.find(a => a.fieldId === f.id)
    );
    
    if (missingFields.length > 0) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        fields: missingFields.map(f => f.label)
      });
    }
    
    const response = new Response({
      formId,
      answers,
      metadata: metadata || {}
    });
    
    await response.save();
    res.status(201).json(response);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get response analytics
router.get('/analytics/:formId', async (req, res) => {
  try {
    const form = await Form.findById(req.params.formId);
    const responses = await Response.find({ formId: req.params.formId });
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }
    
    const analytics = {
      totalResponses: responses.length,
      averageCompletionTime: 0,
      fieldAnalytics: {},
      dailySubmissions: {}
    };
    
    // Calculate completion time
    const times = responses.map(r => r.metadata?.duration).filter(Boolean);
    if (times.length > 0) {
      analytics.averageCompletionTime = times.reduce((a, b) => a + b, 0) / times.length;
    }
    
    // Group by day
    responses.forEach(response => {
      const date = response.submittedAt.toISOString().split('T')[0];
      analytics.dailySubmissions[date] = (analytics.dailySubmissions[date] || 0) + 1;
    });
    
    // Analyze each field
    form.fields.forEach(field => {
      const fieldResponses = responses
        .map(r => r.answers.find(a => a.fieldId === field.id))
        .filter(Boolean);
      
      if (fieldResponses.length === 0) return;
      
      switch(field.type) {
        case 'text':
        case 'textarea':
        case 'email':
          analytics.fieldAnalytics[field.id] = {
            type: field.type,
            label: field.label,
            totalAnswers: fieldResponses.length,
            sampleAnswers: fieldResponses.slice(0, 5).map(r => r.value)
          };
          break;
          
        case 'number':
          const numbers = fieldResponses.map(r => parseFloat(r.value)).filter(n => !isNaN(n));
          analytics.fieldAnalytics[field.id] = {
            type: field.type,
            label: field.label,
            totalAnswers: numbers.length,
            average: numbers.length > 0 ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0,
            min: numbers.length > 0 ? Math.min(...numbers) : null,
            max: numbers.length > 0 ? Math.max(...numbers) : null
          };
          break;
          
        case 'select':
        case 'radio':
        case 'checkbox':
          const optionsCount = {};
          fieldResponses.forEach(r => {
            if (Array.isArray(r.value)) {
              r.value.forEach(v => {
                optionsCount[v] = (optionsCount[v] || 0) + 1;
              });
            } else {
              optionsCount[r.value] = (optionsCount[r.value] || 0) + 1;
            }
          });
          
          analytics.fieldAnalytics[field.id] = {
            type: field.type,
            label: field.label,
            totalAnswers: fieldResponses.length,
            options: Object.keys(optionsCount).map(option => ({
              option,
              count: optionsCount[option],
              percentage: (optionsCount[option] / fieldResponses.length * 100).toFixed(1)
            }))
          };
          break;
          
        case 'rating':
        case 'scale':
          const ratings = fieldResponses.map(r => parseInt(r.value)).filter(n => !isNaN(n));
          analytics.fieldAnalytics[field.id] = {
            type: field.type,
            label: field.label,
            totalAnswers: ratings.length,
            average: ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
            distribution: Array.from({ length: field.max || 5 }, (_, i) => ({
              value: i + 1,
              count: ratings.filter(r => r === i + 1).length
            }))
          };
          break;
      }
    });
    
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;