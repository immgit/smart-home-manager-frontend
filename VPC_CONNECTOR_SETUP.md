# VPC Connector Setup for Cloud Run ↔ GKE Communication

## 📋 Overview

This guide explains how to set up Serverless VPC Access Connector to allow Cloud Run (frontend) to communicate with GKE (backend) using private IP addresses.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      GOOGLE CLOUD                               │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Cloud Run (Frontend)                                    │  │
│  │  https://smart-home-frontend-xxx.run.app                 │  │
│  └─────────────────────┬────────────────────────────────────┘  │
│                        │                                        │
│                        │ via VPC Connector                      │
│                        │                                        │
│         ┌──────────────▼──────────────┐                        │
│         │  VPC Connector               │                        │
│         │  (smart-home-connector)      │                        │
│         │  IP Range: 10.8.0.0/28       │                        │
│         └──────────────┬──────────────┘                        │
│                        │                                        │
│                        │ Private Network                        │
│                        │                                        │
│  ┌─────────────────────▼─────────────────────────────────┐    │
│  │  GKE Cluster                                           │    │
│  │  Backend Service: 10.128.0.10 (PRIVATE)               │    │
│  └────────────────────────────────────────────────────────┘    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## ✅ Prerequisites

- GCP Project with billing enabled
- GKE cluster deployed with backend
- `gcloud` CLI configured
- Necessary permissions (Compute Network Admin, Serverless VPC Access Admin)

## 🚀 Setup Steps

### Step 1: Enable Required APIs

```bash
# Enable Serverless VPC Access API
gcloud services enable vpcaccess.googleapis.com

# Enable Compute Engine API (if not already)
gcloud services enable compute.googleapis.com

# Verify APIs are enabled
gcloud services list --enabled | grep -E "vpcaccess|compute"
```

### Step 2: Create VPC Connector

```bash
# Create VPC connector
# Note: Choose an IP range that doesn't conflict with your existing networks
gcloud compute networks vpc-access connectors create smart-home-connector \
  --region=us-central1 \
  --network=default \
  --range=10.8.0.0/28 \
  --min-instances=2 \
  --max-instances=3

# Verify creation
gcloud compute networks vpc-access connectors describe smart-home-connector \
  --region=us-central1
```

**Important Notes:**
- IP range must be `/28` (16 IP addresses)
- Range must not overlap with existing subnets
- Common ranges: `10.8.0.0/28`, `10.9.0.0/28`, `192.168.240.0/28`

### Step 3: Verify Backend Service IP

```bash
# Get the internal (CLUSTER-IP) of your backend service
kubectl get service -n backend-smart-home-manager \
  backend-smart-home-manager-smart-home-backend

# You should see something like:
# NAME                                             TYPE           CLUSTER-IP     EXTERNAL-IP
# backend-smart-home-manager-smart-home-backend    LoadBalancer   10.128.0.10    34.x.x.x
#                                                                  ^^^^^^^^^^^
#                                                                  This is what we'll use!
```

### Step 4: Test VPC Connectivity

Deploy a test Cloud Run service to verify connectivity:

```bash
# Deploy a simple test service
gcloud run deploy vpc-test \
  --image=gcr.io/cloudrun/hello \
  --region=us-central1 \
  --vpc-connector=smart-home-connector \
  --vpc-egress=private-ranges-only \
  --allow-unauthenticated

# Get a shell in the Cloud Run service (from Cloud Console)
# Or deploy with a custom image that includes curl/wget

# Test connectivity to backend internal IP
curl http://10.128.0.10/health
# Should return: {"status": "healthy"}
```

### Step 5: Check VPC Connector Status

```bash
# Check connector state
gcloud compute networks vpc-access connectors describe smart-home-connector \
  --region=us-central1 \
  --format="get(state)"

# Should output: READY

# Check connector instances
gcloud compute networks vpc-access connectors describe smart-home-connector \
  --region=us-central1 \
  --format="yaml(minInstances,maxInstances,machineType)"
```

## 🔧 Troubleshooting

### Issue: "Connector creation failed"

**Cause**: IP range conflicts with existing subnet

**Solution**:
```bash
# List existing subnets to find available range
gcloud compute networks subnets list --network=default

# Try a different range
gcloud compute networks vpc-access connectors create smart-home-connector \
  --region=us-central1 \
  --network=default \
  --range=10.9.0.0/28 \
  --min-instances=2 \
  --max-instances=3
```

