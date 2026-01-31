# API Documentation

## Overview
This document provides comprehensive API documentation for the Email WhatsApp Service.

## Base URL
```
Production: https://api.email-service.example.com
Development: http://localhost:3000
```

## Authentication
All authenticated endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Endpoints

### Authentication

#### `GET /api/auth/google`
Get Google OAuth authorization URL.

**Response:**
```json
{
  "authUrl": "https://accounts.google.com/o/oauth2/v2/auth?..."
}
```

#### `POST /api/auth/google/callback`
Handle Google OAuth callback and login user.

**Request Body:**
```json
{
  "code": "authorization_code_from_google"
}
```

**Response:**
```json
{
  "success": true,
  "token": "jwt_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "name": "User Name",
    "profilePicture": "https://..."
  }
}
```

### User Management

#### `GET /api/users/profile`
Get authenticated user profile.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "User Name",
    "timezone": "America/New_York",
    "notificationsEnabled": true,
    "preferences": {
      "emailCheckInterval": 60,
      "summaryLength": "medium",
      "enableDraftResponses": true
    }
  }
}
```

#### `PUT /api/users/profile`
Update user profile.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Updated Name",
  "timezone": "America/Los_Angeles",
  "latitude": 34.0522,
  "longitude": -118.2437
}
```

#### `GET /api/users/settings`
Get user settings.

#### `PUT /api/users/settings`
Update user settings.

**Request Body:**
```json
{
  "notificationsEnabled": true,
  "preferences": {
    "emailCheckInterval": 30,
    "summaryLength": "short",
    "language": "en",
    "enableDraftResponses": true
  }
}
```

### Filter Rules

#### `GET /api/filters`
Get all filter rules for authenticated user.

**Response:**
```json
{
  "success": true,
  "filters": {
    "whitelistEmails": [...],
    "whitelistPhrases": [...],
    "blacklistEmails": [...],
    "blacklistPhrases": [...]
  },
  "total": 10
}
```

#### `POST /api/filters`
Create new filter rule.

**Request Body:**
```json
{
  "type": "whitelist_email",
  "value": "important@example.com",
  "priority": 1,
  "isCaseSensitive": false,
  "isRegex": false,
  "description": "Important client emails"
}
```

**Filter Types:**
- `whitelist_email`: Email address to always allow
- `whitelist_phrase`: Phrase that marks email as important
- `blacklist_email`: Email address to always block
- `blacklist_phrase`: Phrase that marks email to filter out

**Priority Levels:**
1. Highest (whitelisted phrases)
2. High (whitelisted emails)
3. Medium (blacklisted phrases)
4. Low (blacklisted emails)

#### `PUT /api/filters/:id`
Update filter rule.

**Request Body:**
```json
{
  "value": "updated_value",
  "isActive": true,
  "description": "Updated description"
}
```

#### `DELETE /api/filters/:id`
Delete filter rule.

#### Convenience Endpoints

**`POST /api/filters/whitelist/emails`**
```json
{ "email": "important@example.com" }
```

**`POST /api/filters/whitelist/phrases`**
```json
{ "phrase": "urgent" }
```

**`POST /api/filters/blacklist/emails`**
```json
{ "email": "spam@example.com" }
```

**`POST /api/filters/blacklist/phrases`**
```json
{ "phrase": "unsubscribe" }
```

### WhatsApp Configuration

#### `GET /api/whatsapp/config`
Get WhatsApp configuration.

**Response:**
```json
{
  "success": true,
  "configured": true,
  "config": {
    "id": "uuid",
    "phoneNumberId": "123456789",
    "businessAccountId": "987654321",
    "recipientPhoneNumber": "+1234567890",
    "isActive": true,
    "deliveryEnabled": true,
    "controls": {
      "paused": false,
      "quietHoursStart": "22:00",
      "quietHoursEnd": "08:00"
    },
    "messagesSentToday": 15,
    "dailyMessageLimit": 100
  }
}
```

#### `POST /api/whatsapp/config`
Create or update WhatsApp configuration.

**Request Body:**
```json
{
  "accessToken": "your_whatsapp_access_token",
  "phoneNumberId": "123456789",
  "businessAccountId": "987654321",
  "recipientPhoneNumber": "+1234567890"
}
```

#### `PUT /api/whatsapp/config`
Update WhatsApp configuration.

**Request Body:**
```json
{
  "deliveryEnabled": true,
  "dailyMessageLimit": 150,
  "controls": {
    "quietHoursStart": "23:00",
    "quietHoursEnd": "07:00"
  }
}
```

