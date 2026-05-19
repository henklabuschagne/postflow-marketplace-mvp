# PostFlow Combined Changed Files Package

This package combines all changed-file packages generated in this conversation so far.

Apply by copying the `src` folder into your local app root and allowing these files to replace existing files with the same paths.

## Merge order used

Later packages override earlier versions of the same file:

1. Routing/RBAC refactor
2. Public pages stabilisation
3. Responsive width stabilisation
4. Talent/project visibility mock-data alignment
5. Project 2/3 mock depth expansion
6. Public pages mock functionality expansion

## Included change areas

- Route-level RBAC and role landing paths
- Dedicated client review route
- Public page navigation cleanup
- Responsive width/page shell stabilisation
- Talent/viewer/client project visibility through mock assignments
- Deeper mock data for Night Runner and Summer Breeze
- Expanded public Marketplace, Discovery, Talent Network, Talent Profile, and Landing mock functionality
- Specs under `src/app/docs/...`

## After copying

Run your normal local checks:

```bash
npm install
npm run build
```

Then test the main routes:

- `/`
- `/marketplace`
- `/discovery`
- `/talent`
- `/app/dashboard`
- `/app/projects`
- `/app/review`
- `/app/platform`

Also test demo talent/client users to confirm project visibility.
