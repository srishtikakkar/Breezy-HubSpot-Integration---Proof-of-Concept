# **Breezy HubSpot Integration \- Proof of Concept**

A technical demonstration of how Breezy's smart thermostat platform integrates with HubSpot to sync customer data, track hardware purchases, manage subscription conversions, and leverage AI for customer insights.

**Candidate:** Srishti Kakkar  
 **Role:** Solutions Architect  
 **Date:** November 2025

---

## **Project Overview**

This POC demonstrates three key integration patterns for Breezy, a smart home technology company:

1. **Thermostat Purchase & Trial Activation**: Syncs customer data and activates 30-day Premium trial  
2. **Subscription Tracking**: Tracks Premium subscription conversions as deals in HubSpot  
3. **AI-Powered Insights**: Uses Anthropic's Claude to generate intelligent customer insights

---

## **Quick Start**

### **Prerequisites**

* Node.js (v14+)  
* Free HubSpot account  
* Anthropic API key (optional, for AI features)

### **Installation**

\# 1\. Clone repository  
git clone \[your-repo-url\]  
cd hs-solution-architect-tech-assignment

\# 2\. Install dependencies  
npm install

\# 3\. Configure environment variables  
cp .env.example .env  
\# Edit .env and add your HubSpot and Anthropic API keys

\# 4\. Start the server  
npm start

\# 5\. Open browser  
http://localhost:3001

### **HubSpot Setup**

1. Create a free account at https://app.hubspot.com/signup-hubspot/crm  
2. Navigate to Settings → Integrations → Legacy Apps  
3. Click "Create legacy app"  
4. Add required scopes:  
   * `crm.objects.contacts.read`  
   * `crm.objects.contacts.write`  
   * `crm.objects.deals.read`  
   * `crm.objects.deals.write`  
5. Copy access token to `.env` file

### **Create Custom Properties (Optional)**

For full functionality, create these custom properties in HubSpot:

**Contact Properties:**

* `thermostat_count` (number) \- Number of thermostats owned  
* `trial_status` (dropdown: active/expired/converted/cancelled)  
* `trial_end_date` (date) \- When 30-day trial expires

---

## **Testing the Integration**

### **Test Flow 1: Thermostat Purchase**

**Scenario:** New customer purchases a thermostat

1. Fill out "New Thermostat Purchase" form:

   * First Name: John  
   * Last Name: Doe  
   * Email: john.doe@example.com  
   * Phone: 555-1234  
2. Click "Sync Customer to HubSpot"

**Expected Results:**

* Contact created in HubSpot  
* Hardware deal created ($299)  
* 30-day trial activated  
* `thermostat_count` set to 1  
* `trial_status` set to "active"  
* Success message displayed  
* Contact appears in table

**Verify in HubSpot:**

* Go to Contacts → Contacts → Find John Doe  
* Check "Associated deals" → Should see "Breezy Smart Thermostat Purchase" ($299)  
* Check properties → trial\_status \= "active"

---

### **Test Flow 2: Repeat Purchase (Existing Customer)**

**Scenario:** Existing customer buys a second thermostat

1. Use the same email as before: john.doe@example.com  
2. Fill in form and submit

**Expected Results:**

* Contact information updated  
* New hardware deal created ($299)  
* `thermostat_count` incremented to 2  
* Success message: "Purchase successful\! Thermostat added to existing account."

**Demonstrates:**

* Duplicate email handling  
* Multiple purchases tracking  
* Contact upsert pattern

---

### **Test Flow 3: Subscription Conversion**

**Scenario:** Trial customer converts to paid Premium subscription

1. Scroll to "Track Premium Subscription Conversion"  
2. Select customer: John Doe  
3. Choose subscription type: Annual ($99/year)  
4. Click "Create Subscription Deal"

**Expected Results:**

* Deal created in HubSpot  
* Deal associated with contact  
* Deal appears in "Subscription History" table

**Verify in HubSpot:**

* Go to Sales → Deals  
* Find "Breezy Premium \- Annual Subscription"  
* Click deal → Check "Associated contacts" → Should show John Doe

---

### **Test Flow 4: AI Customer Insights**

**Prerequisites:** Anthropic API key configured

1. Ensure you have some customers synced  
2. Scroll to "AI-Powered Customer Insights"  
3. Click "Generate AI Insights from Customer Data"

**Expected Results:**

