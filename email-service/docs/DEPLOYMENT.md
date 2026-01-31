# Deployment Guide

## Prerequisites

- Docker and Docker Compose
- Kubernetes cluster (for production)
- kubectl configured
- Node.js 18+ (for local development)
- PostgreSQL 15+
- Redis 7+
- RabbitMQ 3+

## Environment Setup

1. **Clone the repository:**
```bash
git clone <repository-url>
cd email-service
```

2. **Copy environment file:**
```bash
cp .env.example .env
```

3. **Configure environment variables:**
Edit `.env` with your credentials:
- Google OAuth credentials
- AI Provider API keys (at least one: OpenAI, Anthropic, Gemini, xAI, DeepSeek, ZAI)
- WhatsApp Business API credentials (optional)
- Telegram Bot Token (optional)
- Database credentials
- JWT secret
- Encryption key

## Database Migrations

After initial setup, run the following migrations to ensure all tables are up to date:

```bash
# Run initial schema
psql -h localhost -U postgres -d email_whatsapp_service -f database/init/001_schema.sql

# Run AI and Telegram configs
psql -h localhost -U postgres -d email_whatsapp_service -f database/init/002_add_ai_telegram_configs.sql

# Run migrations
psql -h localhost -U postgres -d email_whatsapp_service -f database/migrations/001_add_multiple_ai_keys.sql
psql -h localhost -U postgres -d email_whatsapp_service -f database/migrations/002_fix_profile_picture_column.sql
psql -h localhost -U postgres -d email_whatsapp_service -f database/migrations/003_add_ai_config_draft_settings.sql
```

## Local Development

### Using Docker Compose

1. **Start all services:**
```bash
docker-compose up -d
```

2. **View logs:**
```bash
docker-compose logs -f
```

3. **Stop services:**
```bash
docker-compose down
```

### Manual Setup

1. **Install dependencies:**
```bash
npm run install:all
```

2. **Start infrastructure:**
```bash
# Start PostgreSQL
docker run -d --name postgres -p 5432:5432 \
  -e POSTGRES_DB=email_whatsapp_service \
  -e POSTGRES_PASSWORD=postgres \
  postgres:15-alpine

# Start Redis
docker run -d --name redis -p 6379:6379 redis:7-alpine

# Start RabbitMQ
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 \
  rabbitmq:3-management-alpine
```

3. **Run database migrations:**
```bash
psql -h localhost -U postgres -d email_whatsapp_service -f database/init/001_schema.sql
```

4. **Start services in development mode:**
```bash
npm run dev
```

Services will be available at:
- Frontend: http://localhost:3001
- API Gateway: http://localhost:3000
- RabbitMQ Management: http://localhost:15672

## Production Deployment

### Docker

1. **Build images:**
```bash
chmod +x scripts/build.sh
./scripts/build.sh
```

2. **Tag and push to registry:**
```bash
docker tag email-service/api-gateway:latest your-registry/email-service/api-gateway:latest
docker push your-registry/email-service/api-gateway:latest
# Repeat for all services
```

3. **Deploy with Docker Compose:**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Kubernetes

1. **Update secrets:**
Edit `k8s/secrets.yaml` with your actual credentials.

2. **Deploy to Kubernetes:**
```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

3. **Monitor deployment:**
```bash
kubectl get pods -n email-service -w
```

4. **Check service status:**
```bash
kubectl get services -n email-service
kubectl get ingress -n email-service
```

### AWS Deployment

1. **Set up EKS cluster:**
```bash
eksctl create cluster --name email-service-cluster --region us-east-1
```

2. **Configure kubectl:**
```bash
aws eks update-kubeconfig --name email-service-cluster --region us-east-1
```

3. **Deploy:**
```bash
./scripts/deploy.sh
```

4. **Set up Load Balancer:**
```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.2/deploy/static/provider/aws/deploy.yaml
```

### GCP Deployment

1. **Create GKE cluster:**
```bash
gcloud container clusters create email-service-cluster \
  --zone us-central1-a \
  --num-nodes 3
```

2. **Get credentials:**
```bash
gcloud container clusters get-credentials email-service-cluster --zone us-central1-a
```

3. **Deploy:**
```bash
./scripts/deploy.sh
```

### Azure Deployment

1. **Create AKS cluster:**
```bash
az aks create \
  --resource-group email-service-rg \
  --name email-service-cluster \
  --node-count 3 \
  --generate-ssh-keys
```

2. **Get credentials:**
```bash
az aks get-credentials --resource-group email-service-rg --name email-service-cluster
```

3. **Deploy:**
```bash
./scripts/deploy.sh
```

## SSL/TLS Setup

### Using Let's Encrypt with cert-manager

1. **Install cert-manager:**
```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml
```

2. **Create ClusterIssuer:**
```yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: your-email@example.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
    - http01:
        ingress:
          class: nginx
