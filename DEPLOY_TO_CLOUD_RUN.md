# Frontend Deployment to Cloud Run - Quick Guide 🚀

**Last Updated**: November 10, 2025

This guide provides step-by-step instructions for deploying the Smart Home Manager frontend to Google Cloud Run.

---

## 📋 Prerequisites

✅ Google Cloud SDK installed and configured  
✅ Docker installed  
✅ Backend deployed to GKE (see `backend/DEPLOY_TO_GKE.md`)  
✅ Backend internal ClusterIP noted  
✅ GCP project with billing enabled

---

## 🚀 Quick Deployment (10 Minutes)

### Step 1: Set Environment Variables

```bash
# Project settings
export PROJECT_ID="your-project-id"
export REGION="us-central1"

# Backend internal IP (from GKE deployment)
# Get this from: kubectl get service backend-smart-home-smart-home-backend -n smart-home -o jsonpath='{.spec.clusterIP}'
export BACKEND_INTERNAL_IP="10.128.0.10"  # Replace with your actual IP
export BACKEND_URL="http://${BACKEND_INTERNAL_IP}"

# Frontend settings
export FRONTEND_SERVICE_NAME="smart-home-frontend"
export IMAGE_REPO="${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home/smart-home-frontend"

echo "✓ Environment variables set"
echo "Backend URL: $BACKEND_URL"
```

### Step 2: Authenticate

```bash
# Login to GCP
gcloud auth login
gcloud config set project $PROJECT_ID

# Configure Docker for Artifact Registry
gcloud auth configure-docker ${REGION}-docker.pkg.dev

echo "✓ Authenticated"
```

### Step 3: Enable Required APIs

```bash
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  vpcaccess.googleapis.com \
  compute.googleapis.com

echo "✓ APIs enabled"
```

### Step 4: Create VPC Connector

The VPC Connector allows Cloud Run to communicate with GKE privately.

```bash
# Check if connector already exists
gcloud compute networks vpc-access connectors describe smart-home-connector \
  --region=$REGION 2>/dev/null && echo "Connector exists" || \
  
# Create new connector
gcloud compute networks vpc-access connectors create smart-home-connector \
  --region=$REGION \
  --subnet-project=$PROJECT_ID \
  --network=default \
  --range=10.8.0.0/28 \
  --min-instances=2 \
  --max-instances=3 \
  --machine-type=e2-micro

echo "⏳ VPC Connector creation takes 2-3 minutes..."

# Verify
gcloud compute networks vpc-access connectors describe smart-home-connector \
  --region=$REGION

echo "✓ VPC Connector ready"
```

### Step 5: Build Docker Image

```bash
cd /home/immgit/cursor-projects/app3-devops/smart-home-manager/frontend

# Build with backend URL
docker build \
  --build-arg BACKEND_URL="${BACKEND_URL}" \
  -t ${IMAGE_REPO}:v1.0.0 \
  -t ${IMAGE_REPO}:latest \
  .

echo "✓ Image built"
```

### Step 6: Push to Artifact Registry

```bash
# Push both tags
docker push ${IMAGE_REPO}:v1.0.0
docker push ${IMAGE_REPO}:latest

echo "✓ Image pushed"

# Verify
gcloud artifacts docker images list \
  ${REGION}-docker.pkg.dev/${PROJECT_ID}/smart-home
```

### Step 7: Deploy to Cloud Run

```bash
gcloud run deploy $FRONTEND_SERVICE_NAME \
  --image="${IMAGE_REPO}:latest" \
  --region=$REGION \
  --platform=managed \
  --allow-unauthenticated \
  --set-env-vars="BACKEND_URL=${BACKEND_URL}" \
  --vpc-connector=smart-home-connector \
  --vpc-egress=private-ranges-only \
  --max-instances=10 \
  --min-instances=0 \
  --memory=512Mi \
  --cpu=1 \
  --timeout=60 \
  --port=3000

echo "✓ Frontend deployed!"
```

### Step 8: Get Frontend URL

```bash
# Get the Cloud Run URL
export FRONTEND_URL=$(gcloud run services describe $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --format='value(status.url)')

echo "═══════════════════════════════════════"
echo "Frontend URL: $FRONTEND_URL"
echo "═══════════════════════════════════════"
```

### Step 9: Update Backend CORS

```bash
cd ../backend/k8s/helm/smart-home-backend

# Update values-production.yaml with frontend URL
cat >> values-production.yaml <<EOF

# Updated CORS after frontend deployment
config:
  corsOrigins: "${FRONTEND_URL},https://smart.immg.ro"
EOF

# Upgrade backend
helm upgrade backend-smart-home . \
  --namespace smart-home \
  --values values-production.yaml \
  --wait

echo "✓ Backend CORS updated"
```