#### `POST /api/whatsapp/test`
Send test WhatsApp message.

**Request Body (optional):**
```json
{
  "message": "Custom test message"
}
```

#### `GET /api/whatsapp/status`
Check WhatsApp connection status.

#### `POST /api/whatsapp/pause`
Pause WhatsApp notifications.

**Request Body (optional):**
```json
{
  "duration": 60  // Duration in minutes
}
```

#### `POST /api/whatsapp/resume`
Resume WhatsApp notifications.

### Email Management

#### `GET /api/emails`
Get user's processed emails.

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)
- `status`: Filter by status (pending, processing, summarized, filtered, sent, failed)

**Response:**
```json
{
  "success": true,
  "emails": [
    {
      "id": "uuid",
      "from": "sender@example.com",
      "subject": "Email Subject",
      "snippet": "Email preview...",
      "summary": "AI-generated summary",
      "status": "summarized",
      "wasFiltered": false,
      "receivedAt": "2026-01-23T10:00:00Z",
      "priority": 1
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "pages": 5
  }
}
```

#### `GET /api/emails/:id`
Get detailed email information.

**Response:**
```json
{
  "success": true,
  "email": {
    "id": "uuid",
    "messageId": "gmail_message_id",
    "from": "sender@example.com",
    "subject": "Email Subject",
    "bodyText": "Full email body...",
    "summary": "AI summary",
    "draftResponse": "AI-generated draft response",
    "status": "summarized",
    "filterMatches": {
      "whitelistPhrases": ["urgent"],
      "blacklistPhrases": []
    },
    "priority": 1,
    "notifications": [
      {
        "id": "uuid",
        "status": "sent",
        "sentAt": "2026-01-23T10:05:00Z"
      }
    ]
  }
}
```

#### `GET /api/emails/:id/summary`
Get email summary only.

#### `POST /api/emails/:id/draft`
Generate draft response for email.

**Request Body (optional):**
```json
{
  "context": "Additional context for AI to consider"
}
```

#### `POST /api/emails/sync`
Force immediate email sync.

#### `GET /api/emails/stats/overview`
Get email statistics.

**Response:**
```json
{
  "success": true,
  "stats": {
    "total": 500,
    "filtered": 100,
    "summarized": 350,
    "today": 25,
    "passedFilter": 400
  }
}
```

## WhatsApp Commands

Users can send these commands via WhatsApp:

- `PAUSE`: Pause notifications
- `RESUME`: Resume notifications
- `SUMMARY`: Get latest email summaries
- `STATUS`: View current settings
- `HELP`: Show available commands

## Error Responses

All error responses follow this format:
```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "stack": "Stack trace (development only)"
  }
}
```

### Common Error Codes

- `400`: Bad Request - Invalid input
- `401`: Unauthorized - Missing or invalid token
- `403`: Forbidden - Insufficient permissions
- `404`: Not Found - Resource doesn't exist
- `409`: Conflict - Resource already exists
- `429`: Too Many Requests - Rate limit exceeded
- `500`: Internal Server Error - Server-side error

## Rate Limiting

- General API: 100 requests per 15 minutes
- Authentication: 5 requests per 15 minutes
- API Endpoints: 60 requests per minute per user

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1674567890
```

## Webhooks

### WhatsApp Webhook
**Endpoint:** `POST /webhook`

Receives WhatsApp message status updates and incoming messages.

**Verification:** `GET /webhook?hub.mode=subscribe&hub.verify_token=TOKEN&hub.challenge=CHALLENGE`

## Best Practices

1. **Token Security**: Store JWT tokens securely, never expose in client-side code
2. **Error Handling**: Always handle error responses appropriately
3. **Rate Limiting**: Implement exponential backoff when rate limited
4. **Pagination**: Use pagination for large datasets
5. **Webhooks**: Verify webhook signatures for security

## SDK Examples

### JavaScript/TypeScript
```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: 'https://api.email-service.example.com',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Get user profile
const profile = await api.get('/api/users/profile');

// Create filter
await api.post('/api/filters', {
  type: 'whitelist_email',
  value: 'important@example.com'
});
```

### Python
```python
import requests

headers = {'Authorization': f'Bearer {token}'}
base_url = 'https://api.email-service.example.com'

# Get emails
response = requests.get(
    f'{base_url}/api/emails',
    headers=headers,
    params={'page': 1, 'limit': 20}
)
emails = response.json()
```
