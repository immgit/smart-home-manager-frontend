#!/bin/bash
# Smart Home Frontend - Cloud Run Deployment Commands
# This file contains all commands to deploy the Next.js frontend to Google Cloud Run
# Run each section step by step and verify before moving to the next

set -e

echo "=========================================="
echo "Smart Home Frontend - Cloud Run Deployment"
echo "=========================================="
echo ""
echo "⚠️  IMPORTANT: This script is for reference only!"
echo "    Review and run commands manually, section by section."
echo "    Update the variables with your actual values."
echo ""

# ============================================
# SECTION 1: Set Environment Variables
# ============================================
echo "SECTION 1: Set Environment Variables"
echo "Run these commands to set your environment variables:"
echo ""
cat <<'EOF'
export PROJECT_ID="smart-home-prod"
export REGION="us-central1"
export SERVICE_NAME="smart-home-frontend"
export IMAGE_NAME="smart-home-frontend"
export ARTIFACT_REGISTRY="us-central1-docker.pkg.dev"
export IMAGE_REPO="${ARTIFACT_REGISTRY}/${PROJECT_ID}/smart-home/${IMAGE_NAME}"

# Backend API URL (update with your actual backend URL)
# This can be the GKE LoadBalancer IP or your custom domain
export BACKEND_URL="http://YOUR_BACKEND_IP"
# Or if you have a domain:
# export BACKEND_URL="https://api.yourdomain.com"

# Verify settings
echo "PROJECT_ID: $PROJECT_ID"
echo "REGION: $REGION"
echo "SERVICE_NAME: $SERVICE_NAME"
echo "IMAGE_REPO: $IMAGE_REPO"
echo "BACKEND_URL: $BACKEND_URL"
EOF
echo ""
read -p "Press Enter after setting environment variables..."
echo ""

# ============================================
# SECTION 2: GCP Project Setup
# ============================================
echo "SECTION 2: GCP Project Setup"
echo "Run these commands to set up your GCP project:"
echo ""
cat <<'EOF'
# Authenticate with GCP
gcloud auth login

# Set the project
gcloud config set project $PROJECT_ID

# Enable required APIs
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com

# Verify enabled services
gcloud services list --enabled | grep -E 'run|artifact|build'
EOF
echo ""
read -p "Press Enter after completing GCP project setup..."
echo ""

# ============================================
# SECTION 3: Create/Verify Artifact Registry
# ============================================
echo "SECTION 3: Create or Verify Artifact Registry"
echo ""
cat <<'EOF'
# Check if repository exists
gcloud artifacts repositories list --location=$REGION | grep smart-home

# If it doesn't exist, create it
gcloud artifacts repositories create smart-home \
  --repository-format=docker \
  --location=$REGION \
  --description="Smart Home Manager container images"

# Configure Docker authentication
gcloud auth configure-docker ${ARTIFACT_REGISTRY}

# Verify configuration
docker-credential-gcr list
EOF
echo ""
read -p "Press Enter after setting up Artifact Registry..."
echo ""

# ============================================
# SECTION 4: Build Docker Image Locally
# ============================================
echo "SECTION 4: Build Docker Image Locally"
echo ""
cat <<'EOF'
# Navigate to frontend directory
cd /home/immgit/cursor-projects/app3-devops/smart-home-manager/frontend

# Build the Docker image
# Note: BACKEND_URL is set at build time for Next.js
docker build \
  --build-arg NEXT_PUBLIC_API_URL=$BACKEND_URL \
  -t ${IMAGE_REPO}:latest \
  -t ${IMAGE_REPO}:v1.0.0 \
  .

# Verify image was built
docker images | grep smart-home-frontend

# Optional: Test image locally before pushing
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=$BACKEND_URL \
  ${IMAGE_REPO}:latest

# Test in browser: http://localhost:3000
# Press Ctrl+C to stop when done testing
EOF
echo ""
read -p "Press Enter after building Docker image..."
echo ""

# ============================================
# SECTION 5: Push Image to Artifact Registry
# ============================================
echo "SECTION 5: Push Image to Artifact Registry"
echo ""
cat <<'EOF'
# Push the latest tag
docker push ${IMAGE_REPO}:latest

# Push the versioned tag
docker push ${IMAGE_REPO}:v1.0.0

# Verify image in registry
gcloud artifacts docker images list ${ARTIFACT_REGISTRY}/${PROJECT_ID}/smart-home

# Get image details
gcloud artifacts docker images describe ${IMAGE_REPO}:latest
EOF
echo ""
read -p "Press Enter after pushing image..."
echo ""

# ============================================
# SECTION 6: Deploy to Cloud Run (First Time)
# ============================================
echo "SECTION 6: Deploy to Cloud Run (First Time)"
echo ""
cat <<'EOF'
# Deploy the service
gcloud run deploy $SERVICE_NAME \
  --image ${IMAGE_REPO}:latest \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --port 3000 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 1 \
  --max-instances 10 \
  --set-env-vars "NEXT_PUBLIC_API_URL=${BACKEND_URL},NODE_ENV=production" \
  --timeout 300 \
  --concurrency 80 \
  --service-account default

