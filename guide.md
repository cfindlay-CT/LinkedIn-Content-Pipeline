# LinkedIn Content Pipeline — Collaborative Build Guide
**Project:** AI-powered LinkedIn post generator & publisher  
**Stack:** React · Azure Functions (Python) · Azure Table Storage · Claude API · LinkedIn API  
**Approach:** Step by step — build one piece at a time, verify it works, then move on.
---
## How We Work Together
This guide is structured as phases. At the start of each phase, share this document and tell Claude Code which phase you are on. Complete each step, confirm it works, then move to the next. Never move to the next phase until the current one is verified.
At the top of each session with Claude Code, say:
> "I am working on the LinkedIn Content Pipeline project. Here is the guide. I am on Phase X, Step Y."
---
## Phase 1 — Project Scaffold
**Goal:** Get the folder structure and tooling in place. No real logic yet.
---
### Step 1.1 — Create the folder structure
Ask Claude Code:
> "Create the following folder structure for my project. Do not create any file content yet, just the folders and empty placeholder files."

linkedin-pipeline/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── public/
├── backend/
│   ├── generate_draft/
│   ├── publish_post/
│   ├── get_profile/
│   └── save_profile/
├── .gitignore
└── README.md
**Verify:** You can see all the folders created on disk.
---
### Step 1.2 — Initialize the React frontend
Ask Claude Code:
> "Initialize a new Vite + React project inside the frontend/ folder. Add React Router, Axios, and Tailwind CSS. Show me the commands to run and explain what each one does before running it."
**Verify:** Run npm run dev inside frontend/ and confirm the default Vite page loads in your browser.
---
### Step 1.3 — Initialize the Azure Functions backend
Ask Claude Code:
> "Initialize a new Azure Functions project inside the backend/ folder using Python. Use the HTTP trigger template. Show me the command and explain what it creates."
**Verify:** Run func start inside backend/ and confirm you see the Functions runtime start in your terminal.
---
### Step 1.4 — Set up environment files
Ask Claude Code:
> "Create the following files but leave the values as placeholders — do not fill in real keys:
> - backend/local.settings.json with keys for: ANTHROPIC_API_KEY, LINKEDIN_ACCESS_TOKEN, LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, STORAGE_CONNECTION_STRING, STORAGE_TABLE_NAME
> - frontend/.env with a key for VITE_API_BASE_URL pointing to http://localhost:7071
> Also update .gitignore to make sure neither of these files gets committed."
**Verify:** Open .gitignore and confirm local.settings.json and .env are listed.
---
### Step 1.5 — Commit Phase 1
Ask Claude Code:
> "Initialize a git repo in the root linkedin-pipeline/ folder and make the first commit with a message of 'Phase 1: project scaffold'."
**✅ Phase 1 complete — you have a working project skeleton.**
---
## Phase 2 — Voice Profile (Storage + API)
**Goal:** Build the profile system so the AI has something to read before generating posts.
---
### Step 2.1 — Set up Azure Table Storage locally
Ask Claude Code:
> "Walk me through installing Azurite, the local Azure Storage emulator. Explain what it is and why we need it. Then show me how to start it and confirm it is running."
**Verify:** Azurite is running. You can see a confirmation message in the terminal.
---
### Step 2.2 — Create the get_profile function
Ask Claude Code:
> "In backend/get_profile/__init__.py, create an Azure Function with an HTTP GET trigger. It should connect to Azure Table Storage using the STORAGE_CONNECTION_STRING and STORAGE_TABLE_NAME environment variables and return the entity with PartitionKey='profile' and RowKey='clinton' as JSON. Also create the function.json file for this function. Explain each part of the code as you write it."
**Verify:** Restart func start and call the endpoint with a tool like Postman or curl:

