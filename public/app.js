// API Base URL
const API_BASE = 'http://localhost:3001/api';

// State management
let contacts = [];
let selectedContactDeals = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('App.js loaded successfully!');
    loadContacts();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    const contactForm = document.getElementById('createContactForm');
    const dealForm = document.getElementById('createDealForm');
    const contactSelect = document.getElementById('contactSelect');
    
    if (contactForm) {
        contactForm.addEventListener('submit', processPurchase);
    }
    
    if (dealForm) {
        dealForm.addEventListener('submit', createDeal);
    }
    
    if (contactSelect) {
        contactSelect.addEventListener('change', loadContactDeals);
    }
}

// Load contacts from HubSpot
async function loadContacts() {
    const loadingDiv = document.getElementById('contactsLoading');
    const tableDiv = document.getElementById('contactsTable');
    const messageDiv = document.getElementById('contactsMessage');
    
    console.log('Loading contacts...');
    loadingDiv.style.display = 'block';
    messageDiv.innerHTML = '';
    
    try {
        const response = await fetch(`${API_BASE}/contacts`);
        const data = await response.json();
        
        console.log('API response:', data);
        loadingDiv.style.display = 'none';
        
        if (response.ok) {
            contacts = data.results || [];
            console.log('Loaded', contacts.length, 'contacts');
            renderContactsTable(contacts);
            populateContactSelect(contacts);
        } else {
            showMessage(messageDiv, `Error loading contacts: ${data.error || data.message}`, 'error');
        }
    } catch (error) {
        console.error('Error loading contacts:', error);
        loadingDiv.style.display = 'none';
        showMessage(messageDiv, `Failed to load contacts: ${error.message}`, 'error');
    }
}

// Render contacts table with enhanced trial information
function renderContactsTable(contacts) {
    const tableDiv = document.getElementById('contactsTable');
    
    if (contacts.length === 0) {
        tableDiv.innerHTML = '<p style="color: #7c98b6; text-align: center; padding: 24px;">No customers synced yet. Create your first customer above!</p>';
        return;
    }
    
    const html = `
        <table>
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Thermostats</th>
                    <th>Purchase Date</th>
                    <th>Trial Status</th>
                    <th>Trial End Date</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${contacts.map(contact => {
                    const purchaseDate = contact.properties.createdate 
                        ? new Date(contact.properties.createdate).toLocaleDateString()
                        : '-';
                    
                    const trialEndDate = contact.properties.trial_end_date 
                        ? new Date(contact.properties.trial_end_date).toLocaleDateString()
                        : '-';
                    
                    const trialStatus = contact.properties.trial_status || 'none';
                    
                    // Calculate days remaining
                    let daysRemaining = '';
                    if (contact.properties.trial_end_date && trialStatus === 'active') {
                        const endDate = new Date(contact.properties.trial_end_date);
                        const today = new Date();
                        const diffTime = endDate - today;
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        
                        if (diffDays > 0) {
                            daysRemaining = ` (${diffDays} days left)`;
                        } else if (diffDays === 0) {
                            daysRemaining = ' (expires today!)';
                        } else {
                            daysRemaining = ' (expired)';
                        }
                    }
                    
                    return `
                        <tr>
                            <td style="font-weight: 500;">${contact.properties.firstname || '-'} ${contact.properties.lastname || '-'}</td>
                            <td>${contact.properties.email || '-'}</td>
                            <td>${contact.properties.phone || '-'}</td>
                            <td style="text-align: center; font-weight: bold; color: #ff7a59;">${contact.properties.thermostat_count || '0'}</td>
                            <td>${purchaseDate}</td>
                            <td>
                                <span style="
                                    padding: 4px 8px; 
                                    border-radius: 4px; 
                                    font-size: 12px;
                                    font-weight: 500;
                                    background: ${trialStatus === 'active' ? '#d4edda' : trialStatus === 'expired' ? '#f8d7da' : '#e2e3e5'};
                                    color: ${trialStatus === 'active' ? '#155724' : trialStatus === 'expired' ? '#721c24' : '#383d41'};
                                ">
                                    ${trialStatus}${daysRemaining}
                                </span>
                            </td>
                            <td>${trialEndDate}</td>
                            <td>
                                <button onclick="viewContactPurchaseHistory('${contact.id}')" style="padding: 6px 12px; font-size: 12px;">
                                    View Deals
                                </button>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    
    tableDiv.innerHTML = html;
    console.log('Table rendered with', contacts.length, 'contacts');
}

