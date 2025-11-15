# Frontend Cloud Run Deployment

This directory contains all the files and documentation needed to deploy the Smart Home Manager frontend to Google Cloud Run.

## 📁 Files in This Directory

- **`DEPLOY_TO_CLOUD_RUN.sh`** - Complete reference with ALL commands (15 sections, 450+ lines)
- **`QUICK_DEPLOY.md`** - Condensed 5-step quick start guide
- **`README.md`** - This file
- **`cloudbuild.yaml`** - Cloud Build configuration for automated deployments (CI/CD)

## 🎯 What is Cloud Run?

Google Cloud Run is a fully managed serverless platform that:
- ✅ Automatically scales from 0 to N instances
- ✅ Pay only for what you use (very cheap for low traffic)
- ✅ Handles SSL certificates automatically
- ✅ No server management required
- ✅ Built-in load balancing
- ✅ Fast deployments (< 1 minute)

Perfect for Next.js frontend applications!

## 🚀 Quick Start

### Option 1: Quick Deploy (5 minutes)

Follow the guide in **`QUICK_DEPLOY.md`** for a fast deployment.

```bash
cat k8s/QUICK_DEPLOY.md
```

### Option 2: Detailed Step-by-Step

Follow the complete guide in **`DEPLOY_TO_CLOUD_RUN.sh`** for detailed explanations.

```bash
cat k8s/DEPLOY_TO_CLOUD_RUN.sh
```

## 📋 Prerequisites

Before deploying, make sure you have:

- [ ] Google Cloud account with billing enabled
- [ ] `gcloud` CLI installed (`gcloud --version`)
- [ ] Docker installed (`docker --version`)
- [ ] Backend deployed and running (get the URL from `kubectl get svc -n smart-home`)
- [ ] Project ID ready (`export PROJECT_ID="your-project-id"`)

## 🎨 Architecture

```
┌─────────────────┐
│  Developer      │
│  (Your Machine) │
└────────┬────────┘
         │
         ├─► Build Docker Image (Next.js)
         ├─► Push to Artifact Registry
         └─► Deploy to Cloud Run
                  │
                  ▼
         ┌─────────────────┐
         │   Cloud Run     │
         │   (Frontend)    │
         │   - Auto-scale  │
         │   - SSL ready   │
         └────────┬────────┘
                  │
                  │ API Calls
                  ▼
         ┌─────────────────┐
         │   GKE Cluster   │
         │   (Backend API) │
         └─────────────────┘
```

## 📝 Deployment Process Overview

### 1. Build Phase
- Build Next.js application with `NEXT_PUBLIC_API_URL` (backend URL)
- Create Docker image using multi-stage build
- Test image locally (optional)

### 2. Push Phase
- Authenticate Docker with Artifact Registry
- Push image to Google Artifact Registry
- Image is stored in: `us-central1-docker.pkg.dev/PROJECT_ID/smart-home/smart-home-frontend`

### 3. Deploy Phase
- Deploy image to Cloud Run
- Configure service (memory, CPU, scaling)
- Set environment variables
- Get public URL (e.g., `https://smart-home-frontend-xxxxx.run.app`)

### 4. Configure Phase
- Update backend CORS to allow frontend URL
- (Optional) Set up custom domain
- (Optional) Configure Cloud Build for CI/CD

## 🔧 Configuration Options

### Resource Settings

```bash
# Memory: 256Mi, 512Mi, 1Gi, 2Gi, 4Gi, 8Gi
--memory 512Mi

# CPU: 1, 2, 4, 6, 8
--cpu 1

# Scaling
--min-instances 0      # Scale to zero (save money)
--max-instances 10     # Max concurrent instances

# Concurrency (requests per instance)
--concurrency 80       # Default for Next.js

# Timeout
--timeout 300          # 5 minutes (max: 3600)
```

### Environment Variables

```bash
# Required for Next.js
NEXT_PUBLIC_API_URL=http://BACKEND_URL

# Optional
NODE_ENV=production
```

### Cost Estimates

**Free Tier** (per month):
- 2 million requests
- 360,000 GB-seconds of memory
- 180,000 vCPU-seconds

**Paid Pricing** (after free tier):
- Requests: $0.40 per million
- CPU: $0.00002400 per vCPU-second
- Memory: $0.00000250 per GiB-second
- Network: $0.12 per GB (egress)

**Typical Monthly Cost** (low traffic):
- ~1,000 requests/day: **FREE** (under free tier)
- ~10,000 requests/day: **$3-8/month**
- ~100,000 requests/day: **$15-30/month**

## 🔄 CI/CD with Cloud Build

For automated deployments on git push, use Cloud Build:

```bash
# Set up Cloud Build trigger
gcloud builds triggers create github \
  --name="frontend-deploy" \
  --repo-name="smart-home-frontend" \
  --repo-owner="YOUR_GITHUB_USERNAME" \
  --branch-pattern="^main$" \
  --build-config="k8s/cloudbuild.yaml"
```

See `cloudbuild.yaml` for the complete CI/CD configuration.

## 📊 Monitoring and Logging

### View Logs

```bash
# Live logs
gcloud run services logs tail smart-home-frontend --region us-central1

# Recent logs
gcloud run services logs read smart-home-frontend \
  --region us-central1 \
  --limit 100
```

### View Metrics