* AI analyzes customer data  
* Generates 3-5 actionable insights  
* Recommendations displayed

**Example Insights:**

* Conversion opportunity identification  
* At-risk trial customer detection  
* Expansion opportunity suggestions  
* Personalized outreach strategies

---

## **HubSpot Data Architecture**

This section designs how Breezy should structure their HubSpot instance to support their smart thermostat business model, including hardware sales, trial management, and subscription conversions.

### **Entity Relationship Diagram (ERD)**

┌─────────────────────────────────────────────────────────────────────┐  
│                            CONTACTS                                 │  
│              (Customers who purchased thermostats)                  │  
├─────────────────────────────────────────────────────────────────────┤  
│                                                                     │  
│  STANDARD PROPERTIES:                                               │  
│  • Email (unique identifier)                                        │  
│  • First Name, Last Name                                            │  
│  • Phone                                                            │  
│  • Address                                                          │  
│  • Create Date (auto-populated by HubSpot)                          │  
│  • Lifecycle Stage (HubSpot default property)                       │  
│                                                                     │  
│  CUSTOM PROPERTIES (Why we need them):                              │  
│                                                                     │  
│  thermostat\_count (Number)                                          │  
│    → Tracks total devices owned per customer                        │  
│    → Enables expansion targeting (1 device → offer 2nd room)        │  
│    → Increments with each hardware purchase                         │  
│    → Example: Customer buys thermostat 1 → count \= 1               │  
│               Same customer buys thermostat 2 → count \= 2           │  
│                                                                     │  
│  trial\_status (Dropdown)                                            │  
│    → Values: active | expired | converted | cancelled               │  
│    → Enables trial management workflows                             │  
│    → Set to "active" on hardware purchase                           │  
│    → Workflows can auto-update to "expired" after 30 days           │  
│    → Marketing can filter: "trial\_status \= expired" for conversion  │  
│      campaign targeting                                             │  
│                                                                     │  
│  trial\_end\_date (Date)                                              │  
│    → Calculated: purchase\_date \+ 30 days                            │  
│    → Triggers automated conversion campaigns                        │  
│    → Workflow example: Send email 7 days before trial\_end\_date     │  
│    → Enables reporting on trial expiration rates                    │  
│                                                                     │  
│  subscription\_status (Dropdown) \- Optional                          │  
│    → Values: none | trial | active | cancelled                      │  
│    → Overall subscription state (separate from trial)               │  
│    → Useful for quick filtering in lists and reports                │  
│                                                                     │  
│  lifetime\_value (Number) \- Optional                                 │  
│    → Sum of all hardware \+ subscription revenue                     │  
│    → Formula: (thermostat\_count × $299) \+ subscription\_revenue      │  
│    → Enables value-based segmentation                               │  
│    → Marketing can target high-LTV customers differently            │  
│                                                                     │  
│  LIFECYCLE STAGE: customer                                          │  
│    → Set automatically when thermostat purchased                    │  
│    → Enables HubSpot's native lifecycle reports                     │  
│    → Journey: visitor → lead → customer → evangelist                │  
│                                                                     │  
└─────────────────────────────────────────────────────────────────────┘  
                               │  
                               │  
                               │ ASSOCIATED WITH (one-to-many)  
                               │ One contact can have multiple deals  
                               │  
                               ▼  