// Populate contact select dropdown
function populateContactSelect(contacts) {
    const select = document.getElementById('contactSelect');
    
    select.innerHTML = '<option value="">-- Choose a customer --</option>';
    contacts.forEach(contact => {
        const option = document.createElement('option');
        option.value = contact.id;
        option.textContent = `${contact.properties.firstname} ${contact.properties.lastname} (${contact.properties.email})`;
        select.appendChild(option);
    });
    
    console.log('Dropdown populated with', contacts.length, 'contacts');
}

// Process thermostat purchase (creates contact + hardware deal + activates trial)
async function processPurchase(e) {
    e.preventDefault();
    
    console.log('Processing thermostat purchase...');
    
    const btn = document.getElementById('createContactBtn');
    const messageDiv = document.getElementById('createContactMessage');
    const form = e.target;
    
    const contactData = {
        contactProperties: {
            firstname: document.getElementById('firstname').value,
            lastname: document.getElementById('lastname').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value || '',
            address: document.getElementById('address').value || '',
        }
    };
    
    console.log('Purchase data:', contactData);
    
    btn.disabled = true;
    btn.textContent = 'Processing Purchase...';
    messageDiv.innerHTML = '';
    
    try {
        const response = await fetch(`${API_BASE}/purchase`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(contactData)
        });
        
        const data = await response.json();
        console.log('Purchase response:', data);
        
        if (response.ok) {
            const message = data.isNewContact 
                ? '✅ Purchase successful! Thermostat ($299) recorded. 30-day trial activated!' 
                : `✅ Purchase successful! Thermostat ($299) added to existing account.`;
            
            showMessage(messageDiv, message, 'success');
            form.reset();
            
            // Refresh contacts list after a short delay
            setTimeout(() => {
                loadContacts();
            }, 1000);
        } else {
            showMessage(messageDiv, `Error: ${data.error || data.message}`, 'error');
        }
    } catch (error) {
        console.error('Error processing purchase:', error);
        showMessage(messageDiv, `Failed to process purchase: ${error.message}`, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Sync Customer to HubSpot';
    }
}

// Create deal (for subscription conversions)
async function createDeal(e) {
    e.preventDefault();
    
    console.log('Creating subscription deal...');
    
    const btn = document.getElementById('createDealBtn');
    const messageDiv = document.getElementById('createDealMessage');
    const form = e.target;
    
    const contactId = document.getElementById('contactSelect').value;
    const dealname = document.getElementById('dealname').value;
    const amount = document.getElementById('amount').value;
    
    if (!contactId) {
        showMessage(messageDiv, 'Please select a customer', 'error');
        return;
    }
    
    const dealData = {
        dealProperties: {
            dealname: dealname,
            amount: amount,
            dealstage: 'closedwon'
        },
        contactId: contactId
    };
    
    console.log('Deal data:', dealData);
    
    btn.disabled = true;
    btn.textContent = 'Creating Deal...';
    messageDiv.innerHTML = '';
    
    try {
        const response = await fetch(`${API_BASE}/deals`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(dealData)
        });
        
        const data = await response.json();
        console.log('Create deal response:', data);
        
        if (response.ok) {
            showMessage(messageDiv, '✅ Subscription deal created successfully!', 'success');
            
            // Load deals for this contact
            loadContactDeals();
        } else {
            showMessage(messageDiv, `Error: ${data.error || data.message}`, 'error');
        }
    } catch (error) {
        console.error('Error creating deal:', error);
        showMessage(messageDiv, `Failed to create deal: ${error.message}`, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Create Subscription Deal';
    }
}