# Wait for deployment to complete
echo "Waiting for deployment..."
sleep 10

# Get the service URL
export SERVICE_URL=$(gcloud run services describe $SERVICE_NAME \
  --region $REGION \
  --format 'value(status.url)')

echo ""
echo "✅ Frontend deployed successfully!"
echo "URL: $SERVICE_URL"
echo ""
EOF
echo ""
read -p "Press Enter after deploying to Cloud Run..."
echo ""

# ============================================
# SECTION 7: Test the Deployment
# ============================================
echo "SECTION 7: Test the Deployment"
echo ""
cat <<'EOF'
# Get service URL if not already set
export SERVICE_URL=$(gcloud run services describe $SERVICE_NAME \
  --region $REGION \
  --format 'value(status.url)')

echo "Service URL: $SERVICE_URL"

# Test the service
curl -I $SERVICE_URL

# Open in browser
echo "Opening in browser..."
xdg-open $SERVICE_URL 2>/dev/null || open $SERVICE_URL 2>/dev/null || echo "Open manually: $SERVICE_URL"

# Check service status
gcloud run services describe $SERVICE_NAME --region $REGION

# View logs
gcloud run services logs read $SERVICE_NAME --region $REGION --limit 50
EOF
echo ""
read -p "Press Enter after testing..."
echo ""

# ============================================
# SECTION 8: Update CORS on Backend
# ============================================
echo "SECTION 8: Update CORS on Backend"
echo "IMPORTANT: Your backend needs to allow requests from the Cloud Run URL"
echo ""
cat <<'EOF'
# Get your frontend URL
export SERVICE_URL=$(gcloud run services describe $SERVICE_NAME \
  --region $REGION \
  --format 'value(status.url)')

echo "Add this URL to your backend CORS origins:"
echo $SERVICE_URL

# If using Helm for backend, update values.yaml:
# config:
#   corsOrigins: "https://your-cloud-run-url.run.app,https://yourdomain.com"

# Then upgrade the backend deployment:
# helm upgrade smart-home-backend smart-home-backend \
#   --set config.corsOrigins="$SERVICE_URL" \
#   -n smart-home
EOF
echo ""
read -p "Press Enter after updating backend CORS..."
echo ""

# ============================================
# SECTION 9: Set Up Custom Domain (Optional)
# ============================================
echo "SECTION 9: Set Up Custom Domain (Optional)"
echo "Skip this if you don't have a domain yet"
echo ""
cat <<'EOF'
# Map custom domain to Cloud Run service
gcloud run domain-mappings create \
  --service $SERVICE_NAME \
  --domain app.yourdomain.com \
  --region $REGION

# Get DNS records to configure
gcloud run domain-mappings describe \
  --domain app.yourdomain.com \
  --region $REGION

# Add the DNS records shown to your domain provider
# Usually:
# - Type: CNAME
# - Name: app
# - Value: ghs.googlehosted.com

# Verify domain mapping
gcloud run domain-mappings list --region $REGION

# SSL certificate is automatically provisioned by Google
# It may take 15-60 minutes to be ready
EOF
echo ""
read -p "Press Enter after setting up custom domain (or skip)..."
echo ""

# ============================================
# SECTION 10: Update Deployment (New Version)
# ============================================
echo "SECTION 10: Update Deployment (New Version)"
echo "Use these commands for future updates"
echo ""
cat <<'EOF'
# Build new version
cd /home/immgit/cursor-projects/app3-devops/smart-home-manager/frontend

# Increment version number
export NEW_VERSION="v1.0.1"

docker build \
  --build-arg NEXT_PUBLIC_API_URL=$BACKEND_URL \
  -t ${IMAGE_REPO}:${NEW_VERSION} \
  -t ${IMAGE_REPO}:latest \
  .

# Push new version
docker push ${IMAGE_REPO}:${NEW_VERSION}
docker push ${IMAGE_REPO}:latest

# Deploy new version to Cloud Run
gcloud run deploy $SERVICE_NAME \
  --image ${IMAGE_REPO}:${NEW_VERSION} \
  --region $REGION

# Or update with new environment variables
gcloud run services update $SERVICE_NAME \
  --update-env-vars "NEXT_PUBLIC_API_URL=${BACKEND_URL}" \
  --region $REGION

# View revision history
gcloud run revisions list --service $SERVICE_NAME --region $REGION
EOF
echo ""
read -p "Press Enter after learning about updates..."
echo ""

# ============================================
# SECTION 11: Rollback (If Needed)
# ============================================
echo "SECTION 11: Rollback to Previous Version"
echo ""
cat <<'EOF'
# List all revisions
gcloud run revisions list \
  --service $SERVICE_NAME \
  --region $REGION

# Route traffic to a specific revision
gcloud run services update-traffic $SERVICE_NAME \
  --to-revisions REVISION_NAME=100 \
  --region $REGION

