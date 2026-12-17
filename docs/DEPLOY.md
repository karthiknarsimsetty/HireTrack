# Deploy HireTrack later

This repository includes a [Render Blueprint](../render.yaml) for a single Node web service. Express serves both the Vite build and the API. The local development database and uploaded files stay on your computer. These steps create a separate hosted environment when you choose to go live.

## Prepare MongoDB Atlas

1. Create a dedicated Atlas database user with read and write access to the `hiretrack` database. Use a separate cluster or database for demonstrations.
2. In Atlas choose **Connect**, select the Node.js driver, then copy the connection string. Use the database name `hiretrack` before the query string. Replace the credential placeholders with URL-encoded values.
3. Restrict access to the service's outbound addresses. See the [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) and [Render outbound addresses](https://render.com/docs/outbound-ip-addresses). A newly created service may need a redeploy after its addresses are added to Atlas.

## Prepare Render

1. Review the repository contents, screenshots and Code0 notes. Keep `.env`, `.local`, uploaded résumés, account data and unredacted screenshots out of Git.
2. After publishing to your chosen Git host, import the repository as a Blueprint. Check the proposed plan and region before confirming. Set `MONGODB_URI` in Render's secret prompt. Keep the generated `JWT_SECRET` stable between deploys. See the [Blueprint reference](https://render.com/docs/blueprint-spec).
3. Check that `TRUST_PROXY_HOPS=1` matches the actual proxy path before relying on IP-based rate limiting. Keep `SECURE_COOKIE=true` on HTTPS.
4. Demo sessions are off in production by default. Set `ENABLE_DEMO=true` only if you want visitors to create temporary workspaces with fictional records. Samples expire after 24 hours and consume database storage until removed by MongoDB.

## Verify before sharing

- Check that `/healthz` returns HTTP 200 and `{"ready":true}`. A disconnected MongoDB connection returns 503.
- In a private browser window, create a sample account. Add an application, schedule an interview, refresh and check the calendar.
- Upload a fictional PDF, attach it and download it. Sign in as a different user and check file and application isolation.
- Check logout, expired sessions and the HTTPS session cookie. Review error logs for sensitive information.
- Re-run `npm test` and `npm run test:browser` locally. The local tests create isolated databases. Keep automated test traffic away from a public database.

## Limits

The application accepts PDFs up to 2 MB and limits each account to ten versions. It checks the file signature and end marker and delivers downloads as attachments. It does not scan files for malware. Use fictional files for the assessment. For broader use, add scanning, account recovery, storage monitoring, backup procedures and shared rate limiting for multiple application instances.
