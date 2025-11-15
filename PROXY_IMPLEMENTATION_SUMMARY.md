# Next.js API Proxy Implementation - Summary

## ✅ What Was Implemented

Complete Next.js API proxy solution for Cloud Run frontend to communicate with GKE backend via private network.

## 📝 Files Modified/Created

### Created Files

1. **`app/api/[...proxy]/route.ts`** (NEW)
   - Catch-all API route that proxies all `/api/*` requests to GKE backend
   - Handles GET, POST, PUT, DELETE, PATCH methods
   - Forwards headers and body correctly
   - Error handling and logging
   - ~200 lines

2. **`VPC_CONNECTOR_SETUP.md`** (NEW)
   - Complete guide for VPC Connector setup
   - Troubleshooting steps
   - Cost information
   - Security best practices

3. **`PROXY_IMPLEMENTATION_SUMMARY.md`** (THIS FILE)
   - Implementation summary
   - Quick start guide

### Modified Files

1. **`lib/api.ts`**
   - Changed `API_URL` from absolute URL to empty string (relative URLs)
   - **Before**: `const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';`
   - **After**: `const API_URL = process.env.NEXT_PUBLIC_API_URL || '';`

2. **`Dockerfile`**
   - Changed from `NEXT_PUBLIC_API_URL` to `BACKEND_URL`
   - **Before**: `ARG NEXT_PUBLIC_API_URL=http://localhost:8000`
   - **After**: `ARG BACKEND_URL=http://10.128.0.10`

3. **`build-and-deploy.sh`**
   - Gets CLUSTER-IP (internal) instead of EXTERNAL-IP
   - Uses `BACKEND_URL` build arg
   - Adds `--vpc-connector` and `--vpc-egress` to Cloud Run deploy
   - Sets `BACKEND_URL` environment variable in Cloud Run

## 🎯 How It Works

```
Browser (User)
    │
    ├─> HTTPS: https://smart.immg.ro/api/auth/register
    │   (Same domain, no Mixed Content!)
    │
    └─> Cloud Run (Next.js)
            │
            ├─> API Route catches: /api/[...proxy]
            │
            ├─> Builds URL: http://10.128.0.10/api/auth/register
            │
            └─> fetch() via VPC Connector (internal network)
                    │
                    └─> GKE Backend (10.128.0.10)
                            │
                            └─> FastAPI processes request
                                    │
                                    └─> Response back through same path
```

## 🚀 Quick Start

### Prerequisites

1. **VPC Connector must be created** (see `VPC_CONNECTOR_SETUP.md`)
   ```bash
   gcloud compute networks vpc-access connectors create smart-home-connector \
     --region=us-central1 \
     --network=default \
     --range=10.8.0.0/28 \
     --min-instances=2 \
     --max-instances=3
   ```

2. **Backend deployed in GKE** with accessible CLUSTER-IP

### Deploy Steps

```bash
# 1. Navigate to frontend directory
cd /home/immgit/cursor-projects/app3-devops/smart-home-manager/frontend

# 2. Run the build and deploy script
./build-and-deploy.sh

# That's it! Script will:
# - Get backend internal IP automatically
# - Build frontend with proxy
# - Push to Artifact Registry
# - Deploy to Cloud Run with VPC Connector
```

### Manual Deploy (if needed)

```bash
# Get backend internal IP
BACKEND_IP=$(kubectl get service -n backend-smart-home-manager \
  backend-smart-home-manager-smart-home-backend \
  -o jsonpath='{.spec.clusterIP}')

echo "Backend IP: $BACKEND_IP"

# Build with backend URL
docker build \
  --build-arg BACKEND_URL=http://${BACKEND_IP} \
  -t us-central1-docker.pkg.dev/cogent-coyote-474615-t6/devops-smart-home-manager/frontend-smart-home-manager:latest \
  .

# Push
docker push us-central1-docker.pkg.dev/cogent-coyote-474615-t6/devops-smart-home-manager/frontend-smart-home-manager:latest

# Deploy with VPC Connector
gcloud run deploy smart-home-frontend \
  --image=us-central1-docker.pkg.dev/cogent-coyote-474615-t6/devops-smart-home-manager/frontend-smart-home-manager:latest \
  --region=us-central1 \
  --set-env-vars="BACKEND_URL=http://${BACKEND_IP}" \
  --vpc-connector=smart-home-connector \
  --vpc-egress=private-ranges-only \
  --allow-unauthenticated
```

## 🧪 Testing

### 1. Test in Browser

```
1. Open frontend: https://smart.immg.ro (or Cloud Run URL)
2. Open DevTools (F12) → Network tab
3. Try to register/login
4. Observe requests:
   - Should go to: /api/auth/register (relative URL)
   - NOT: http://10.128.0.10/api/auth/register
   - ✅ No CORS errors
   - ✅ No Mixed Content errors
```