// Load deals for selected contact
async function loadContactDeals() {
    const contactId = document.getElementById('contactSelect').value;
    const dealsSection = document.getElementById('dealsSection');
    const dealsTableDiv = document.getElementById('dealsTable');
    
    console.log('Loading deals for contact:', contactId);
    
    if (!contactId) {
        dealsSection.style.display = 'none';
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/contacts/${contactId}/deals`);
        const data = await response.json();
        
        console.log('Deals response:', data);
        
        if (response.ok) {
            selectedContactDeals = data.results || [];
            console.log('Loaded', selectedContactDeals.length, 'deals');
            
            if (selectedContactDeals.length > 0) {
                dealsSection.style.display = 'block';
                renderDealsTable(selectedContactDeals);
            } else {
                dealsSection.style.display = 'block';
                dealsTableDiv.innerHTML = '<p style="color: #7c98b6;">No deals found for this customer.</p>';
            }
        }
    } catch (error) {
        console.error('Error loading deals:', error);
    }
}

// Render deals table
function renderDealsTable(deals) {
    const tableDiv = document.getElementById('dealsTable');
    
    const html = `
        <table>
            <thead>
                <tr>
                    <th>Deal Type</th>
                    <th>Deal Name</th>
                    <th>Amount</th>
                    <th>Stage</th>
                    <th>Created Date</th>
                </tr>
            </thead>
            <tbody>
                ${deals.map(deal => {
                    const isHardware = deal.properties.dealname?.includes('Thermostat');
                    const dealType = isHardware ? '🌡️ Hardware' : '💎 Subscription';
                    
                    return `
                        <tr>
                            <td style="font-weight: 500;">${dealType}</td>
                            <td>${deal.properties.dealname || '-'}</td>
                            <td style="font-weight: 600; color: #28a745;">$${deal.properties.amount || '0'}</td>
                            <td><span style="color: #28a745; font-weight: 600;">✓ ${deal.properties.dealstage || '-'}</span></td>
                            <td>${deal.properties.createdate ? new Date(deal.properties.createdate).toLocaleDateString() : '-'}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    
    tableDiv.innerHTML = html;
    console.log('Deals table rendered with', deals.length, 'deals');
}

// View contact purchase history (renamed from viewContactDetails)
function viewContactPurchaseHistory(contactId) {
    console.log('Viewing purchase history for contact:', contactId);
    document.getElementById('contactSelect').value = contactId;
    loadContactDeals();
    document.getElementById('dealsSection').scrollIntoView({ behavior: 'smooth' });
}

// Generate AI insights
async function generateAIInsights() {
    const btn = document.getElementById('generateInsightsBtn');
    const messageDiv = document.getElementById('aiMessage');
    const insightsDiv = document.getElementById('aiInsights');
    
    console.log('Generating AI insights...');
    
    if (contacts.length === 0) {
        showMessage(messageDiv, 'No customer data available. Please sync some customers first.', 'error');
        return;
    }
    
    btn.disabled = true;
    btn.textContent = 'Generating Insights...';
    messageDiv.innerHTML = '';
    insightsDiv.style.display = 'none';
    
    try {
        const customerSummary = contacts.map(c => ({
            name: `${c.properties.firstname} ${c.properties.lastname}`,
            email: c.properties.email,
            thermostatCount: c.properties.thermostat_count || 0,
            trialStatus: c.properties.trial_status || 'none'
        }));
        
        console.log('Sending to AI:', customerSummary);
        
        const response = await fetch(`${API_BASE}/ai-insights`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                customers: customerSummary,
                totalCustomers: contacts.length,
                totalDeals: selectedContactDeals.length
            })
        });
        
        const data = await response.json();
        console.log('AI response:', data);
        
        if (response.ok) {
            insightsDiv.style.display = 'block';
            insightsDiv.className = 'ai-insights';
            insightsDiv.innerHTML = `
                <h3>🤖 AI-Generated Insights</h3>
                <div style="color: #33475b; line-height: 1.6; white-space: pre-wrap;">
                    ${data.insights || 'No insights generated'}
                </div>
            `;
        } else {
            showMessage(messageDiv, `Error: ${data.message || 'Unknown error'}`, 'error');
        }
    } catch (error) {
        console.error('Error generating AI insights:', error);
        showMessage(messageDiv, `Failed to generate insights: ${error.message}`, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Generate AI Insights from Customer Data';
    }
}

// Helper function to show messages
function showMessage(element, message, type) {
    element.innerHTML = `<div class="message ${type}">${message}</div>`;
    console.log(`Message (${type}):`, message);
    
    if (type === 'success') {
        setTimeout(() => {
            element.innerHTML = '';
        }, 5000);
    }
}