### Step 10: Test Frontend

```bash
echo ""
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║            🎉 Frontend Deployed Successfully!              ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""
echo "Frontend URL:  $FRONTEND_URL"
echo "Backend URL:   $BACKEND_URL (internal)"
echo ""
echo "Test in browser:"
echo "  1. Open: $FRONTEND_URL"
echo "  2. Register a new account"
echo "  3. Check DevTools → Network tab"
echo "  4. API calls should go to /api/* (proxied to backend)"
echo ""
echo "Expected behavior:"
echo "  ✓ No CORS errors"
echo "  ✓ No Mixed Content warnings"
echo "  ✓ API calls work correctly"
echo ""
```

---

## ✅ Deployment Complete!

Your frontend is now running on Cloud Run! 🎉

---

## 🔄 Management Commands

### View Logs

```bash
# Stream logs
gcloud run services logs tail $FRONTEND_SERVICE_NAME --region=$REGION

# Read logs
gcloud run services logs read $FRONTEND_SERVICE_NAME --region=$REGION --limit=50
```

### Update Deployment

**Option A: Use the Automated Script**

```bash
cd /home/immgit/cursor-projects/app3-devops/smart-home-manager/frontend

# Edit build-and-deploy.sh if needed, then run:
./build-and-deploy.sh
```

**Option B: Manual Update**

```bash
# Build new version
docker build --build-arg BACKEND_URL="${BACKEND_URL}" \
  -t ${IMAGE_REPO}:v1.0.1 .
docker push ${IMAGE_REPO}:v1.0.1

# Deploy new version
gcloud run deploy $FRONTEND_SERVICE_NAME \
  --image="${IMAGE_REPO}:v1.0.1" \
  --region=$REGION
```

### Manage Traffic

```bash
# View revisions
gcloud run revisions list --service=$FRONTEND_SERVICE_NAME --region=$REGION

# Split traffic between revisions
gcloud run services update-traffic $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --to-revisions=<REVISION1>=50,<REVISION2>=50

# Route all traffic to specific revision
gcloud run services update-traffic $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --to-revisions=<REVISION>=100

# Route all traffic to latest
gcloud run services update-traffic $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --to-latest
```

### Rollback

```bash
# List revisions
gcloud run revisions list --service=$FRONTEND_SERVICE_NAME --region=$REGION

# Rollback to previous revision
gcloud run services update-traffic $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --to-revisions=<PREVIOUS_REVISION>=100
```

### Scale Configuration

```bash
# Update scaling
gcloud run services update $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --min-instances=1 \
  --max-instances=20
```

### Update Environment Variables

```bash
# Update BACKEND_URL
gcloud run services update $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --set-env-vars="BACKEND_URL=http://new-backend-ip"
```

### Delete Service

```bash
gcloud run services delete $FRONTEND_SERVICE_NAME --region=$REGION
```

---

## 🐛 Troubleshooting

### CORS Errors

**Symptom**: Browser console shows CORS errors

**Solution**:

```bash
# 1. Verify frontend URL is in backend CORS
cd backend/k8s/helm/smart-home-backend
grep corsOrigins values-production.yaml

# 2. Update CORS if needed
helm upgrade backend-smart-home . \
  --namespace smart-home \
  --set config.corsOrigins="${FRONTEND_URL}" \
  --wait

# 3. Check backend logs
kubectl logs -f deployment/backend-smart-home-smart-home-backend \
  -c smart-home-backend -n smart-home | grep CORS
```

### Mixed Content Errors

**Symptom**: Browser console shows "Mixed Content" warnings

**Solution**:

```bash
# 1. Verify BACKEND_URL is internal IP (not external)
gcloud run services describe $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --format='value(spec.template.spec.containers[0].env)'

# 2. Verify VPC Connector is attached
gcloud run services describe $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --format='value(spec.template.spec.vpcAccess.connector)'

# 3. Rebuild with correct BACKEND_URL
docker build --build-arg BACKEND_URL="http://<INTERNAL_IP>" .
```

### Can't Connect to Backend

**Symptom**: Frontend can't reach backend API

**Solution**:

