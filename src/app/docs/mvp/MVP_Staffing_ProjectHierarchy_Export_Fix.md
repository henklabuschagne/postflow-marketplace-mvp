# MVP Staffing Project Hierarchy Export Fix

## Issue

After applying `postflow-mvp-application-to-staffing-flow`, the browser reported:

```txt
Uncaught SyntaxError: The requested module '/src/app/lib/projectHierarchyMockData.ts' does not provide an export named 'removeProjectFromMock'
```

## Cause

The application-to-staffing package included a newer `projectHierarchyMockData.ts` file for the staffing bridge, but it overwrote the previous production-creation package version that exported:

- `updateProjectInMock`
- `removeProjectFromMock`
- project localStorage persistence helpers

`appStore.ts` still imports those functions, so the app failed at module load time.

## Fix

This replacement file merges both requirements:

- keeps production creation persistence exports
- keeps `removeProjectFromMock`
- keeps `updateProjectInMock`
- adds the staffing bridge export `addProjectTeamAccessMember`
- persists staffed project-team access through `postflow:mvp:project-team-access:v1`

## Scope

No project/deliverable engine rewrite was done.
