# PostFlow Azure Static Web Apps Deployment Files

Copy these files into your project root:

- `public/staticwebapp.config.json`
- `.github/workflows/azure-static-web-apps-postflow.yml`

The config file is copied by Vite into `dist/staticwebapp.config.json` during `npm run build`.

The workflow builds locally with `npm ci` and `npm run build`, then deploys the generated `dist` folder to Azure Static Web Apps with `skip_app_build: true`.

Required GitHub secret:

- `AZURE_STATIC_WEB_APPS_API_TOKEN`

You can get this token from the Azure Static Web App resource under **Manage deployment token**.
