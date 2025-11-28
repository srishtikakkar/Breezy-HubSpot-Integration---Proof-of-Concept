require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// HubSpot API configuration
const HUBSPOT_API_BASE = 'https://api.hubapi.com';
const HUBSPOT_TOKEN = process.env.HUBSPOT_ACCESS_TOKEN;

// Validate token on startup
if (!HUBSPOT_TOKEN) {
  console.error('❌ ERROR: HUBSPOT_ACCESS_TOKEN not found in .env file');
  console.error('Please create a .env file and add your HubSpot Private App token');
  process.exit(1);
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'Server is running', 
    timestamp: new Date().toISOString() 
  });
});

// GET endpoint - Fetch contacts from HubSpot
app.get('/api/contacts', async (req, res) => {
  try {
    const response = await axios.get(
      `${HUBSPOT_API_BASE}/crm/v3/objects/contacts`,
      {
        headers: {
          'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
          'Content-Type': 'application/json'
        },
        params: {
          limit: 50,
          properties: 'firstname,lastname,email,phone,address,thermostat_count,trial_status,trial_end_date,createdate,lifecyclestage'
        }
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching contacts:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch contacts',
      details: error.response?.data || error.message
    });
  }
});

// POST endpoint - Process thermostat purchase (creates/updates contact + hardware deal + activates trial)
app.post('/api/purchase', async (req, res) => {
  try {
    const { contactProperties } = req.body;
    
    console.log('\n=== Processing Thermostat Purchase ===');
    console.log('Contact data:', contactProperties);
    
    let contactId;
    let isNewContact = false;
    
    // Step 1: Search for existing contact by email
    console.log('Step 1: Searching for existing contact...');
    const searchResponse = await axios.post(
      `${HUBSPOT_API_BASE}/crm/v3/objects/contacts/search`,
      {
        filterGroups: [{
          filters: [{
            propertyName: 'email',
            operator: 'EQ',
            value: contactProperties.email
          }]
        }],
        properties: ['firstname', 'lastname', 'email', 'thermostat_count']
      },
      {
        headers: {
          'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (searchResponse.data.results.length > 0) {
      // Contact exists - update it
      contactId = searchResponse.data.results[0].id;
      const existingThermostatCount = parseInt(searchResponse.data.results[0].properties.thermostat_count || '0');
      
      console.log(`Found existing contact: ${contactId}`);
      console.log(`Current thermostat count: ${existingThermostatCount}`);
      
      // Update contact with incremented thermostat count
      await axios.patch(
        `${HUBSPOT_API_BASE}/crm/v3/objects/contacts/${contactId}`,
        { 
          properties: {
            ...contactProperties,
            thermostat_count: existingThermostatCount + 1
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Updated existing contact');
    } else {
      // Contact doesn't exist - create new one with trial activation
      console.log('No existing contact found, creating new one...');
      isNewContact = true;
      
      const trialEndDate = new Date();
      trialEndDate.setDate(trialEndDate.getDate() + 30);
      
      const createResponse = await axios.post(
        `${HUBSPOT_API_BASE}/crm/v3/objects/contacts`,
        { 
          properties: {
            ...contactProperties,
            thermostat_count: 1,
            trial_status: 'active',
            trial_end_date: trialEndDate.toISOString().split('T')[0],
            lifecyclestage: 'customer'  // Set lifecycle stage to customer
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      contactId = createResponse.data.id;
      console.log(`Created new contact: ${contactId}`);
      console.log(`Trial activated until: ${trialEndDate.toISOString().split('T')[0]}`);
      console.log(`Lifecycle stage set to: customer`);
    }
    
    // Step 2: Create hardware purchase deal
    console.log('Step 2: Creating hardware purchase deal...');
    const dealResponse = await axios.post(
      `${HUBSPOT_API_BASE}/crm/v3/objects/deals`,
      {
        properties: {
          dealname: 'Breezy Smart Thermostat Purchase',
          amount: '299',
          dealstage: 'closedwon',
          closedate: new Date().toISOString().split('T')[0],
          pipeline: 'default'
        },
        associations: [{
          to: { id: contactId },
          types: [{
            associationCategory: "HUBSPOT_DEFINED",
            associationTypeId: 3 // Deal to Contact association
          }]
        }]
      },
      {
        headers: {
          'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log(`Hardware deal created: ${dealResponse.data.id}`);
    console.log('=== Purchase Processing Complete ===\n');
    
    res.json({
      success: true,
      contactId: contactId,
      hardwareDealId: dealResponse.data.id,
      isNewContact: isNewContact,
      message: isNewContact 
        ? 'Thermostat purchased! Account created and 30-day trial activated.' 
        : 'Thermostat purchased! Added to existing account.'
    });
    
  } catch (error) {
    console.error('Error processing purchase:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to process purchase',
      details: error.response?.data || error.message
    });
  }
});

// POST endpoint - Create new contact (legacy endpoint, kept for compatibility)
app.post('/api/contacts', async (req, res) => {
  try {
    const response = await axios.post(
      `${HUBSPOT_API_BASE}/crm/v3/objects/contacts`,
      {
        properties: req.body.properties
      },
      {
        headers: {
          'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Error creating contact:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to create contact',
      details: error.response?.data || error.message
    });
  }
});

// GET endpoint - Fetch all deals from HubSpot
app.get('/api/deals', async (req, res) => {
  try {
    const response = await axios.get(
      `${HUBSPOT_API_BASE}/crm/v3/objects/deals`,
      {
        headers: {
          'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
          'Content-Type': 'application/json'
        },
        params: {
          limit: 50,
          properties: 'dealname,amount,dealstage,closedate,pipeline'
        }
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching deals:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch deals',
      details: error.response?.data || error.message
    });
  }
});

// POST endpoint - Create new deal and associate to contact
app.post('/api/deals', async (req, res) => {
  try {
    const { dealProperties, contactId } = req.body;
    
    // Create the deal with association to contact
    const dealResponse = await axios.post(
      `${HUBSPOT_API_BASE}/crm/v3/objects/deals`,
      {
        properties: dealProperties,
        associations: contactId ? [{
          to: { id: contactId },
          types: [{
            associationCategory: "HUBSPOT_DEFINED",
            associationTypeId: 3 // Deal to Contact association
          }]
        }] : []
      },
      {
        headers: {
          'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    res.json(dealResponse.data);
  } catch (error) {
    console.error('Error creating deal:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to create deal',
      details: error.response?.data || error.message
    });
  }
});

// GET endpoint - Fetch deals associated with a specific contact
app.get('/api/contacts/:contactId/deals', async (req, res) => {
  try {
    const { contactId } = req.params;
    
    // First, get the deal associations for this contact
    const associationsResponse = await axios.get(
      `${HUBSPOT_API_BASE}/crm/v3/objects/contacts/${contactId}/associations/deals`,
      {
        headers: {
          'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    // If there are associated deals, fetch their full details
    if (associationsResponse.data.results && associationsResponse.data.results.length > 0) {
      const dealIds = associationsResponse.data.results.map(r => r.id);
      
      const dealsResponse = await axios.post(
        `${HUBSPOT_API_BASE}/crm/v3/objects/deals/batch/read`,
        {
          inputs: dealIds.map(id => ({ id })),
          properties: ['dealname', 'amount', 'dealstage', 'closedate', 'pipeline', 'createdate']
        },
        {
          headers: {
            'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      res.json(dealsResponse.data);
    } else {
      res.json({ results: [] });
    }
  } catch (error) {
    console.error('Error fetching deals for contact:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch deals for contact',
      details: error.response?.data || error.message
    });
  }
});

// AI Insights endpoint
app.post('/api/ai-insights', async (req, res) => {
    try {
        const { customers, totalCustomers, totalDeals } = req.body;
        
        const Anthropic = require('@anthropic-ai/sdk');
        const anthropic = new Anthropic({
            apiKey: process.env.ANTHROPIC_API_KEY,
        });
        
        const prompt = `You are a marketing analyst for Breezy, a smart thermostat company.

Customer Data Summary:
- Total Customers: ${totalCustomers}
- Total Premium Subscriptions: ${totalDeals}
- Conversion Rate: ${totalCustomers > 0 ? ((totalDeals/totalCustomers) * 100).toFixed(1) : 0}%

Customer Details:
${JSON.stringify(customers, null, 2)}

Generate 3-5 actionable marketing insights based on this data. Focus on:
1. Conversion opportunities
2. At-risk trial customers
3. Expansion opportunities
4. Personalized outreach suggestions

Keep it concise and business-focused.`;

        const message = await anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            messages: [{
                role: 'user',
                content: prompt
            }]
        });
        
        res.json({
            success: true,
            insights: message.content[0].text
        });
    } catch (error) {
        console.error('AI Insights error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate AI insights',
            error: error.message
        });
    }
});

// Start server
const server = app.listen(PORT, () => {
  console.log('\n✅ Server running successfully!');
  console.log(`🌐 API available at: http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
  console.log(`📁 Static files served from: /public`);
  console.log('\n💡 Key Endpoints:');
  console.log('   POST /api/purchase - Process thermostat purchase');
  console.log('   POST /api/deals - Create subscription deal');
  console.log('   GET  /api/contacts - Fetch all contacts');
  console.log('\n🛑 To stop server: Press Ctrl+C\n');
});

// Graceful shutdown handling
const gracefulShutdown = (signal) => {
  console.log(`\n⚠️  Received ${signal}, closing server gracefully...`);
  
  server.close(() => {
    console.log('✅ Server closed successfully');
    console.log('👋 Goodbye!\n');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('❌ Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('UNHANDLED_REJECTION');
});