```bash
# In Cloud Console
https://console.cloud.google.com/run/detail/us-central1/smart-home-frontend/metrics
```

### Key Metrics
- Request count
- Request latency
- Container instance count
- CPU utilization
- Memory utilization
- Error rate

## 🔐 Security

### Authentication

```bash
# Public access (default for this app)
--allow-unauthenticated

# Require authentication
--no-allow-unauthenticated
```

### Service Account

```bash
# Use custom service account
--service-account=my-service-account@PROJECT_ID.iam.gserviceaccount.com
```

### Secrets

```bash
# Use Secret Manager
--update-secrets="API_KEY=my-api-key:latest"
```

## 🌐 Custom Domain Setup

### 1. Map Domain to Service

```bash
gcloud run domain-mappings create \
  --service smart-home-frontend \
  --domain app.yourdomain.com \
  --region us-central1
```

### 2. Get DNS Records

```bash
gcloud run domain-mappings describe \
  --domain app.yourdomain.com \
  --region us-central1
```

### 3. Update DNS Provider

Add the CNAME record shown to your DNS provider:
- Type: `CNAME`
- Name: `app`
- Value: `ghs.googlehosted.com`

### 4. Wait for SSL Certificate

Google automatically provisions an SSL certificate. This takes 15-60 minutes.

```bash
# Check status
gcloud run domain-mappings describe \
  --domain app.yourdomain.com \
  --region us-central1
```

## 🔄 Update Deployment

### Update with New Image

```bash
# Build new version
docker build -t REGISTRY/PROJECT/IMAGE:v1.0.1 .
docker push REGISTRY/PROJECT/IMAGE:v1.0.1

# Deploy new version
gcloud run deploy smart-home-frontend \
  --image REGISTRY/PROJECT/IMAGE:v1.0.1 \
  --region us-central1
```

### Update Environment Variables Only

```bash
gcloud run services update smart-home-frontend \
  --update-env-vars "KEY=value" \
  --region us-central1
```

### Update Resources

```bash
gcloud run services update smart-home-frontend \
  --memory 1Gi \
  --cpu 2 \
  --region us-central1
```

## ⏮️ Rollback

### List Revisions

```bash
gcloud run revisions list \
  --service smart-home-frontend \
  --region us-central1
```

### Rollback to Previous Revision

```bash
# Get revision name from list above
gcloud run services update-traffic smart-home-frontend \
  --to-revisions REVISION_NAME=100 \
  --region us-central1
```

## 🧪 Testing

### Test Health

```bash
# Get URL
SERVICE_URL=$(gcloud run services describe smart-home-frontend \
  --region us-central1 \
  --format 'value(status.url)')

# Test
curl -I $SERVICE_URL
```

### Test API Connection

```bash
# Test from frontend
curl $SERVICE_URL/api/test

# Or open in browser
echo "Open: $SERVICE_URL"
```

## 🐛 Troubleshooting

### Container Won't Start

```bash
# Check logs
gcloud run services logs read smart-home-frontend \
  --region us-central1 \
  --limit 50

# Common issues:
# 1. PORT not set correctly (should be 3000)
# 2. Missing environment variables
# 3. Build failed
```

### Cannot Connect to Backend

```bash
# Verify backend URL
echo $NEXT_PUBLIC_API_URL

# Test backend
curl $NEXT_PUBLIC_API_URL/health

# Check CORS on backend
# Make sure backend allows your Cloud Run URL
```

### Image Push Fails

```bash
# Re-authenticate
gcloud auth configure-docker us-central1-docker.pkg.dev
gcloud auth login
```

### High Costs

```bash
# Check request count
gcloud run services describe smart-home-frontend \
  --region us-central1

# Optimize:
# 1. Scale to zero when idle (--min-instances 0)
# 2. Reduce memory if not needed
# 3. Enable CDN for static assets
# 4. Optimize Next.js build
```

## 📚 Additional Resources

- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Cloud Run Pricing](https://cloud.google.com/run/pricing)
- [Next.js Docker Deployment](https://nextjs.org/docs/deployment#docker-image)
- [Artifact Registry](https://cloud.google.com/artifact-registry/docs)

## 🎯 Next Steps After Deployment

1. ✅ Deploy frontend to Cloud Run (you're here!)
2. 🔒 Set up custom domain with SSL
3. 🔄 Set up CI/CD with Cloud Build
4. 📊 Configure monitoring and alerts
5. 🎨 Optimize performance (CDN, caching)
6. 💰 Set up billing alerts

## 💡 Tips and Best Practices

### Performance
- Use Next.js Image Optimization
- Enable standalone output (already configured)
- Use CDN for static assets
- Enable HTTP/2 (automatic in Cloud Run)

### Cost
- Scale to zero during low traffic (`--min-instances 0`)
- Use appropriate resource limits
- Enable request-based scaling
- Clean up old revisions regularly

### Security
- Use Secret Manager for sensitive data
- Enable VPC connector for private resources
- Use custom service accounts with least privilege
- Keep dependencies updated

### Reliability
- Set appropriate timeout values
- Configure health checks
- Use multiple regions for high availability
- Monitor error rates and latency

---

**Need Help?**
- Check logs: `gcloud run services logs read smart-home-frontend`
- View metrics: Cloud Console → Cloud Run → your-service → Metrics
- Review troubleshooting section above

