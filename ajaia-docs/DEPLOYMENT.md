# Deployment guide

Papertrail is a Node application with a local JSON persistence file. For reviewer testing, deploy it to a service that supports a persistent disk. **Railway** and **Render** are suitable; Vercel is not suitable for the current implementation because its filesystem is ephemeral.

## Railway deployment (recommended)

1. Create a new GitHub repository and push the `ajaia-docs` folder as the repository root.
2. In Railway, choose **New Project → Deploy from GitHub Repo** and select the repository.
3. In the service settings, set:

   ```text
   Build command: npm run build
   Start command: npm start
   ```

4. Add a Railway volume mounted at `/app/data`. This is required so documents and sharing changes survive redeployments.
5. Deploy. Railway provides a public URL under **Settings → Networking**.
6. Open that URL and verify this review path:
   - Create a document as Maya.
   - Add heading/list formatting and refresh the page.
   - Share it with Sam.
   - Use the demo-user switcher to confirm Sam sees it under **Shared with me**.
7. Replace `LIVE_URL_TO_BE_ADDED` in `SUBMISSION.md` with the generated public URL.

## Render alternative

1. Create a new Render **Web Service** from the GitHub repository.
2. Use Node 20+ with build command `npm run build` and start command `npm start`.
3. Attach a persistent disk mounted at `/opt/render/project/src/data`.
4. Deploy and place the service URL in `SUBMISSION.md`.

## Important deployment note

The committed `data/store.json` provides the initial seed users and documents. The runtime writes new document and share data to this same file. A persistent volume is therefore mandatory for the deployed demo.