# Or rollback to previous image version
gcloud run deploy $SERVICE_NAME \
  --image ${IMAGE_REPO}:v1.0.0 \
  --region $REGION
EOF
echo ""
read -p "Press Enter after learning about rollbacks..."
echo ""

# ============================================
# SECTION 12: Configure Advanced Settings
# ============================================
echo "SECTION 12: Configure Advanced Settings"
echo ""
cat <<'EOF'
# Update resource limits
gcloud run services update $SERVICE_NAME \
  --memory 1Gi \
  --cpu 2 \
  --region $REGION

# Update scaling settings
gcloud run services update $SERVICE_NAME \
  --min-instances 2 \
  --max-instances 20 \
  --region $REGION

# Update timeout
gcloud run services update $SERVICE_NAME \
  --timeout 600 \
  --region $REGION

# Update concurrency
gcloud run services update $SERVICE_NAME \
  --concurrency 100 \
  --region $REGION

# Add more environment variables
gcloud run services update $SERVICE_NAME \
  --update-env-vars "KEY1=value1,KEY2=value2" \
  --region $REGION

# Use secrets from Secret Manager
gcloud run services update $SERVICE_NAME \
  --update-secrets "MY_SECRET=secret-name:latest" \
  --region $REGION
EOF
echo ""
read -p "Press Enter after reviewing advanced settings..."
echo ""

# ============================================
# SECTION 13: Monitoring and Logging
# ============================================
echo "SECTION 13: Monitoring and Logging"
echo ""
cat <<'EOF'
# View service logs (live)
gcloud run services logs tail $SERVICE_NAME --region $REGION

# View logs (last 100 lines)
gcloud run services logs read $SERVICE_NAME \
  --region $REGION \
  --limit 100

# View metrics in Cloud Console
echo "View metrics at:"
echo "https://console.cloud.google.com/run/detail/${REGION}/${SERVICE_NAME}/metrics?project=${PROJECT_ID}"

# Get service details
gcloud run services describe $SERVICE_NAME \
  --region $REGION \
  --format yaml

# List all Cloud Run services
gcloud run services list --region $REGION
EOF
echo ""
read -p "Press Enter after reviewing monitoring..."
echo ""

# ============================================
# SECTION 14: Cost Optimization
# ============================================
echo "SECTION 14: Cost Optimization Tips"
echo ""
cat <<'EOF'
# Scale to zero when no traffic (saves money)
gcloud run services update $SERVICE_NAME \
  --min-instances 0 \
  --region $REGION

# Use 2nd generation execution environment (better cold start)
gcloud run services update $SERVICE_NAME \
  --execution-environment gen2 \
  --region $REGION

# Reduce memory if not needed
gcloud run services update $SERVICE_NAME \
  --memory 256Mi \
  --region $REGION

# View estimated costs
echo "View billing at:"
echo "https://console.cloud.google.com/billing"

# Current Cloud Run pricing (as of 2024):
# - CPU: $0.00002400 per vCPU-second
# - Memory: $0.00000250 per GiB-second
# - Requests: $0.40 per million requests
# - Free tier: 2 million requests/month
EOF
echo ""
read -p "Press Enter after reviewing cost optimization..."
echo ""

# ============================================
# SECTION 15: Useful Management Commands
# ============================================
echo "SECTION 15: Useful Management Commands"
echo ""
cat <<'EOF'
# Delete a service
gcloud run services delete $SERVICE_NAME --region $REGION

# List all revisions
gcloud run revisions list --service $SERVICE_NAME --region $REGION

# Delete old revisions (keep last 3)
gcloud run revisions list --service $SERVICE_NAME --region $REGION \
  --sort-by=~metadata.creationTimestamp \
  --limit=100 \
  --format="value(metadata.name)" | tail -n +4 | while read revision; do
    gcloud run revisions delete $revision --region $REGION --quiet
  done

# Get service URL
gcloud run services describe $SERVICE_NAME \
  --region $REGION \
  --format 'value(status.url)'

# Test service health
curl -I $(gcloud run services describe $SERVICE_NAME \
  --region $REGION \
  --format 'value(status.url)')

# Export service configuration
gcloud run services describe $SERVICE_NAME \
  --region $REGION \
  --format yaml > service-config.yaml
EOF
echo ""

echo "=========================================="
echo "Deployment commands reference complete!"
echo ""
echo "Quick summary of what you need:"
echo "1. Set environment variables (Section 1)"
echo "2. Enable GCP APIs (Section 2)"
echo "3. Build Docker image (Section 4)"
echo "4. Push to Artifact Registry (Section 5)"
echo "5. Deploy to Cloud Run (Section 6)"
echo "6. Update backend CORS (Section 8)"
echo "7. Test your application"
echo ""
echo "Estimated costs:"
echo "- ~$5-15/month for low traffic"
echo "- Free tier covers 2M requests/month"
echo "- Scales to zero when not in use"
echo "=========================================="

