# Data Detective
Next App Router proxies /api/v1 to private FastAPI. PostgreSQL stores identities, hashed opaque sessions, single-use recovery links and player progress. Redis provides shared throttling. Browser requests use HttpOnly SameSite cookies and require a custom header for mutations. No cross-origin API access. Terminate TLS before deployment and enable secure cookies. Local recovery links go to a private file for development only.

Future phases use a separate PostgreSQL instance with mission-specific read-only grants and bounded queries. Never use the application connection for player SQL. Run Python in a separate origin worker without credentials. Keep private rules outside both web build context and investigation DB. Authorize assets and grade submissions in the API. Add domain tables with their owning phase.
 
Repository and remote initially empty. Only the supplied brief is available. Dataset, mission definitions, documents, interviews and grading keys are missing. Public metadata is a development fixture.

## Case file update
The subsequent 38-page case PDF supersedes the initial metadata fixture. Pages 2–5 supply the opening and annual reports. Only the six introductory scenes and report rows are served via the authenticated case endpoint. The complete PDF contains spoilers and must stay outside the web bundle. Detailed transaction records still need generation. The first review uses a server-graded financial finding, with no code execution yet.
