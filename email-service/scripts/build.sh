#!/bin/bash

# Build all Docker images
echo "Building Docker images..."

# API Gateway
echo "Building API Gateway..."
cd services/api-gateway
docker build -t email-service/api-gateway:latest .

# Email Processor
echo "Building Email Processor..."
cd ../email-processor
docker build -t email-service/email-processor:latest .

# AI Summarizer
echo "Building AI Summarizer..."
cd ../ai-summarizer
docker build -t email-service/ai-summarizer:latest .

# WhatsApp Service
echo "Building WhatsApp Service..."
cd ../whatsapp-service
docker build -t email-service/whatsapp-service:latest .

# Frontend
echo "Building Frontend..."
cd ../../frontend
docker build -t email-service/frontend:latest .

echo "✅ All images built successfully!"

# Tag images for registry (update with your registry)
echo ""
echo "To push to registry, run:"
echo "docker tag email-service/api-gateway:latest YOUR_REGISTRY/email-service/api-gateway:latest"
echo "docker tag email-service/email-processor:latest YOUR_REGISTRY/email-service/email-processor:latest"
echo "docker tag email-service/ai-summarizer:latest YOUR_REGISTRY/email-service/ai-summarizer:latest"
echo "docker tag email-service/whatsapp-service:latest YOUR_REGISTRY/email-service/whatsapp-service:latest"
echo "docker tag email-service/frontend:latest YOUR_REGISTRY/email-service/frontend:latest"
echo ""
echo "Then push:"
echo "docker push YOUR_REGISTRY/email-service/api-gateway:latest"
echo "docker push YOUR_REGISTRY/email-service/email-processor:latest"
echo "docker push YOUR_REGISTRY/email-service/ai-summarizer:latest"
echo "docker push YOUR_REGISTRY/email-service/whatsapp-service:latest"
echo "docker push YOUR_REGISTRY/email-service/frontend:latest"
