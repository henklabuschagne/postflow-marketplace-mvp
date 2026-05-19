# Client Review Portal Polish Spec

## Purpose

Polish the client review experience without touching the project or deliverable engines.

The client portal should feel like a focused external review environment, not the full internal production workspace.

## Problems addressed

- Client review rendered inside the normal protected app shell and also rendered its own top bar, creating multiple bars at the top.
- Client review content used one hardcoded review context.
- The portal did not clearly explain what clients can and cannot access.
- The review screen lacked a concise review checklist and client-safe access explanation.

## Implemented changes

- `ProtectedLayout` now hides the normal `GlobalTopBar` for `/app/review` routes.
- `ClientReviewPortal` no longer uses the generic internal `TopBar` component.
- A dedicated client review header provides profile access and sign out without exposing normal internal navigation.
- Client review mock data is resolved by user email.
- Review scope, checklist, allowed actions, and client-safe access notes are displayed above the player.

## Explicit non-goals

This package does not change:

- project store logic
- deliverable workflow logic
- version control
- approval engine
- schedule engine
- asset engine
- project permissions engine
- routing roles, except isolating the client review shell visually

## Expected result

Client users should see one focused client-review header, not multiple global bars. They should understand that this is an external review portal with approve/request-changes/comment/download actions, while internal production controls remain hidden.