curl http://localhost:7071/api/get_profile
You should get a 200 response (even if the profile doesn't exist yet — handle that gracefully).
---
### Step 2.3 — Create the save_profile function
Ask Claude Code:
> "In backend/save_profile/__init__.py, create an Azure Function with an HTTP POST trigger. It should accept a JSON body and upsert it into Azure Table Storage with PartitionKey='profile' and RowKey='clinton'. Create the function.json too. Walk me through the upsert concept and why we use it here instead of insert."
**Verify:** Call it with curl to save a test profile:

curl -X POST http://localhost:7071/api/save_profile \
  -H "Content-Type: application/json" \
  -d '{"name": "Clinton Findlay", "tone": "casual"}'
Then call get_profile again and confirm the data comes back.
---
### Step 2.4 — Seed the default profile
Ask Claude Code:
> "Create a Python script at backend/seed_profile.py that I can run once to insert a default voice profile into Azure Table Storage. Use the following values:"

name: Clinton Findlay
title: Azure Developer
site_url: https://www.clintonfindlay.com
specialty: Azure Functions and Azure-hosted services for small and mid-sized businesses
target_audience: Small business owners and non-technical decision makers
services: I build and maintain Azure Functions, serverless automations, and Azure-hosted apps. I handle hosting and maintenance so clients never have to think about it.
tone: casual
humor: light
emoji_use: sparingly
sentence_style: short_punchy
post_length_words: 300
include_cta: true
cta_style: rotate
link_placement: first_comment
words_to_avoid: leverage,synergy,utilize,game-changer,innovative
words_to_use: straight up, plain and simple, no fuss
topics_to_avoid: (leave blank)
default_platform: linkedin
hashtag_preference: none
**Verify:** Run the script, then call get_profile and confirm all fields come back correctly.
---
### Step 2.5 — Build the Profile page in React
Ask Claude Code:
> "In frontend/src/pages/Profile.jsx, build a profile edit page. It should:
> - Load the profile from GET /api/get_profile when the page mounts
> - Display a form with all the profile fields grouped into sections: Identity, Writing Style, Post Structure, Voice Guardrails, Platform Settings
> - Have a Save button that POSTs to /api/save_profile
> - Show a success message when saved
> Use Tailwind for styling. Keep it clean and simple — this is a personal tool, not a product. Explain each section as you build it."
**Verify:** Open the profile page in the browser, change a field, save it, refresh the page, and confirm the change persisted.
---
### Step 2.6 — Commit Phase 2
Ask Claude Code:
> "Commit all changes with message 'Phase 2: voice profile storage and UI'."
**✅ Phase 2 complete — the AI now has a profile to read from.**
---
## Phase 3 — Draft Generation
**Goal:** Wire up the Claude API and get the core generate → review loop working.
---
### Step 3.1 — Add your Anthropic API key
Do this yourself:
- Open backend/local.settings.json
- Replace the ANTHROPIC_API_KEY placeholder with your real key from https://console.anthropic.com
**Verify:** The key is in place. Do not share or commit this file.
---
### Step 3.2 — Create the generate_draft function
Ask Claude Code:
> "In backend/generate_draft/__init__.py, create an Azure Function with an HTTP POST trigger. It should:
> 1. Accept a JSON body with fields: topic, tone_override (optional), length_override (optional), revision_notes (optional), previous_draft (optional)
> 2. Load the voice profile from Azure Table Storage using the same pattern as get_profile
> 3. Build a system prompt dynamically using the profile fields
> 4. If revision_notes and previous_draft are present, include them in the prompt for a revision pass
> 5. Call the Anthropic Claude API using the anthropic Python package with model claude-sonnet-4-20250514
> 6. Return the draft text and word count as JSON
> Build this one step at a time — show me the profile loader first, then the prompt builder, then the API call."
**Verify:** Call it with curl:

curl -X POST http://localhost:7071/api/generate_draft \
  -H "Content-Type: application/json" \
  -d '{"topic": "What is an Azure Function and why should your business care?"}'
You should get a real AI-generated post back.
---
### Step 3.3 — Build the Topic Selector page
Ask Claude Code:
> "In frontend/src/pages/Home.jsx, build the topic selector page. It should:
> - Display the 10 predefined topics as clickable cards
> - Have a text input for entering a custom topic
> - Have a Generate button that calls POST /api/generate_draft with the selected topic
> - Show a loading state while the API is working
> - Navigate to /draft and pass the generated draft text when the response comes back
> Show me how you handle the loading state and navigation."
Predefined topics to include:

1. What is an Azure Function and why should your business care?
2. 5 business problems you can solve with a single Azure Function
3. Azure Functions vs. a full backend — when you don't need the whole thing
4. How I estimate and scope a small Azure project
5. Here's a real automation I built with an Azure Function
6. How I set up a scheduled report emailer in Azure for under $10/month
7. Why I host and maintain the Azure projects I build
8. What happens after launch? My Azure project handoff process
9. Most small businesses are over-engineering their backend — here's what I'd do instead
10. I turned a client's $500/month AWS bill into $20/month with Azure Functions
**Verify:** Select a topic, click Generate, and confirm you land on /draft with a real generated post.
---
### Step 3.4 — Build the Draft Reviewer page
Ask Claude Code:
> "In frontend/src/pages/Draft.jsx, build the draft review page. It should:
> - Display the generated post in an editable textarea so I can make manual tweaks
> - Show a live word count as I type
> - Have a 'Request Revision' section with a notes input and a Revise button — this should call generate_draft again with the current draft and my revision notes
> - Have an Approve button that navigates to /schedule and passes the final post text
> Walk me through how you handle passing state between pages using React Router."
**Verify:** Generate a post, request a revision with notes like 'make it shorter', confirm a new draft comes back, then approve it and confirm you land on /schedule.
---
### Step 3.5 — Commit Phase 3
Ask Claude Code:
> "Commit all changes with message 'Phase 3: draft generation and review UI'."
**✅ Phase 3 complete — the core AI loop is working end to end.**
---
## Phase 4 — LinkedIn Publishing
**Goal:** Connect the LinkedIn API so approved posts can actually be published.
---
### Step 4.1 — Set up a LinkedIn Developer App
Do this yourself:
1. Go to https://www.linkedin.com/developers and sign in
2. Click 'Create App'
3. Fill in the app name (e.g. 'Clinton Content Pipeline'), associate it with your LinkedIn profile, and upload a logo
4. Under Products, request access to 'Share on LinkedIn'
5. Copy your Client ID and Client Secret into local.settings.json
Ask Claude Code:
> "Walk me through the LinkedIn OAuth 2.0 flow for getting a personal access token. I want to understand what is happening at each step before we build anything. Explain the scopes I need (w_member_social, r_liteprofile) and what they allow."
---
### Step 4.2 — Get your LinkedIn access token
Ask Claude Code:
> "Create a simple Python script at backend/get_linkedin_token.py that walks me through the OAuth flow to get a LinkedIn access token for my own account. It should:
> - Print the authorization URL for me to open in my browser
> - Accept the authorization code I paste back in
> - Exchange it for an access token
> - Print the token so I can copy it into local.settings.json
> Explain each step of the OAuth exchange as the script runs."
**Verify:** Run the script, complete the OAuth flow, and confirm you have an access token in local.settings.json.
---
### Step 4.3 — Create the publish_post function
Ask Claude Code:
> "In backend/publish_post/__init__.py, create an Azure Function with an HTTP POST trigger. It should:
> 1. Accept a JSON body with fields: post_text and first_comment (optional)
> 2. Use the LINKEDIN_ACCESS_TOKEN from environment variables
> 3. First call the LinkedIn /v2/me endpoint to get my user URN
> 4. Then POST to /v2/ugcPosts to publish the post
> 5. Return the LinkedIn post ID on success
> For now, skip the first_comment — just get the main post working. Explain the LinkedIn UGC Posts API structure as you build it."
**Verify:** Call it with curl using a test post:

curl -X POST http://localhost:7071/api/publish_post \
  -H "Content-Type: application/json" \
  -d '{"post_text": "Testing my content pipeline — if you see this, it worked!"}'
Check your LinkedIn profile and confirm the post appears.
---
### Step 4.4 — Add first comment support
Ask Claude Code:
> "Update publish_post to also post a first comment after the main post is published. The comment should use the LinkedIn Comments API. The first_comment field in the request body should be optional — if it is not provided, skip the comment step. Show me the difference between the UGC Posts API and the Comments API."
**Verify:** Publish a test post with a first comment containing your site URL. Confirm both the post and the comment appear on LinkedIn.
---
### Step 4.5 — Build the Scheduler page
Ask Claude Code:
> "In frontend/src/pages/Schedule.jsx, build the scheduling page. It should:
> - Display a read-only preview of the approved post
> - Have a first comment field pre-populated with 'Full details + portfolio: https://www.clintonfindlay.com'
> - Have a 'Post Now' button that calls POST /api/publish_post immediately
> - Show a success message with a link to view the post on LinkedIn when done
> - Have a loading state while posting
> For now, skip scheduled future posting — that is Phase 5."
**Verify:** Go through the full flow — pick a topic, generate, approve, and publish. Confirm the post appears on LinkedIn.
---
### Step 4.6 — Commit Phase 4
Ask Claude Code:
> "Commit all changes with message 'Phase 4: LinkedIn publishing'."
**✅ Phase 4 complete — the full pipeline is working.**
---
## Phase 5 — Navigation & Polish
**Goal:** Wire everything together into a clean, usable app.
---
### Step 5.1 — Add navigation
Ask Claude Code:
> "Add a simple navigation bar to the React app that appears on every page with links to: Home (topic selector), Profile. The nav should highlight the active page. Use Tailwind for styling. Keep it minimal — this is a personal tool."
---
### Step 5.2 — Add React Router routes
Ask Claude Code:
> "Set up React Router in App.jsx with routes for:
> - / → Home (topic selector)
> - /draft → Draft reviewer
> - /schedule → Scheduler
> - /profile → Profile editor
> Make sure the navigation between pages preserves the draft state correctly."
---
### Step 5.3 — Error handling
Ask Claude Code:
> "Add basic error handling to all three API calls in the frontend (generate_draft, publish_post, save_profile). If an API call fails, show a simple error message near the relevant button. Do not use a modal — just an inline message. Walk me through the error states for each one."
---
### Step 5.4 — Final styling pass
Ask Claude Code:
> "Do a final Tailwind styling pass across all pages. Goals:
> - Consistent spacing and font sizes
> - Mobile friendly layout
> - Loading spinners on all async buttons
> - The overall feel should be clean, dark-mode friendly, and developer-like — not a flashy product
> Go page by page and show me each change before applying it."
---
### Step 5.5 — Commit Phase 5
Ask Claude Code:
> "Commit all changes with message 'Phase 5: navigation and polish'."
**✅ Phase 5 complete — the app is fully usable.**
---
## Phase 6 — Deploy to Azure (GitHub-driven)
**Goal:** Get the app live on Azure with automatic deployment on every push to main.
---
### Step 6.1 — Create Azure resources
Ask Claude Code:
> "Walk me through creating all the Azure resources I need using the Azure CLI. Explain each command before running it:
> - A Resource Group called linkedin-pipeline-rg
> - A Storage Account for Table Storage (production profiles)
> - An Azure Functions App (Python 3.13, consumption plan)
> - An Azure Static Web App for the React frontend, connected to this GitHub repo
> Do not run anything yet — just show me all the commands first so I can review them."
Review and confirm each command, then run them one at a time.
---
### Step 6.2 — Configure Azure App Settings
Ask Claude Code:
> "Show me the Azure CLI commands to set each of my environment variables as Application Settings on the Function App. The keys are: ANTHROPIC_API_KEY, LINKEDIN_ACCESS_TOKEN, LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_PERSON_URN, STORAGE_CONNECTION_STRING, STORAGE_TABLE_NAME. Leave placeholders for the values — I will fill them in myself before running the commands."
Fill in your real values, then run the commands.
---
### Step 6.3 — Connect the backend to GitHub for continuous deployment
Ask Claude Code:
> "Show me how to configure continuous deployment for the Azure Functions App from this GitHub repo. I want every push to main to automatically deploy the backend. Walk me through the Azure CLI commands to set up the deployment source and explain what credentials or secrets need to be added to GitHub."
**Verify:** Push a small change to main and confirm the Functions App redeploys automatically via GitHub Actions or the Azure deployment log.
---
### Step 6.4 — Connect the frontend to GitHub via Azure Static Web Apps
Ask Claude Code:
> "Azure Static Web Apps has built-in GitHub Actions integration. Walk me through linking the Static Web App to this GitHub repo so that every push to main triggers a frontend build and deploy. Also walk me through setting VITE_API_BASE_URL to point to the live Azure Functions URL instead of localhost — explain where this value needs to live for a Static Web Apps deployment."
**Verify:** Open the Static Web App URL and confirm the frontend loads correctly pointing at the live backend.
---
### Step 6.5 — Run the full pipeline in production
**Verify:** Go through the complete flow on the live URLs — pick a topic, generate a draft, approve it, and publish to LinkedIn. Confirm the post appears on your profile.
---
### Step 6.6 — Final commit and tag
Ask Claude Code:
> "Commit any remaining changes and tag this commit as v1.0 in git."
**✅ Phase 6 complete — the app is live on Azure and deploys automatically on every push to main.**
---
## Future Phases (when you are ready)
| Phase | Goal |
|---|---|
| Phase 7 | Scheduled posting — store posts and publish at a future time using an Azure Timer Function |
| Phase 8 | Post history — log every published post and display them in the app |
| Phase 9 | Multi-platform — add Twitter/X alongside LinkedIn |
| Phase 10 | Client profiles — support multiple voice profiles for posting on behalf of clients |
| Phase 11 | AI model selector — dropdown in the nav bar to switch between Claude and Gemini for generation. Store choice in localStorage, pass model_provider to generate_draft, route to the appropriate SDK on the backend. Requires GEMINI_API_KEY in app settings. |
---
## Reference — Voice Profile Fields

Identity:         name, title, site_url, specialty, target_audience, services
Writing style:    tone, humor, emoji_use, sentence_style, post_length_words
Post structure:   include_cta, cta_style, link_placement
Voice guardrails: words_to_avoid, words_to_use, topics_to_avoid
Platform:         default_platform, hashtag_preference
## Reference — API Endpoints

GET  /api/get_profile       Load voice profile
POST /api/save_profile      Save voice profile
POST /api/generate_draft    Generate or revise a post draft
POST /api/publish_post      Publish approved post to LinkedIn
## Reference — 10 Predefined Topics

1.  What is an Azure Function and why should your business care?
2.  5 business problems you can solve with a single Azure Function
3.  Azure Functions vs. a full backend — when you don't need the whole thing
4.  How I estimate and scope a small Azure project
5.  Here's a real automation I built with an Azure Function
6.  How I set up a scheduled report emailer in Azure for under $10/month
7.  Why I host and maintain the Azure projects I build
8.  What happens after launch? My Azure project handoff process
9.  Most small businesses are over-engineering their backend — here's what I'd do instead
10. I turned a client's $500/month AWS bill into $20/month with Azure Functions