┌─────────────────────────────────────────────────────────────────────┐  
│                             DEALS                                   │  
│                  (Hardware \+ Subscriptions)                         │  
├─────────────────────────────────────────────────────────────────────┤  
│                                                                     │  
│  DEAL TYPE 1: HARDWARE PURCHASES                                    │  
│  ─────────────────────────────────────────                          │  
│  Deal Name: "Breezy Smart Thermostat Purchase"                      │  
│  Amount: $299                                                       │  
│  Stage: closedwon                                                   │  
│  Pipeline: default (or "Hardware Sales")                            │  
│  Close Date: Date of purchase                                       │  
│                                                                     │  
│  Purpose:                                                           │  
│  • Tracks hardware revenue separately from subscriptions            │  
│  • Each thermostat purchase \= separate deal                         │  
│  • Supports multiple purchases per customer                         │  
│  • Example: Customer buys 3 thermostats \= 3 hardware deals          │  
│                                                                     │  
│  Why separate from subscriptions?                                   │  
│  • One-time revenue ($299) vs recurring revenue ($99/year)          │  
│  • Different sales motions                                          │  
│  • Different reporting needs (hardware sales vs ARR)                │  
│  • Clear revenue attribution                                        │  
│                                                                     │  
│  ─────────────────────────────────────────────────────────────      │  
│                                                                     │  
│  DEAL TYPE 2: PREMIUM SUBSCRIPTIONS                                 │  
│  ─────────────────────────────────────────────                      │  
│  Deal Name: "Breezy Premium \- Monthly" or "...Annual"               │  
│  Amount: $9.99 (monthly) or $99 (annual)                            │  
│  Stage: closedwon                                                   │  
│  Pipeline: "Subscription Lifecycle"                                 │  
│  Close Date: Date of conversion from trial                          │  
│                                                                     │  
│  Purpose:                                                           │  
│  • Tracks trial → paid conversions                                  │  
│  • Enables MRR/ARR calculations                                     │  
│  • Each subscription \= separate deal                                │  
│                                                                     │  
│  ─────────────────────────────────────────────────────────────      │  
│                                                                     │  
│  STANDARD DEAL PROPERTIES:                                          │  
│  • dealname                                                         │  
│  • amount                                                           │  
│  • dealstage                                                        │  
│  • closedate                                                        │  
│  • pipeline                                                         │  
│  • createdate (auto-populated)                                      │  
│                                                                     │  
│  CUSTOM DEAL PROPERTIES (Recommended):                              │  
│                                                                     │  
│  subscription\_type (Dropdown)                                       │  
│    → Values: monthly | annual                                       │  
│    → Enables filtering and reporting by subscription type           │  
│                                                                     │  
│  billing\_frequency (Dropdown)                                       │  
│    → Values: monthly | annual                                       │  
│    → For renewal workflow automation                                │  
│                                                                     │  
│  renewal\_date (Date)                                                │  
│    → When subscription renews                                       │  
│    → Triggers renewal reminder workflows                            │  
│    → Formula: closedate \+ 30 days (monthly) or \+365 days (annual)   │  
│                                                                     │  
│  mrr\_value (Number)                                                 │  
│    → Monthly Recurring Revenue                                      │  
│    → Monthly plan: $9.99 | Annual plan: $99/12 \= $8.25              │  
│    → Enables MRR dashboard reporting                                │  
│                                                                     │  
│  arr\_value (Number)                                                 │  
│    → Annual Recurring Revenue                                       │  
│    → Monthly plan: $9.99 × 12 \= $119.88 | Annual plan: $99          │  
│    → Enables ARR dashboard reporting                                │  
│                                                                     │  
│  churn\_risk\_score (Number: 0-100) \- Optional                        │  
│    → Predicted likelihood of cancellation                           │  
│    → Can be calculated using AI based on usage patterns             │  
│    → High scores trigger retention workflows                        │  
│                                                                     │  
│  trial\_converted\_date (Date) \- Optional                             │  
│    → Date customer converted from trial to paid                     │  
│    → Enables trial conversion time analysis                         │  
│    → Reporting: Average days from purchase to conversion            │  
│                                                                     │  
└─────────────────────────────────────────────────────────────────────┘  
                               │  
                               │  
                               │ OPTIONALLY ASSOCIATED WITH  
                               │  
                               ▼  
┌─────────────────────────────────────────────────────────────────────┐  
│                           PRODUCTS                                  │  
│                      (Optional Enhancement)                         │  
├─────────────────────────────────────────────────────────────────────┤  
│                                                                     │  
│  Product 1: Breezy Smart Thermostat                                 │  
│    Price: $299                                                      │  
│    SKU: BREEZY-THERMO-001                                           │  
│                                                                     │  
│  Product 2: Breezy Premium \- Monthly                                │  
│    Price: $9.99/month                                               │  
│    SKU: BREEZY-PREM-MONTH                                           │  
│                                                                     │  
│  Product 3: Breezy Premium \- Annual                                 │  
│    Price: $99/year                                                  │  
│    SKU: BREEZY-PREM-ANNUAL                                          │  
│                                                                     │  
│  Benefits:                                                          │  
│  • Link deals to specific products                                  │  
│  • Track which products convert best                                │  
│  • Enable product-specific campaigns                                │  
│  • Generate product performance reports                             │  
│                                                                     │  
└─────────────────────────────────────────────────────────────────────┘

---

### 

### **Deal Pipeline Architecture**

