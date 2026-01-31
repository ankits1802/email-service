# Email Summarization & Notification Service

A comprehensive, production-grade, cloud-based multi-tenant service that monitors emails, generates AI-powered summaries, and delivers notifications via WhatsApp and Telegram with intelligent filtering and user controls.

## 🚀 Features

### Core Functionality
- **Multi-tenant Architecture**: Supports multiple clients with isolated data and configurations
- **Email Monitoring**: Real-time Gmail inbox monitoring via Gmail API
- **AI-Powered Summarization**: Intelligent email summarization using multiple AI providers (OpenAI, Anthropic, Google Gemini, xAI, DeepSeek, ZAI)
- **WhatsApp Integration**: Automated notifications via WhatsApp Business API
- **Telegram Integration**: Full Telegram bot support with user commands
- **Draft Response Generation**: AI-generated email response suggestions with customizable tone, length, and signature
- **Smart Filtering**: Advanced whitelist/blacklist system for emails and phrases
- **Thread Context**: Multi-threaded email conversation context for accurate summaries and drafts
- **Startup Email Processing**: Automatically fetches and processes last 24 hours of emails on service start

### User Features
- **Google OAuth Authentication**: Secure login and email access authorization
- **Dual Notification Channels**: Choose WhatsApp, Telegram, or both
- **Location-Based Timezone**: Automatic timezone detection for scheduling
- **Summary Order Preference**: Configure summary generation order (latest-to-oldest or oldest-to-latest)
- **Draft Response Settings**: Configure draft tone (professional/friendly/formal/casual), length, greeting, and custom signature
- **Priority-Based Filtering**:
  1. Whitelisted phrases (highest priority)
  2. Whitelisted email addresses
  3. Blacklisted phrases filtered from whitelisted emails
  4. Blacklisted email addresses (no communication)
- **WhatsApp/Telegram Controls**: User commands to manage notifications and preferences
- **Real-time Configuration**: Dynamic settings updates without service restart

## 🏗️ Architecture

### Microservices
1. **API Gateway**: Main entry point, authentication, and routing
2. **Email Processor**: Gmail API integration, email monitoring, and 24-hour startup processing
3. **AI Summarizer**: Email summarization and response drafting with thread context support
4. **WhatsApp Service**: WhatsApp Business API integration
5. **Telegram Service**: Telegram Bot API integration
6. **Frontend**: React/Next.js configuration dashboard

### Technology Stack
- **Backend**: Node.js, TypeScript, Express
- **Frontend**: Next.js 16+, React, TypeScript, Tailwind CSS
- **Database**: PostgreSQL with TypeORM
- **Cache**: Redis
- **Message Queue**: RabbitMQ
- **AI**: OpenAI GPT-4 / Anthropic Claude / Google Gemini / xAI / DeepSeek / ZAI
- **Authentication**: Google OAuth 2.0, JWT
- **Deployment**: Docker, Kubernetes
- **Cloud**: AWS/GCP/Azure compatible

## 📋 Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- PostgreSQL 15+
- Redis 7+
- RabbitMQ 3+
- Google Cloud Project with Gmail API enabled
- WhatsApp Business API account (optional)
- Telegram Bot Token (optional)
- AI API key (at least one): OpenAI, Anthropic, Google Gemini, xAI, DeepSeek, or ZAI

## 🛠️ Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd email-service
```

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Set Up Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable Gmail API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs
6. Download credentials and save as `credentials/gmail-credentials.json`

### 5. Configure WhatsApp Business API
1. Set up WhatsApp Business account
2. Get API access token and phone number ID
3. Configure webhook for incoming messages
4. Add credentials to `.env`

### 6. Initialize Database
```bash
docker-compose up -d postgres
npm run migration:run
```

## 🚀 Running the Application

### Development Mode
```bash
# Start all services
npm run dev

# Or start individual services
npm run dev:api        # API Gateway
npm run dev:email      # Email Processor
npm run dev:whatsapp   # WhatsApp Service
npm run dev:ai         # AI Summarizer
npm run dev:frontend   # Frontend Dashboard
```

### Production Mode with Docker
```bash
# Build and start all containers
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### Kubernetes Deployment
```bash
# Apply configurations
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n email-service

# View logs
kubectl logs -f deployment/api-gateway -n email-service
```

## 📱 Usage

### 1. User Registration & Setup
1. Navigate to `http://localhost:3001`
2. Click "Sign in with Google"
3. Authorize Gmail access
4. Configure WhatsApp credentials
5. Allow location access for timezone detection

### 2. Configure Filtering Rules
- **Whitelist Emails**: Add trusted sender addresses
- **Whitelist Phrases**: Add important keywords/phrases
- **Blacklist Emails**: Block specific senders
- **Blacklist Phrases**: Filter out unwanted content

### 3. WhatsApp Commands
- `PAUSE` - Temporarily stop notifications
- `RESUME` - Resume notifications
- `SUMMARY` - Get latest email summaries
- `SETTINGS` - View current configuration
- `HELP` - List available commands

### 4. Telegram Commands
- `/pause` - Temporarily stop notifications
- `/resume` - Resume notifications
- `/status` - Check current notification status
- `/help` - Get help information

### 5. Email Processing Flow
```
New Email → Filter Check → Thread Context Fetch → Priority Evaluation → AI Summarization → Draft Generation → Notifications (WhatsApp/Telegram)
```

### 6. Startup Behavior
When the email processor service starts:
1. Fetches all emails from the last 24 hours for each active account
2. Applies all filter rules to each email
3. Generates summaries and drafts for non-filtered emails
4. Sends notifications via configured channels
5. Respects user's summary order preference (latest-to-oldest or oldest-to-latest)