```

3. **Apply:**
```bash
kubectl apply -f cluster-issuer.yaml
```

## Monitoring and Logging

### Prometheus and Grafana

1. **Install Prometheus:**
```bash
helm install prometheus prometheus-community/prometheus
```

2. **Install Grafana:**
```bash
helm install grafana grafana/grafana
```

3. **Access Grafana:**
```bash
kubectl port-forward service/grafana 3000:80
```

### ELK Stack

1. **Deploy Elasticsearch:**
```bash
kubectl apply -f monitoring/elasticsearch.yaml
```

2. **Deploy Logstash:**
```bash
kubectl apply -f monitoring/logstash.yaml
```

3. **Deploy Kibana:**
```bash
kubectl apply -f monitoring/kibana.yaml
```

## Backup and Recovery

### Database Backup

1. **Create backup:**
```bash
kubectl exec -it postgres-0 -n email-service -- \
  pg_dump -U postgres email_whatsapp_service > backup.sql
```

2. **Restore backup:**
```bash
kubectl exec -i postgres-0 -n email-service -- \
  psql -U postgres email_whatsapp_service < backup.sql
```

### Automated Backups

Set up CronJob:
```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: postgres-backup
spec:
  schedule: "0 2 * * *"  # Daily at 2 AM
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: postgres:15-alpine
            command:
            - /bin/sh
            - -c
            - pg_dump -h postgres-service -U postgres email_whatsapp_service | gzip > /backups/backup-$(date +%Y%m%d).sql.gz
```

## Scaling

### Horizontal Pod Autoscaling

Autoscalers are already configured in the deployment files. Monitor with:
```bash
kubectl get hpa -n email-service
```

### Manual Scaling

```bash
# Scale API Gateway
kubectl scale deployment api-gateway --replicas=5 -n email-service

# Scale AI Summarizer
kubectl scale deployment ai-summarizer --replicas=3 -n email-service
```

## Troubleshooting

### Check Pod Status
```bash
kubectl get pods -n email-service
kubectl describe pod <pod-name> -n email-service
```

### View Logs
```bash
kubectl logs -f deployment/api-gateway -n email-service
kubectl logs -f deployment/email-processor -n email-service
```

### Database Connection Issues
```bash
kubectl exec -it postgres-0 -n email-service -- psql -U postgres
```

### Redis Connection Issues
```bash
kubectl exec -it redis-0 -n email-service -- redis-cli
```

### RabbitMQ Issues
```bash
kubectl port-forward service/rabbitmq-service 15672:15672 -n email-service
# Access management UI at http://localhost:15672
```

## Performance Optimization

1. **Enable Redis caching** for email summaries
2. **Increase RabbitMQ prefetch** for faster message processing
3. **Optimize database** with proper indexing
4. **Use CDN** for frontend assets
5. **Enable gzip compression** in Nginx

## Security Checklist

- [ ] Update all secrets in `k8s/secrets.yaml`
- [ ] Enable SSL/TLS certificates
- [ ] Configure network policies
- [ ] Set up pod security policies
- [ ] Enable audit logging
- [ ] Regular security updates
- [ ] Backup encryption keys
- [ ] Monitor suspicious activities
- [ ] Validate WhatsApp Business API token is not expired
- [ ] Verify Telegram bot tokens are secure
- [ ] Ensure AI provider API keys have appropriate rate limits

## Health Checks

All services expose `/health` endpoints:
- API Gateway: http://api-gateway:3000/health
- WhatsApp Service: http://whatsapp-service:3002/health
- Telegram Service: (internal)
- Email Processor: (internal)
- AI Summarizer: (internal)

## Service Startup Behavior

When services start:
1. **Email Processor**: Fetches last 24 hours of emails for all active accounts
2. **All Services**: Connect to PostgreSQL, Redis, and RabbitMQ
3. **Health Checks**: Available after successful database connection

## Kubernetes Services Deployed

| Service | Replicas | Description |
|---------|----------|-------------|
| api-gateway | 3 | Main API entry point |
| email-processor | 2 | Gmail monitoring |
| ai-summarizer | 2 | AI processing |
| whatsapp-service | 2 | WhatsApp notifications |
| telegram-service | 2 | Telegram notifications |
| frontend | 2 | Next.js dashboard |
| postgres | 1 | Database |
| redis | 1 | Cache |
| rabbitmq | 1 | Message queue |

## Updating Services

1. **Build new images:**
```bash
./scripts/build.sh
```

2. **Push to registry:**
```bash
docker push your-registry/email-service/api-gateway:latest
```

3. **Rolling update:**
```bash
kubectl rollout restart deployment/api-gateway -n email-service
kubectl rollout status deployment/api-gateway -n email-service
```

4. **Rollback if needed:**
```bash
kubectl rollout undo deployment/api-gateway -n email-service
```