#### **Pipeline 1: "Hardware Sales" (Default Pipeline)**

**Purpose:** Track thermostat hardware purchases

**Stages:**

1. **Closed Won** \- Hardware purchased (all deals enter here)

**Why simple?**

* Hardware sales happen instantly via e-commerce  
* No opportunity stages needed  
* All hardware deals are "closed won" immediately

---

#### **Pipeline 2: "Subscription Lifecycle"**

**Purpose:** Track Premium subscription journey from trial to renewal

**Stages:**

1. **Trial Started**

   * Automation: Triggered when thermostat purchased  
   * Action: Send welcome email with trial activation  
   * Duration: Day 0  
2. **Trial Active**

   * Customer actively using Premium features  
   * Metric tracked: Feature adoption rate via API  
   * Duration: Days 1-22  
3. **Trial Ending Soon**

   * Automation: 7 days before trial\_end\_date  
   * Action: Send conversion offer email (20% off annual)  
   * Marketing task: Personal outreach for high-engagement users  
   * Duration: Days 23-29  
4. **Converted to Paid** (closedwon)

   * Successfully subscribed to Premium  
   * Automation: Update contact property `trial_status = "converted"`  
   * Automation: Set `subscription_status = "active"`  
   * Action: Send thank you \+ onboarding email  
5. **Renewal Due**

   * Automation: 7 days before `renewal_date`  
   * Action: Send renewal reminder  
   * If payment fails: Move to "Payment Issue" stage  
   * Duration: 7 days before renewal  
6. **Renewed** (closedwon)

   * Successful renewal  
   * Options:  
     * Create new deal for renewal (recommended for tracking)  
     * OR update existing deal with new close date  
   * Automation: Update `renewal_date` to next renewal  
7. **Cancelled** (closedlost)

   * Subscription ended  
   * Automation: Update `subscription_status = "cancelled"`  
   * Automation: Trigger win-back campaign (60 days later)  
   * Capture lost reason: Price, Features, Competitor, Other

---

### **Data Model Design Rationale**

#### **1\. Contacts as Primary Object**

**Decision:** Store customer data in Contacts (not Companies or Custom Objects)

**Rationale:**

* B2C business model (selling to individuals, not businesses)  
* Each customer creates their own account  
* Marketing campaigns target individuals  
* HubSpot's contact-based features (emails, workflows, lists) are optimized for this

**Alternative Considered:** Custom Object for "Customers"  
 **Why Rejected:** Adds unnecessary complexity; Contacts object has all needed features

---

#### **2\. Separate Hardware and Subscription Deals**

**Decision:** Create two deal types instead of one combined deal

**Rationale:**

* **Revenue Attribution:** Hardware \= one-time, Subscription \= recurring  
* **Different Sales Motions:** E-commerce (instant) vs Trial conversion (nurture)  
* **Reporting Clarity:** Hardware revenue vs ARR tracked separately  
* **Multiple Purchases:** Customer buying 3 thermostats \= 3 deals (clear history)

**Alternative Considered:** Single "Customer Purchase" deal with line items  
 **Why Rejected:**

* Harder to track repeat hardware purchases  
* Subscription renewals would require deal updates (messy history)  
* Reporting becomes complex (mixing one-time and recurring)

---

#### **3\. Trial Tracking via Contact Properties (Not Deals)**

**Decision:** Track trials using `trial_status` and `trial_end_date` on Contact

**Rationale:**

* **Trials aren't revenue:** No money exchanged, so shouldn't be deals  
* **Cleaner pipeline:** Keeps deal pipeline focused on actual sales  
* **HubSpot best practice:** Lifecycle stages handle trial phase  
* **Workflow-friendly:** Contact properties trigger automated emails easily

**Alternative Considered:** Create "Trial Deal" with $0 amount  
 **Why Rejected:**