### Priority Matrix
| Email Type | Contains Whitelisted Phrase | Contains Blacklisted Phrase | Action |
|------------|---------------------------|----------------------------|--------|
| Whitelisted Email | Yes | No | ✅ Send (Priority 1) |
| Whitelisted Email | Yes | Yes | ❌ Block |
| Whitelisted Email | No | No | ✅ Send (Priority 2) |
| Whitelisted Email | No | Yes | ❌ Block |
| Regular Email | Yes | No | ✅ Send (Priority 3) |
| Regular Email | Yes | Yes | ❌ Block |
| Blacklisted Email | Any | Any | ❌ Block |

## 🔧 Configuration

### Database Schema
- **users**: User accounts, OAuth tokens, and preferences (including summaryOrder)
- **email_accounts**: Connected email accounts
- **whatsapp_configs**: WhatsApp credentials per user
- **telegram_configs**: Telegram bot configuration per user
- **ai_configs**: AI provider settings, model selection, custom prompts, and draft response configuration
- **filter_rules**: Whitelist/blacklist configurations with match counts
- **email_logs**: Processing history with summaries and draft responses
- **notifications**: Sent notification tracking for both WhatsApp and Telegram
- **notification_preferences**: Advanced notification filtering preferences

### API Endpoints

#### Authentication
- `POST /api/auth/google` - Initiate Google OAuth
- `GET /api/auth/google/callback` - OAuth callback
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user

#### User Configuration
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/settings` - Get settings
- `PUT /api/users/settings` - Update settings

#### Filter Rules
- `GET /api/filters` - List all filters
- `POST /api/filters/whitelist/emails` - Add whitelisted email
- `POST /api/filters/whitelist/phrases` - Add whitelisted phrase
- `POST /api/filters/blacklist/emails` - Add blacklisted email
- `POST /api/filters/blacklist/phrases` - Add blacklisted phrase
- `DELETE /api/filters/:id` - Remove filter

#### WhatsApp Configuration
- `POST /api/whatsapp/config` - Set WhatsApp credentials
- `GET /api/whatsapp/status` - Check connection status
- `POST /api/whatsapp/test` - Send test message

#### Email Management
- `GET /api/emails` - List processed emails
- `GET /api/emails/:id/summary` - Get email summary
- `POST /api/emails/:id/draft` - Generate response draft
- `POST /api/emails/sync` - Force email sync

## 🧪 Testing

```bash
# Run all tests
npm test

# Run service-specific tests
npm run test:services

# Run frontend tests
npm run test:frontend

# Run with coverage
npm run test:coverage
```

## 📊 Monitoring & Logging

### Health Checks
- API Gateway: `http://localhost:3000/health`
- Email Processor: Internal health endpoint
- WhatsApp Service: `http://localhost:3003/health`

### Logging
- All services use structured JSON logging
- Centralized logging via stdout/stderr
- Log levels: error, warn, info, debug
- Configure via `LOG_LEVEL` environment variable

### Metrics
- Request/response times
- Email processing rate
- WhatsApp delivery status
- AI API usage and costs
- Database query performance

## 🔒 Security

- OAuth 2.0 for email access authorization
- JWT for API authentication
- Encrypted storage of sensitive credentials
- Rate limiting on all API endpoints
- Input validation and sanitization
- CORS configuration
- SQL injection prevention via parameterized queries
- XSS protection
- HTTPS enforcement in production

## 🌐 Cloud Deployment

### AWS
1. Set up EKS cluster
2. Configure RDS for PostgreSQL
3. Set up ElastiCache for Redis
4. Configure Amazon MQ for RabbitMQ
5. Deploy using `kubectl apply -f k8s/`

### GCP
1. Set up GKE cluster
2. Configure Cloud SQL for PostgreSQL
3. Set up Memorystore for Redis
4. Deploy using `kubectl apply -f k8s/`

### Azure
1. Set up AKS cluster
2. Configure Azure Database for PostgreSQL
3. Set up Azure Cache for Redis
4. Deploy using `kubectl apply -f k8s/`

## 🔄 Scaling

### Horizontal Scaling
- Email Processor: Scale based on email queue depth
- AI Summarizer: Scale based on summarization queue
- WhatsApp Service: Scale based on notification queue
- API Gateway: Scale based on request rate

### Vertical Scaling
- Increase resources for AI Summarizer for faster processing
- Increase database resources for high write loads

## 🐛 Troubleshooting

### Common Issues

#### Email not being processed
- Check Gmail API credentials
- Verify OAuth token validity
- Check email processor logs

#### WhatsApp notifications not sending
- Verify WhatsApp Business API credentials
- Check WhatsApp service logs
- Ensure webhook is configured correctly

#### AI Summarization slow
- Check OpenAI/Anthropic API rate limits
- Scale AI Summarizer service
- Enable Redis caching for summaries

## 📝 License

MIT License - See LICENSE file for details

## 🤝 Support

For issues and questions:
- GitHub Issues: <repository-issues-url>
- Documentation: <documentation-url>
- Email: support@example.com

## 🗺️ Roadmap

- [x] Telegram integration
- [x] Draft response configuration (tone, length, signature)
- [x] Thread context for multi-threaded emails
- [x] Startup email processing (last 24 hours)
- [x] Summary order preference setting
- [x] Multiple AI provider support (6 providers)
- [ ] Support for multiple email providers (Outlook, Yahoo)
- [ ] Slack integration
- [ ] Mobile app (iOS/Android)
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Voice message summaries
- [ ] Calendar integration
- [ ] Email classification and categorization
- [ ] Auto-reply capabilities