```bash
# 1. Test VPC Connector
gcloud compute networks vpc-access connectors describe smart-home-connector \
  --region=$REGION

# 2. Verify backend is running
kubectl get pods -n smart-home
kubectl get service backend-smart-home-smart-home-backend -n smart-home

# 3. Test from Cloud Run instance
gcloud run services proxy $FRONTEND_SERVICE_NAME --region=$REGION

# In the proxy shell:
curl http://<BACKEND_INTERNAL_IP>/health

# 4. Check backend logs
kubectl logs -f deployment/backend-smart-home-smart-home-backend \
  -c smart-home-backend -n smart-home
```

### Image Build Failures

**Symptom**: Docker build fails

**Common Issues**:

```bash
# 1. Missing @mui/material-nextjs
# Fix: npm install @mui/material-nextjs

# 2. TypeScript errors
# Fix: Update lib/api.ts and other files with correct types

# 3. Next.js build errors
# Fix: Check next.config.js has standalone output

# View build logs
docker build --no-cache .
```

### Deployment Timeouts

**Symptom**: Cloud Run deployment takes too long

**Solution**:

```bash
# Increase timeout
gcloud run deploy $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --timeout=300

# Check service health
gcloud run services describe $FRONTEND_SERVICE_NAME --region=$REGION

# Check logs for errors
gcloud run services logs read $FRONTEND_SERVICE_NAME --region=$REGION --limit=100
```

---

## 🎨 Custom Domain (Optional)

### Set Up Custom Domain

```bash
# 1. Verify domain ownership in GCP
gcloud domains list-user-verified

# 2. Map domain
gcloud run domain-mappings create \
  --service=$FRONTEND_SERVICE_NAME \
  --domain=app.yourdomain.com \
  --region=$REGION

# 3. Update DNS records (as shown by the command)

# 4. Verify mapping
gcloud run domain-mappings describe \
  --domain=app.yourdomain.com \
  --region=$REGION
```

### SSL Certificate

Cloud Run automatically provisions SSL certificates for custom domains.

```bash
# Check certificate status
gcloud run domain-mappings describe \
  --domain=app.yourdomain.com \
  --region=$REGION \
  --format='value(status.resourceRecords)'
```

---

## 📊 Monitoring

### View Metrics

```bash
# Open in Cloud Console
gcloud run services describe $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --format='value(status.url)' | \
  sed 's|https://||' | \
  xargs -I {} echo "https://console.cloud.google.com/run/detail/$REGION/$FRONTEND_SERVICE_NAME/metrics?project=$PROJECT_ID"
```

### Set Up Alerts

1. Go to Cloud Console → Monitoring → Alerting
2. Create alert for:
   - Request latency > 1000ms
   - Error rate > 5%
   - Request count anomalies

---

## 💰 Cost Optimization

### Optimize Costs

```bash
# Set minimum instances to 0 (pay only for requests)
gcloud run services update $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --min-instances=0

# Reduce memory if possible
gcloud run services update $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --memory=256Mi

# Set CPU allocation to request-only (cheaper)
gcloud run services update $FRONTEND_SERVICE_NAME \
  --region=$REGION \
  --cpu-throttling
```

### View Costs

```bash
# View billing
gcloud billing accounts list

# Export billing to BigQuery (set up in Console)
# Then query with SQL in BigQuery
```

---

## 🚀 CI/CD with Cloud Build

### Set Up Cloud Build Trigger

```bash
cd k8s

# Run setup script
./setup-cloudbuild-trigger.sh

# Or manually:
gcloud builds triggers create github \
  --repo-name=smart-home-manager \
  --repo-owner=yourusername \
  --branch-pattern="^main$" \
  --build-config=frontend/k8s/cloudbuild.yaml \
  --included-files="frontend/**"
```

### Manual Build

```bash
# Submit build manually
gcloud builds submit \
  --config=k8s/cloudbuild.yaml \
  --substitutions=_REGION=$REGION,_SERVICE_NAME=$FRONTEND_SERVICE_NAME \
  ..
```

---

## 📚 Next Steps

1. ✅ Test the application end-to-end
2. ✅ Set up monitoring and alerts
3. ✅ Configure custom domain (optional)
4. ✅ Set up CI/CD pipeline
5. ✅ Deploy Daikin Bridge (optional, see `../daikin-bridge/QUICK_START.md`)

---

## 📖 Additional Resources

- **Build Script**: `build-and-deploy.sh`
- **Complete Guide**: `../DEPLOYMENT_GUIDE.md`
- **Backend Deployment**: `../backend/DEPLOY_TO_GKE.md`
- **Cloud Build Config**: `k8s/cloudbuild.yaml`

---

**Last Updated**: November 10, 2025  
**Status**: ✅ Production Ready

