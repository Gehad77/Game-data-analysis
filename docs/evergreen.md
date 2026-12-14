# Evergreen operations and validation

## Inputs and trust boundary
The player ZIP contains a standalone SQLite database, PLAYER.md and counts.json. The application uses SQLite directly. No bulk PostgreSQL import is necessary. The original player file stays byte-identical. Store on a local, read-only filesystem with no WAL or concurrent writer. The backend checks its SHA-256, SQLite integrity and foreign keys, table allowlist and exact counts on first use. Restart the API when changing files.

On a new host, provision only the following files under private/evergreen on the backend from the reviewed deployment. This is not a browser download.

- evergreen.sqlite and reviewed.json (SHA-256 and logical-to-physical mapping)
- questions.json (ten player prompts)
- documents.json and translations.json (reference inventory and Arabic source/body pairs)
- rubric.json (server-only expected structured findings and evaluation criteria)

To inspect a fresh delivery in an empty staging directory from the repository root, run scripts/inspect-evergreen with the player and developer ZIP paths in that order. It reads only the named SQLite member and lists the developer archive. It does not run a supplied generator. It produces inspection.json and candidate.json. Counts are an initial mapping heuristic only. Verify semantic names and columns before activation. Independently run the reviewed reference reconciliation, check adjustment and confirmation cardinality, compare integer annual amounts against the developer guide and validate the documentary links. Provision the reviewed private material separately. Never approve a new database solely by copying a hash.

## Financial rules
Annual reports are contextual EGP summaries. Transaction-level calculations use integer piasters. Absence of an adjustment contributes zero. A documented adjustment can coexist with an unexplained balance. Aggregate before joining review events, since those are one-to-many. Guided rows use comma-separated columns without a header. Ordering does not matter. Question five accepts nonzero monthly groups, annual groups and the pair of dates together. T and R indicate transaction and review associations. The tenth question uses the common verdict form. Open mode allows immediate report submission.

## Limits
Authenticated query and preview endpoints return at most 200 rows and about 1 MB per page, with a three-second SQLite VM deadline and 60 queries per player per minute. The UI requests 100 rows. Use a deterministic ORDER BY for stable pagination. The server opens a separate read-only SQLite connection with a default-deny authorizer and statement limits. It is not an OS-isolated database service. Apply process-level limits before untrusted public traffic.

The notebook is a dedicated browser worker under a sandboxed opaque-origin frame. A restrictive CSP blocks network requests. Public runtime assets are transferred without cookies. The worker receives code and the current result page only. Use SQL to aggregate large datasets first. df is rebuilt on every cell. Other variables persist until restart. Startup has a 60-second deadline, later cells 15 seconds. DataFrame displays are capped at 100 rows by 40 columns. No hard browser memory quota is guaranteed.

A workspace holds the latest 25 distinct queries, cells and outputs, notes, document links, answer drafts and report draft. Wait for Saved before leaving. Saves are capped at 3 MB. The API retains the most recent 25 submissions per mode. Recovery from simultaneous edits on multiple devices is not implemented.

Grading compares structured values, selected interpretations, independent references and attribution. SQL is rerun against the snapshot and checked for source reads and financial results. Python output is checked against expected figures without server execution. This is a consistency check, not proof that the submitted code produced that output. Narrative fields have completeness checks and structured companion choices. They do not receive expert semantic review. A correct suspect alone cannot pass.