### Issue: "Cannot reach backend from Cloud Run"

**Cause**: VPC egress not configured correctly

**Solution**:
```bash
# Redeploy with correct VPC settings
gcloud run services update smart-home-frontend \
  --region=us-central1 \
  --vpc-connector=smart-home-connector \
  --vpc-egress=private-ranges-only
```

### Issue: "VPC connector not found"

**Cause**: Wrong region or connector name

**Solution**:
```bash
# List all connectors
gcloud compute networks vpc-access connectors list

# Create in correct region
gcloud compute networks vpc-access connectors create smart-home-connector \
  --region=us-central1 \
  --network=default \
  --range=10.8.0.0/28
```

### Issue: "Cloud Run still trying to reach external IP"

**Cause**: `vpc-egress` not set to `private-ranges-only`

**Solution**:
```bash
gcloud run services update smart-home-frontend \
  --region=us-central1 \
  --vpc-egress=private-ranges-only
```

## 💰 Cost Considerations

VPC Connector costs approximately:
- **$25-30/month** for 2-3 instances (always running)
- Additional charges for data transfer

To minimize costs:
- Use minimum instance count (2)
- Consider using Cloud Run in the same project/VPC as GKE
- Monitor usage with Cloud Monitoring

## 📊 Monitoring

### Check Connector Metrics

```bash
# In Cloud Console:
# Navigation Menu → Serverless VPC Access → Connectors
# Click on "smart-home-connector" → View metrics

# Key metrics to monitor:
# - Throughput (bytes/sec)
# - Active connections
# - Instances count
```

### Check Cloud Run Logs

```bash
# View Cloud Run logs for connection issues
gcloud run services logs read smart-home-frontend \
  --region=us-central1 \
  --limit=50

# Look for:
# - "[Proxy]" log entries (from our API proxy)
# - Connection errors to backend
# - Timeout errors
```

## 🔒 Security Best Practices

1. **Use `vpc-egress=private-ranges-only`**
   - Ensures only private IPs go through VPC
   - Public internet traffic goes directly

2. **Limit Connector Access**
   - Use IAM to control who can create/modify connectors

3. **Network Policies in GKE**
   - Restrict which services can be accessed from Cloud Run

4. **Firewall Rules**
   ```bash
   # Allow traffic from VPC connector to GKE
   gcloud compute firewall-rules create allow-vpc-connector-to-gke \
     --network=default \
     --allow=tcp:80,tcp:443 \
     --source-ranges=10.8.0.0/28 \
     --target-tags=gke-node
   ```

## ✅ Verification Checklist

- [ ] VPC Connector created and in READY state
- [ ] GKE backend service accessible on internal IP (10.128.0.10)
- [ ] Cloud Run service deployed with `--vpc-connector` flag
- [ ] Cloud Run service has `--vpc-egress=private-ranges-only`
- [ ] Test curl from Cloud Run to backend internal IP works
- [ ] Frontend can successfully call backend API
- [ ] No Mixed Content errors in browser
- [ ] Backend logs show requests from Cloud Run

## 🎯 Next Steps

After VPC Connector is set up:

1. Build and deploy frontend with proxy:
   ```bash
   cd /home/immgit/cursor-projects/app3-devops/smart-home-manager/frontend
   ./build-and-deploy.sh
   ```

2. Verify in browser:
   - Open frontend URL
   - Try to register/login
   - Check Network tab (should see `/api/*` requests)
   - No CORS errors
   - No Mixed Content errors

3. Update CORS in backend (if needed):
   ```yaml
   # In backend values.yaml
   corsOrigins: "https://smart.immg.ro,https://smart-home-frontend-xxx.run.app"
   ```

## 📚 Additional Resources

- [Serverless VPC Access Documentation](https://cloud.google.com/vpc/docs/serverless-vpc-access)
- [Cloud Run VPC Configuration](https://cloud.google.com/run/docs/configuring/vpc-connectors)
- [VPC Connector Pricing](https://cloud.google.com/vpc/pricing#vpc-connector-pricing)

---

**Note**: This setup is essential for secure communication between Cloud Run and GKE using private IPs. Without it, Cloud Run cannot reach backend services on private IP addresses.

