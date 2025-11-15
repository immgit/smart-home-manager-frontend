# Quick Deploy - Frontend to Cloud Run

This is a condensed version for quick deployment. For full details, see `DEPLOY_TO_CLOUD_RUN.sh`.

## Prerequisites

- Google Cloud account with billing enabled
- `gcloud` CLI installed and authenticated
- Docker installed and running
- Backend already deployed (you need the backend URL)

## Quick Start (5 Steps)

### Step 1: Set Variables

```bash
export PROJECT_ID="smart-home-prod"
export REGION="us-central1"
export BACKEND_URL="http://YOUR_BACKEND_IP"  # Get this from: kubectl get svc -n smart-home
```

### Step 2: Enable APIs & Create Registry

```bash
# Set project
gcloud config set project $PROJECT_ID

# Enable APIs
gcloud services enable run.googleapis.com artifactregistry.googleapis.com

# Create/verify Artifact Registry
gcloud artifacts repositories create smart-home \
  --repository-format=docker \
  --location=$REGION \
  --description="Smart Home images" 2>/dev/null || echo "Repository exists"

# Configure Docker
gcloud auth configure-docker ${REGION}-docker.pkg.dev
```

### Step 3: Build & Push Image

```bash
cd /home/immgit/cursor-projects/app3-devops/smart-home-manager/frontend

# Build image with backend URL
docker build \
  --build-arg NEXT_PUBLIC_API_URL=$BACKEND_URL \
  -t ${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home/smart-home-frontend:latest \
  .

# Push to registry
docker push ${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home/smart-home-frontend:latest
```

### Step 4: Deploy to Cloud Run

```bash
gcloud run deploy smart-home-frontend \
  --image ${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home/smart-home-frontend:latest \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --port 3000 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 1 \
  --max-instances 10 \
  --set-env-vars "NEXT_PUBLIC_API_URL=${BACKEND_URL},NODE_ENV=production" \
  --timeout 300
```

### Step 5: Update Backend CORS

```bash
# Get your frontend URL
export FRONTEND_URL=$(gcloud run services describe smart-home-frontend \
  --region $REGION \
  --format 'value(status.url)')

echo "Frontend URL: $FRONTEND_URL"
echo ""
echo "⚠️  IMPORTANT: Add this URL to your backend CORS origins!"
echo ""
echo "Update backend/k8s/helm/smart-home-backend/values.yaml:"
echo "  config:"
echo "    corsOrigins: \"$FRONTEND_URL,https://yourdomain.com\""
echo ""
echo "Then upgrade backend:"
echo "  helm upgrade smart-home-backend smart-home-backend -n smart-home"
```

## Test Deployment

```bash
# Get URL
gcloud run services describe smart-home-frontend \
  --region $REGION \
  --format 'value(status.url)'

# Test
curl -I $(gcloud run services describe smart-home-frontend \
  --region $REGION \
  --format 'value(status.url)')

# View logs
gcloud run services logs tail smart-home-frontend --region $REGION
```

## Update (New Version)

```bash
# Build new version
docker build \
  --build-arg NEXT_PUBLIC_API_URL=$BACKEND_URL \
  -t ${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home/smart-home-frontend:v1.0.1 \
  .

# Push
docker push ${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home/smart-home-frontend:v1.0.1

# Deploy
gcloud run deploy smart-home-frontend \
  --image ${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home/smart-home-frontend:v1.0.1 \
  --region $REGION
```

## Common Issues

### Issue: Backend connection fails
**Solution**: Check CORS settings and backend URL

```bash
# Verify backend URL is accessible
curl $BACKEND_URL/health

# Check CORS in backend values.yaml
kubectl get configmap -n smart-home smart-home-backend-config -o yaml
```

### Issue: Image won't push
**Solution**: Re-authenticate Docker

```bash
gcloud auth configure-docker ${REGION}-docker.pkg.dev
gcloud auth login
```

### Issue: Service won't start
**Solution**: Check logs

```bash
gcloud run services logs read smart-home-frontend --region $REGION --limit 50
```

## Cost Optimization

```bash
# Scale to zero when idle (recommended)
gcloud run services update smart-home-frontend \
  --min-instances 0 \
  --region $REGION

# Reduce memory if not needed
gcloud run services update smart-home-frontend \
  --memory 256Mi \
  --region $REGION
```

## Next Steps

1. ✅ Deploy frontend (you're doing this!)
2. Set up custom domain (optional)
3. Configure SSL (automatic with custom domain)
4. Set up CI/CD with Cloud Build
5. Configure monitoring and alerts

---

**Expected Costs**: ~$5-15/month with low traffic  
**Free Tier**: 2 million requests/month  
**Auto-scaling**: Yes (0-10 instances)  
**SSL**: Automatic with custom domain  

