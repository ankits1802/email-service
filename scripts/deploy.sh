#!/bin/bash

# Deploy to Kubernetes
echo "Deploying Email WhatsApp Service to Kubernetes..."

# Create namespace
echo "Creating namespace..."
kubectl apply -f k8s/configmap.yaml

# Apply secrets (update secrets.yaml with your actual secrets first!)
echo "Applying secrets..."
kubectl apply -f k8s/secrets.yaml

# Deploy infrastructure
echo "Deploying PostgreSQL..."
kubectl apply -f k8s/postgres.yaml

echo "Deploying Redis..."
kubectl apply -f k8s/redis.yaml

echo "Deploying RabbitMQ..."
kubectl apply -f k8s/rabbitmq.yaml

# Wait for infrastructure to be ready
echo "Waiting for infrastructure to be ready..."
kubectl wait --for=condition=ready pod -l app=postgres -n email-service --timeout=120s
kubectl wait --for=condition=ready pod -l app=redis -n email-service --timeout=120s
kubectl wait --for=condition=ready pod -l app=rabbitmq -n email-service --timeout=120s

# Deploy services
echo "Deploying microservices..."
kubectl apply -f k8s/api-gateway.yaml
kubectl apply -f k8s/services.yaml
kubectl apply -f k8s/frontend.yaml

# Wait for services to be ready
echo "Waiting for services to be ready..."
kubectl wait --for=condition=ready pod -l app=api-gateway -n email-service --timeout=180s

echo "✅ Deployment complete!"
echo ""
echo "Check deployment status:"
echo "kubectl get pods -n email-service"
echo "kubectl get services -n email-service"
echo ""
echo "View logs:"
echo "kubectl logs -f deployment/api-gateway -n email-service"
echo ""
echo "Access services:"
echo "kubectl port-forward -n email-service service/frontend-service 3001:3001"
echo "kubectl port-forward -n email-service service/api-gateway-service 3000:3000"
