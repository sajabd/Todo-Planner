# Daymark React Planner

A responsive React + Vite frontend for the Django planner API.

## Run locally

1. Install Node.js 18+.
2. In this folder, install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and set your Django API origin:

   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000
   VITE_REGISTER_PATH=/register/
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

5. Open the Vite URL shown in your terminal.

## Backend expectations / important integration notes

The frontend expects these endpoints:

- `POST /api/token/` — Simple JWT token obtain; JSON `{ "username": "...", "password": "..." }`
- `POST /api/token/refresh/` — JSON `{ "refresh": "..." }`
- `POST /register/` — registration JSON `{ "username": "...", "password": "..." }`
- `GET, POST /plans/`
- `GET, PUT, DELETE /plans/<id>/`
- `POST /plans/<plan_id>/attachments/`
- `DELETE /plans/attachments/<attachment_id>/`

Your current backend needs a few fixes before all views can work end-to-end:

1. In base `urls.py`, use `path("register/", UserRegister.as_view(), name="register")`. Do not omit `()`.
2. `PlanList.get()` must assign each filter result, e.g. `plans = plans.filter(...)`. Your weekly query should normally overlap the selected week (`start_date__lte=week_end`, `end_date__gte=week_start`).
3. `PlanListSerializer` should include `start_date` and `end_date` (and optionally `description`) so the frontend can categorize plans without fetching every detail endpoint.
4. In `PlanCreateSerializer`, remove `value` unless you add it to the model, and declare `year` and `month` as write-only fields if you intend to accept them. The serializer's create method should not try `Attachment.objects.save(...)`; for nested attachments use `Attachment.objects.create(...)`, or keep uploads on the separate attachment endpoint.
5. For a new plan, ensure `user` is set from `request.user` in the view and not accepted from arbitrary client data. A serializer can make `user` read-only.
6. `PlanDetail.put()` currently performs a full update. The frontend fetches the detail first, then sends all fields back when changing status or editing.
7. Add `MultiPartParser` and `FormParser` to `AttachmentListCreate` for multipart uploads.
8. Configure Django CORS to allow the Vite origin (typically `http://localhost:5173`) and serve uploaded media appropriately in development.
9. If you want users to click attachment URLs, ensure `AttachmentSerializer` returns a usable file URL and that Django's media files are served/configured.

## Notes

- This starter stores JWT tokens in `localStorage` for simplicity. For a production app, consider a more secure cookie-based approach and review your deployment's HTTPS/CORS settings.
- Calendar weeks start on Monday.
- Yearly/monthly/weekly list loading currently makes several API requests and enriches list results with detail requests as a compatibility fallback. Adding dates to the list serializer and offering a combined endpoint would make it more efficient.