### 2. Check Proxy Logs

```bash
# View Cloud Run logs
gcloud run services logs read smart-home-frontend \
  --region=us-central1 \
  --limit=50

# Look for "[Proxy]" entries showing requests
```

### 3. Test Backend Connection

```bash
# From Cloud Shell, test if backend is reachable
gcloud run services proxy smart-home-frontend \
  --region=us-central1

# In another terminal:
curl http://localhost:8080/api/health
```

## 📊 Request Flow Example

### Register Request

**Browser → Cloud Run:**
```http
POST https://smart.immg.ro/api/auth/register
Content-Type: application/json

{
  "username": "john",
  "email": "john@example.com",
  "password": "secret123"
}
```

**Cloud Run → GKE Backend (via VPC):**
```http
POST http://10.128.0.10/api/auth/register
Content-Type: application/json
Authorization: Bearer <token>

{
  "username": "john",
  "email": "john@example.com",
  "password": "secret123"
}
```

**Response flows back the same way!**

## 🔍 Troubleshooting

### Issue: "Cannot reach backend"

```bash
# Check VPC Connector status
gcloud compute networks vpc-access connectors describe smart-home-connector \
  --region=us-central1

# Should show: state: READY
```

### Issue: "Still getting Mixed Content error"

- Hard refresh browser: Ctrl+Shift+R
- Clear browser cache
- Check that Cloud Run is using latest image:
  ```bash
  gcloud run services describe smart-home-frontend \
    --region=us-central1 \
    --format='value(spec.template.spec.containers[0].image)'
  ```

### Issue: "404 on /api/* endpoints"

- Verify file exists: `app/api/[...proxy]/route.ts`
- Check file syntax (Next.js 15 App Router format)
- Rebuild and redeploy

### Issue: "Proxy returning 500 errors"

```bash
# Check proxy logs
gcloud run services logs read smart-home-frontend \
  --region=us-central1 | grep "\[Proxy\]"

# Common causes:
# - Backend IP changed (redeploy with new IP)
# - Backend is down (check GKE pods)
# - Network policy blocking traffic
```

## 🎯 Advantages of This Solution

✅ **Security**
- Backend not exposed publicly
- Private network communication only

✅ **No Mixed Content**
- All browser traffic is HTTPS to same domain

✅ **No CORS Issues**
- Browser sees same-origin requests

✅ **Flexible**
- Can add middleware logic in proxy (auth, rate limiting, etc.)
- Easy to add logging/monitoring

✅ **Performance**
- Internal GCP network is fast
- Minimal latency added (~5-10ms)

✅ **Cost Effective**
- VPC Connector: ~$25/month
- No additional load balancers needed

## 📚 Files Reference

```
frontend/
├── app/
│   └── api/
│       └── [...proxy]/
│           └── route.ts           ← New: Proxy handler
├── lib/
│   └── api.ts                     ← Modified: Use relative URLs
├── Dockerfile                     ← Modified: BACKEND_URL
├── build-and-deploy.sh            ← Modified: VPC support
├── VPC_CONNECTOR_SETUP.md         ← New: Setup guide
└── PROXY_IMPLEMENTATION_SUMMARY.md ← New: This file
```

## ✅ Deployment Checklist

- [ ] VPC Connector created and READY
- [ ] Backend deployed in GKE
- [ ] `build-and-deploy.sh` executed successfully
- [ ] Cloud Run deployed with VPC Connector
- [ ] Frontend URL accessible
- [ ] Browser DevTools shows `/api/*` requests (not full URLs)
- [ ] No CORS errors in console
- [ ] No Mixed Content errors
- [ ] Register/Login works correctly
- [ ] Backend logs show requests from Cloud Run

## 🎉 Success Indicators

When everything works:
- ✅ Browser makes requests to `/api/auth/register` (relative)
- ✅ Network tab shows status 200 for API calls
- ✅ No red errors in Console
- ✅ Cloud Run logs show `[Proxy]` entries
- ✅ Backend logs show requests from 10.8.0.x (VPC Connector IPs)
- ✅ Users can register, login, use all features

## 🆘 Need Help?

1. Check `VPC_CONNECTOR_SETUP.md` for VPC issues
2. Check Cloud Run logs: `gcloud run services logs read smart-home-frontend --region=us-central1`
3. Check GKE backend logs: `kubectl logs -n backend-smart-home-manager deployment/...`
4. Verify network connectivity from Cloud Shell

---

**Implementation Complete!** 🎊
Now your frontend (Cloud Run) can securely communicate with backend (GKE) via private network.

