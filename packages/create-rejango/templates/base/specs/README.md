# Spec-Driven Development (`specs/`)

Use this directory to write short, unambiguous feature specs before implementing non-trivial full-stack changes with AI coding agents or teammates.

## Workflow

1. Create `specs/<NNN>-<feature-slug>.md` using the template below.
2. Implement backend models, serializers, views, and tests in `backend/apps/`.
3. Sync the OpenAPI contract & TypeScript definitions with `make api-types`.
4. Implement frontend UI & API calls in `frontend/src/`.
5. Verify with `make lint` and `make test`.

---

## Feature Spec Template

```markdown
# Spec: <Feature Title>

## Goal
One-paragraph description of the user problem and expected outcome.

## Data Model (`backend/apps/<app>/models.py`)
- Model(s), fields, indexes, constraints, and ownership rules.

## API Contract (`/api/...`)
- Endpoints, HTTP methods, permissions (`IsAuthenticated`, `IsOwner`, etc.), request/response fields.

## Frontend (`frontend/src/...`)
- Routes, components, state/error handling, and UX states (loading, empty, error).

## Verification
- [ ] Django API unit tests added & passing (`make test`)
- [ ] OpenAPI schema & TypeScript types synced (`make api-types`)
- [ ] `make lint` & `cd frontend && npm run build` passing
```