* Clutters deal pipeline with non-revenue deals  
* HubSpot best practices discourage $0 deals  
* Makes reporting confusing (what's a "real" deal?)

**Example Workflow Using This Structure:**

Trigger: trial\_end\_date is 7 days from now  
Filter: trial\_status \= "active"  
Actions:  
  1\. Send email: "Your trial ends soon\! Convert now"  
  2\. Create task for sales rep: "Follow up with trial user"  
  3\. Add to list: "Trial Ending Soon"

---

#### **4\. Lifecycle Stage Integration**

**Decision:** Set `lifecyclestage = "customer"` on hardware purchase

**Rationale:**

* **Native HubSpot Feature:** Enables standard lifecycle reports  
* **Marketing Automation:** Can build workflows based on lifecycle progression  
* **Segmentation:** "All customers" \= lifecyclestage \= customer  
* **Future-Proof:** If Breezy adds lead generation, lifecycle stages already set up

**Customer Journey:**

Visitor (browses website)  
  ↓  
Lead (signs up for newsletter)  
  ↓  
Marketing Qualified Lead (downloads buying guide)  
  ↓  
Sales Qualified Lead (requests quote)  
  ↓  
Opportunity (adds to cart)  
  ↓  
CUSTOMER (purchases thermostat) ← We set this automatically  
  ↓  
Evangelist (refers friend, owns 3+ devices)

---

### **Duplicate Email Handling Strategy**

#### **The Problem**

**Scenario:** Customer purchases 2nd thermostat using same email

**What should happen?**

* Contact info updated (if address changed)  
* `thermostat_count` incremented (1 → 2\)  
* New hardware deal created ($299)  
* NO duplicate contact created

#### **The Solution: Search-Before-Create Pattern**

**Implementation in `/api/purchase` endpoint:**

// 1\. Search for existing contact by email  
const searchResponse \= await hubspot.crm.contacts.search({  
  filterGroups: \[{  
    filters: \[{ propertyName: 'email', operator: 'EQ', value: email }\]  
  }\]  
});

if (searchResponse.results.length \> 0\) {  
  // EXISTING CUSTOMER \- Update  
  const contactId \= searchResponse.results\[0\].id;  
  const currentCount \= searchResponse.results\[0\].properties.thermostat\_count || 0;  
    
  await hubspot.crm.contacts.update(contactId, {  
    properties: {  
      ...newData,  // Update any changed info (address, phone)  
      thermostat\_count: currentCount \+ 1  // Increment count  
    }  
  });  
    
  // Create new hardware deal  
  await createDeal({ amount: 299, contactId });  
    
} else {  
  // NEW CUSTOMER \- Create  
  const newContact \= await hubspot.crm.contacts.create({  
    properties: {  
      ...newData,  
      thermostat\_count: 1,  
      trial\_status: 'active',  
      trial\_end\_date: calculateTrialEnd(),  
      lifecyclestage: 'customer'  
    }  
  });  
    
  // Create hardware deal \+ activate trial  
  await createDeal({ amount: 299, contactId: newContact.id });  
}

**Why This Approach?**

* Prevents duplicate contacts (email \= unique identifier)  
* Maintains accurate purchase history (multiple deals)  
* Updates contact info if changed  
* Supports expansion revenue tracking

---

## **AI Feature: Customer Insights**

### **Implementation**

The POC uses Anthropic's Claude API to analyze customer data and generate actionable marketing insights.

**Code Example:**

const insights \= await anthropic.messages.create({  
    model: 'claude-sonnet-4-20250514',  
    max\_tokens: 1024,  
    messages: \[{  
        role: 'user',  
        content: \`Analyze customer data: ${JSON.stringify(customers)}  
          
        Generate insights on:  
        \- Conversion opportunities  
        \- At-risk trial customers  
        \- Expansion possibilities  
        \- Personalized outreach strategies\`  
    }\]  
});

### **Why AI vs Traditional Analytics?**

**AI Excels At:**

* Pattern recognition across multiple variables  
* Natural language insight generation  
* Context-aware recommendations  
* Identifying subtle churn signals  
* Personalized email subject line generation

**Traditional Analytics Better For:**

* Exact calculations (MRR, churn rate)  
* Deterministic rules (if trial\_end\_date \< today)  
* Compliance-required logic  
* Simple segmentation

**Example Insights Generated:**

*Based on 3 customers with 0% conversion:*

* "0% conversion rate indicates critical onboarding issue \- conduct exit interviews"  
* "Maria & Brian (HubSpot emails): Tech-savvy professionals \- focus on API integrations"  
* "Srishti: Consumer email \- emphasize ease of use and energy savings"  
* "With only 3 customers, implement white-glove personal outreach"

---

## **Technical Implementation**

### **Architecture**

┌─────────────────────────────────────────────────────────┐  
│                    Frontend (Browser)                   │  
│                   public/index.html                     │  
│                   public/app.js                         │  
├─────────────────────────────────────────────────────────┤  
│  • React-free vanilla JavaScript                       │  
│  • Form handling and validation                        │  
│  • API request orchestration                           │  
│  • Dynamic table rendering                             │  
└─────────────────────────────────────────────────────────┘  
                            │  
                            │ HTTP/REST  
                            ▼  
┌─────────────────────────────────────────────────────────┐  
│                Backend (Node.js \+ Express)              │  
│                      server.js                          │  
├─────────────────────────────────────────────────────────┤  
│  Key Endpoints:                                         │  
│  • POST /api/purchase                                   │  
│    → Process thermostat purchase                        │  
│    → Create/update contact                              │  
│    → Create hardware deal                               │  
│    → Activate trial                                     │  
│                                                         │  
│  • POST /api/deals                                      │  
│    → Create subscription deals                          │  
│                                                         │  
│  • GET /api/contacts                                    │  
│    → Fetch all contacts                                 │  
│                                                         │  
│  • GET /api/contacts/:id/deals                          │  
│    → Fetch deals for specific contact                   │  
│                                                         │  
│  • POST /api/ai-insights                                │  
│    → Generate AI-powered insights                       │  
└─────────────────────────────────────────────────────────┘  
                            │  
                            │ Authenticated API Calls  
                            ▼  
┌─────────────────────────────────────────────────────────┐  
│                   HubSpot CRM API                       │  
│                 api.hubapi.com                          │  
├─────────────────────────────────────────────────────────┤  
│  • POST /crm/v3/objects/contacts/search                 │  
│  • PATCH /crm/v3/objects/contacts/:id                   │  
│  • POST /crm/v3/objects/contacts                        │  
│  • POST /crm/v3/objects/deals                           │  
│  • GET /crm/v3/objects/contacts/:id/associations/deals  │  
└─────────────────────────────────────────────────────────┘

---

## **Production Enhancements**

### **What Would Change for Production?**

#### **1\. Error Handling & Resilience**

// Current: Basic error handling  
catch (error) {  
  res.status(500).json({ error: error.message });  
}

// Production: Comprehensive error handling  
catch (error) {  
  // Log to monitoring service (Datadog, Sentry)  
  logger.error('Purchase failed', { error, contactData, stack });  
    
  // Retry with exponential backoff  
  await retryWithBackoff(operation, { maxRetries: 3 });  
    
  // Queue for later if HubSpot unavailable  
  await deadLetterQueue.add(failedPurchase);  
    
  // Return user-friendly message  
  res.status(500).json({  
    error: 'We couldn't complete your purchase. Please try again.',  
    supportReference: errorId  
  });  
}

#### **2\. Webhooks for Real-Time Sync**

// Current: Manual form submission triggers sync  
// Production: Webhook listeners

app.post('/webhooks/order-complete', async (req, res) \=\> {  
  // Triggered by e-commerce platform  
  const { orderId, customerEmail, deviceSerial } \= req.body;  
    
  await processPurchase({  
    email: customerEmail,  
    deviceSerial,  
    source: 'e-commerce'  
  });  
});

#### **3\. Batch Operations**

// Current: One-at-a-time contact creation  
// Production: Batch import for data migration

app.post('/api/batch-import', async (req, res) \=\> {  
  const { contacts } \= req.body; // Array of 1000+ contacts  
    
  // HubSpot batch API (100 contacts per request)  
  const batches \= chunk(contacts, 100);  
    
  for (const batch of batches) {  
    await hubspot.crm.contacts.batchApi.create({  
      inputs: batch  
    });  
  }  
});

#### **4\. Security Enhancements**

* Rate limiting (100 requests/hour per IP)  
* API key rotation policy  
* Input sanitization (prevent injection)  
* CORS whitelist configuration  
* Request signature verification for webhooks

#### **5\. Monitoring & Observability**

// Track key metrics  
metrics.increment('purchase.success');  
metrics.timing('hubspot.api.latency', duration);  
metrics.gauge('trial.conversion\_rate', rate);

// Alerting  
if (errorRate \> 5%) {  
  alert.page('oncall-engineer', 'High purchase error rate');  
}

---

## **Design Decisions**

### **Technical Choices**

**Express.js Backend**

* Lightweight and fast for POC  
* Large ecosystem of middleware  
* Easy HubSpot API integration  
* Simple deployment

**Vanilla JavaScript Frontend**

* No framework overhead  
* Faster development for simple POC  
* Easy for any team to modify  
* Would use React/Vue for production (state management)

**Anthropic Claude API**

* Superior reasoning for business insights  
* High-quality, consistent outputs  
* Strong context understanding  
* Requires API credits (OpenAI alternative available)

### **Assumptions Made**

1. **Email as Unique Identifier**: Assumed one email \= one customer  
2. **Trial Auto-Activation**: Trial starts immediately upon purchase  
3. **Deal Per Purchase**: Each thermostat creates a separate deal  
4. **B2C Focus Only**: Excluded B2B distributor model per assessment scope  
5. **Single Currency**: All amounts in USD  
6. **No Authentication**: POC demonstrates integration mechanics only

### **Questions for Client (Pre-Production)**

**Data & Sync:**

1. What's the desired sync frequency? (Real-time webhooks vs 15-min batch)  
2. How should we handle sync failures? (Retry logic? Manual review queue?)  
3. What's the deduplication strategy for customers with multiple emails?  
4. Should we backfill existing customer data? How many records?

**Business Logic:** 5\. How do trial extensions work? Can sales manually extend trials? 6\. What happens if customer buys thermostat \#2 during active trial? Extend trial? 7\. Should hardware purchases and subscriptions share one pipeline or separate? 8\. What's the desired behavior for subscription renewals? (New deal vs update existing)

**Technical:** 9\. What are the SLA requirements for the integration? (Uptime, latency) 10\. Any PII or GDPR considerations for customer data storage? 11\. Do we need audit logs for compliance? What retention period? 12\. What's the disaster recovery plan if HubSpot API is down?

---

## **AI Usage Documentation**

### **Tools Used**

**Primary:** Claude 3.5 Sonnet (Anthropic)

* Used for: Code generation, debugging  
* Tasks: Creating boilerplate code, explaining HubSpot API patterns, structuring README

**Secondary:** GitHub Copilot

* Used for: Code completion and common patterns  
* Tasks: Autocompleting repetitive code structures

### **What AI Helped With**

**Excellent Results:**

* Generating HTML/CSS/JavaScript boilerplate  
* Explaining HubSpot API documentation and object model  
* Structuring README and documentation

### **Key Learnings**

**Technical:**

1. HubSpot's object model: Contacts, Deals, Companies, and associations  
2. API integration best practices (search before create, batch operations)  
3. SaaS metrics: MRR, ARR, churn rate, LTV calculations  
4. Trial-to-paid conversion funnel design

**Process:** 5\. Solutions architecture thinking: data model design comes before code 6\. Documentation is as important as functionality 7\. Error handling and edge cases matter more in production than POCs 8\. Always design for the repeat customer scenario

### 

### **Challenges Faced**

**Challenge 1: Duplicate Email Handling**

* **Problem**: 409 Conflict errors when re-submitting same email  
* **Solution**: Implemented search-before-create pattern  
* **Lesson**: Production integrations need upsert logic

**Challenge 2: State Management**

* **Problem**: Frontend not refreshing after contact creation  
* **Solution**: `data.results` vs `data.contacts` mismatch  
* **Lesson**: Careful attention to API response structure

**Challenge 4: Windows Development Environment**

* **Problem**: File extensions (.txt), path separators (\\ vs /)  
* **Solution**: Explicit file naming, path.join() usage  
* **Lesson**: Cross-platform considerations matter

---

## **Project Structure**

hs-solution-architect-tech-assignment/  
├── server.js              \# Express backend with HubSpot API integration  
├── package.json           \# Dependencies and scripts  
├── .env                   \# Environment variables (not in repo)  
├── .env.example          \# Example environment variables  
├── .gitignore            \# Git exclusions  
├── public/  
│   ├── index.html        \# Frontend UI  
│   └── app.js            \# Frontend JavaScript  
└── README.md             \# This file

---

## **Resources**

* [HubSpot CRM API Documentation](https://developers.hubspot.com/docs/api/crm/understanding-the-crm)  
* [HubSpot Associations Guide](https://developers.hubspot.com/docs/api/crm/associations)  
* [Private Apps Setup](https://developers.hubspot.com/docs/api/private-apps)  
* [Anthropic API Documentation](https://docs.anthropic.com/)  
* [Express.js Guide](https://expressjs.com/en/guide/routing.html)

**Contact**  
**Srishti Kakkar**  
Solutions Architect Candidate  
Email: srishtikakkar7@gmail.com  
