# TrashDash Upload Proxy Server

This proxy server forwards upload requests from the TrashDash mobile app to the main server, bypassing SSL certificate issues.

## Deployment to Render.com

### Step 1: Prepare the Code

1. Create a new GitHub repository for this proxy server
2. Push this `proxy-deploy` folder to the repository

```bash
cd proxy-deploy
git init
git add .
git commit -m "Initial proxy server setup"
git remote add origin https://github.com/YOUR_USERNAME/trashdash-proxy.git
git push -u origin main
```

### Step 2: Deploy on Render.com

1. Go to [Render.com](https://render.com) and sign up/login
2. Click "New +" → "Web Service"
3. Connect your GitHub account if not connected
4. Select the repository you just created
5. Configure the service:
   - **Name**: `trashdash-proxy` (or any name you prefer)
   - **Region**: Choose closest to your users
   - **Branch**: `main`
   - **Root Directory**: Leave blank (or `proxy-deploy` if you pushed the entire repo)
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

6. Click "Create Web Service"

### Step 3: Wait for Deployment

- Render will automatically build and deploy your service
- This takes about 2-5 minutes
- You'll get a URL like: `https://trashdash-proxy.onrender.com`

### Step 4: Update Your App

In your React Native app, update `src/config/uploadConfig.js`:

```javascript
export const UPLOAD_CONFIG = {
  // Your Render.com URL
  SERVER_URL: 'https://trashdash-proxy.onrender.com/upload',
  // ... other config
};
```

### Step 5: Test the Deployment

1. Visit your proxy URL in a browser: `https://trashdash-proxy.onrender.com`
   - You should see a JSON response with service info

2. Test health endpoint: `https://trashdash-proxy.onrender.com/health`

3. Test upload from your app

## Endpoints

- `GET /` - Service info
- `GET /health` - Health check
- `POST /upload` - Upload proxy endpoint

## Monitoring

- Check Render dashboard for logs
- Monitor successful uploads in the logs
- Free tier includes 750 hours/month

## Environment Variables (Optional)

If needed, add these in Render dashboard:

- `NODE_ENV=production`
- `PORT=10000` (Render sets this automatically)

## Troubleshooting

### If uploads fail:
1. Check Render logs for errors
2. Verify the main server is running
3. Test with curl:

```bash
curl https://trashdash-proxy.onrender.com/health
```

### Free Tier Limitations:
- Service spins down after 15 minutes of inactivity
- First request after sleep takes ~30 seconds
- 750 hours/month (enough for continuous running)

## Local Testing

```bash
npm install
npm start
# Server runs on http://localhost:10000
```

## Support

The proxy forwards all uploads to: `https://pdf.svweb.dev:3010/upload`