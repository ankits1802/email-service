# 🚀 Quick Start Guide - Email Summarizer Service

Welcome to your enhanced, production-ready Email Summarizer Service! This guide will get you up and running in minutes.

---

## 📋 Prerequisites

Before you begin, ensure you have:

- **Node.js** 18+ installed
- **Docker** and **Docker Compose** installed
- **PostgreSQL** 15+ (if running without Docker)
- **Redis** 7+ (if running without Docker)
- **RabbitMQ** 3+ (if running without Docker)

### Required API Keys:

1. **Google OAuth Credentials**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a project
   - Enable Gmail API
   - Create OAuth 2.0 credentials
   - Add authorized redirect URI: `http://localhost:3000/api/auth/google/callback`

2. **AI Provider** (at least one):
   - **OpenAI**: Get from [platform.openai.com](https://platform.openai.com)
   - **Anthropic**: Get from [console.anthropic.com](https://console.anthropic.com)

3. **WhatsApp Business API** (Optional):
   - Create app at [developers.facebook.com](https://developers.facebook.com)
   - Set up WhatsApp Business API
   - Get access token and phone number ID

4. **Telegram Bot** (Optional):
   - Message @BotFather on Telegram
   - Create new bot with `/newbot`
   - Save the bot token

---

## 🐳 Quick Start with Docker (Recommended)

### Step 1: Clone and Setup

```bash
# Clone the repository
cd email-service

# Copy environment file
cp .env.example .env
```

### Step 2: Configure Environment

Edit `.env` and add your credentials:

```env
# Google OAuth (REQUIRED)
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here

# AI Provider (at least one REQUIRED)
OPENAI_API_KEY=sk-your_openai_key_here
# OR
ANTHROPIC_API_KEY=sk-ant-your_anthropic_key_here

# Encryption (REQUIRED - generate a random 32-character string)
ENCRYPTION_KEY=your_32_character_random_string_here

# WhatsApp (Optional)
WHATSAPP_ACCESS_TOKEN=your_whatsapp_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id

# Telegram (Optional)
TELEGRAM_DEFAULT_BOT_TOKEN=your_telegram_bot_token

# JWT Secret (change this!)
JWT_SECRET=change_this_to_a_random_secret_key
```

### Step 3: Start All Services

```bash
# Build and start all containers
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

### Step 4: Initialize Database

```bash
# The database will automatically initialize with the schema
# from database/init/001_schema.sql and 002_add_ai_telegram_configs.sql
```

### Step 5: Access the Application

- **Frontend**: http://localhost:3001
- **API**: http://localhost:3000
- **RabbitMQ Management**: http://localhost:15672 (admin/admin)

---

## 💻 Manual Installation (Without Docker)

### Step 1: Install Dependencies

```bash
# Install root dependencies
npm install

# Install API Gateway dependencies
cd services/api-gateway
npm install
cd ../..

# Install Email Processor dependencies
cd services/email-processor
npm install
cd ../..

# Install AI Summarizer dependencies
cd services/ai-summarizer
npm install
cd ../..

# Install WhatsApp Service dependencies
cd services/whatsapp-service
npm install
cd ../..

# Install Telegram Service dependencies
cd services/telegram-service
npm install
cd ../..

# Install Frontend dependencies
cd frontend
npm install
cd ..
```

### Step 2: Setup Database

```bash
# Create PostgreSQL database
createdb email_service

# Run migrations
psql -d email_service -f database/init/001_schema.sql
psql -d email_service -f database/init/002_add_ai_telegram_configs.sql
```

### Step 3: Start Services

Open 6 terminal windows:

```bash
# Terminal 1: API Gateway
cd services/api-gateway
npm run dev

# Terminal 2: Email Processor
cd services/email-processor
npm run dev

# Terminal 3: AI Summarizer
cd services/ai-summarizer
npm run dev

# Terminal 4: WhatsApp Service
cd services/whatsapp-service
npm run dev

# Terminal 5: Telegram Service
cd services/telegram-service
npm run dev

# Terminal 6: Frontend
cd frontend
npm run dev
```

---

## 🎯 First-Time Setup

### 1. Create Your Account

1. Navigate to http://localhost:3001
2. Click "Sign in with Google"
3. Authorize the application
4. You'll be redirected to the dashboard

### 2. Configure AI Settings

1. Go to **Dashboard** → **AI Configuration**
2. Choose your preferred AI provider (OpenAI, Anthropic, Gemini, xAI, DeepSeek, or ZAI)
3. Select a model
4. Either:
   - Use default API key (system-wide)
   - Provide your own API key for personalized usage
5. Optionally customize system prompts
6. Configure summary length (Brief, Medium, Detailed)
7. Save configuration

### 3. Configure Draft Response Settings

1. Stay on **AI Configuration** page
2. Scroll to **Draft Response Settings** section
3. Enable/disable draft response generation
4. Select tone: Professional, Friendly, Formal, or Casual
5. Choose draft length: Brief, Medium, or Detailed
6. Toggle greeting and signature options
7. Enter custom signature if desired
8. Save configuration

### 4. Setup Email Filters

1. Go to **Dashboard** → **Filter Rules**
2. Add whitelisted emails (Priority 2)
3. Add whitelisted phrases (Priority 1 - highest)
4. Add blacklisted emails (always blocked)
5. Add blacklisted phrases (blocks even whitelisted emails)

### 5. Configure User Settings

1. Go to **Dashboard** → **Settings**
2. Set your timezone
3. Enable/disable notifications
4. Configure email check interval
5. Set summary order preference:
   - **Latest First**: Newest emails processed first (default)
   - **Oldest First**: Oldest emails processed first
6. Save settings

### 6. Configure Notifications

1. Go to **Dashboard** → **Notification Preferences**
2. Set keyword filters:
   - **Include keywords**: Only notify when present
   - **Exclude keywords**: Skip notification if present
3. Customize notification template
4. Enable/disable draft responses
5. Save preferences

### 7. Setup WhatsApp (Optional)

1. Go to **Dashboard** → **WhatsApp Setup**
2. Enter your WhatsApp Business API credentials:
   - Access Token
   - Phone Number ID
   - Business Account ID
   - Recipient Phone Number
3. Configure quiet hours
4. Set daily message limit
5. Test the configuration
6. Save

### 8. Setup Telegram (Optional)

1. Create a bot using @BotFather on Telegram
2. Get your bot token
3. Start a chat with your bot
4. Get your chat ID (send `/start` to your bot, then use https://api.telegram.org/bot<TOKEN>/getUpdates)
5. Go to **Dashboard** → **Telegram Setup**
6. Enter bot token and chat ID
7. Configure quiet hours and limits
8. Test and save

---

## 📱 Using the System

### Available Telegram Commands:

- `/pause` - Pause notifications
- `/resume` - Resume notifications
- `/status` - Check current status
- `/help` - Get help

### Available WhatsApp Commands:

- `PAUSE` - Pause notifications
- `RESUME` - Resume notifications
- `SUMMARY` - Get latest summaries
- `SETTINGS` - View settings
- `HELP` - Get help

### Email Flow:

1. **Receive Email** → Gmail inbox
2. **Email Processor** → Checks inbox periodically (configurable interval)
3. **Thread Context** → Fetches conversation history for chained emails
4. **Filter Rules** → Applied in priority order
5. **AI Summarization** → Summary generated with thread context
6. **Draft Response** → AI generates suggested reply (if enabled)
7. **Draft Saved** → Response saved to Gmail Drafts folder
8. **Notifications** → Sent to WhatsApp and/or Telegram

### Startup Behavior:

When you start the service, it automatically:
1. Fetches all emails from the last 24 hours
2. Applies your filter rules to each email
3. Generates summaries and drafts
4. Sends notifications for non-filtered emails
5. Processes emails in your preferred order (latest-first or oldest-first)

---

## 🔧 Customization

### Custom AI Prompts

Example system prompt:
```
You are an expert email assistant specializing in technical communications. 
Create concise, actionable summaries that highlight key decisions, action items, and deadlines.
```

Example user template:
```
Analyze this email and provide:
1. Key points (bullet list)
2. Required actions
3. Deadline (if any)

Email from: {sender}
Subject: {subject}
Content: {email_content}
```

### Custom Notification Template

Example template:
```
🔔 *Email Alert*

📨 From: {sender}
📋 Subject: {subject}

📝 Summary:
{summary}

⭐ Priority: {priority}

💬 Suggested Response:
{draft}
```

---

## 🐛 Troubleshooting

### Issue: "Cannot connect to database"

```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# Check logs
docker logs email-service-postgres
```

### Issue: "AI summarization not working"

```bash
# Check if AI service is running
docker ps | grep ai-summarizer

# Verify API key in .env
cat .env | grep API_KEY

# Check logs
docker logs email-service-ai-summarizer
```

### Issue: "No notifications received"

1. Check WhatsApp/Telegram configuration
2. Verify notification preferences
3. Check filter rules (might be blocking)
4. View logs:
```bash
docker logs email-service-whatsapp
docker logs email-service-telegram
```

### Issue: "Email not being processed"

```bash
# Check email processor logs
docker logs email-service-email-processor

# Verify Gmail API credentials
ls -la credentials/

# Check RabbitMQ
docker logs email-service-rabbitmq
```

---

## 📊 Monitoring

### View Logs:

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api-gateway
docker-compose logs -f email-processor
docker-compose logs -f ai-summarizer
docker-compose logs -f whatsapp-service
docker-compose logs -f telegram-service
```

### RabbitMQ Management:

Visit http://localhost:15672
- Username: `admin`
- Password: `admin`

Monitor queues:
- `email-processing`
- `ai-summarization`
- `whatsapp-notifications`
- `telegram-notifications`

---

## 🔒 Security Best Practices

1. **Change default passwords** in `.env`
2. **Use strong encryption key** (32+ characters, random)
3. **Enable HTTPS** in production with SSL certificates
4. **Rotate API keys** regularly
5. **Set appropriate rate limits**
6. **Review filter rules** to prevent unauthorized access
7. **Enable firewall** rules for production deployment

---

## 📈 Scaling

### Horizontal Scaling:

```bash
# Scale email processor
docker-compose up -d --scale email-processor=3

# Scale AI summarizer
docker-compose up -d --scale ai-summarizer=2
```

### Production Deployment:

For Kubernetes deployment, see [DEPLOYMENT.md](./docs/DEPLOYMENT.md)

---

## 🆘 Getting Help

- **Documentation**: See `/docs` folder
- **API Reference**: See `docs/API.md`
- **Deployment Guide**: See `docs/DEPLOYMENT.md`
- **Enhancements**: See `ENHANCEMENTS.md`

---

## ✅ Quick Checklist

Before going live, ensure:

- [ ] All environment variables configured
- [ ] Google OAuth credentials set up
- [ ] AI API key provided (OpenAI or Anthropic)
- [ ] Database initialized
- [ ] Filter rules configured
- [ ] Notification preferences set
- [ ] WhatsApp/Telegram configured (if using)
- [ ] Test email sent and processed successfully
- [ ] Test notification received
- [ ] Logs checked for errors

---

## 🎉 You're All Set!

Your Email Summarizer Service is now running. Check the dashboard at http://localhost:3001 to see it in action!

### Next Steps:

1. Send yourself a test email
2. Watch it get processed in real-time
3. Receive AI-generated summary on WhatsApp/Telegram
4. Customize prompts and templates to your liking
5. Set up additional filter rules
6. Monitor performance and adjust settings

---

*Last Updated: January 23, 2026*
*Version: 2.0.0 - Enhanced Edition*
