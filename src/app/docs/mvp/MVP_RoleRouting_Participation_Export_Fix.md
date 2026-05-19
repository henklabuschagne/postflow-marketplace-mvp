# MVP Role Routing Participation Export Fix

## Issue

The app failed at runtime with:

`The requested module '/src/app/lib/roleRouting.ts' does not provide an export named 'PARTICIPATION_FULL_REGISTER_ROLES'`

## Cause

A later MVP package replaced `src/app/lib/roleRouting.ts` with an older version that did not include the final audit participation visibility exports required by `ProjectParticipationTab.tsx`.

## Fix

This package restores the participation routing exports:

- `PARTICIPATION_FULL_REGISTER_ROLES`
- `PARTICIPATION_OWN_RECORD_ROLES`
- `PARTICIPATION_VISIBLE_ROLES`

It also preserves the final role-policy correction where `PROJECT_MUTATION_ROLES` only includes:

- `Admin`
- `Producer`

Talent roles remain able to contribute through assigned workflow permissions, but they are not project mutation roles.

## Scope

This is an export/policy merge fix only. It does not change the project engine, deliverable workflow engine, schedule engine, approval engine, asset engine, or app store mutation logic.
