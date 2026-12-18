# API layer

Every call the Tutor App makes to the NestJS API lives in this folder.
Components never call the HTTP client directly: they use the hooks and
functions exported by one area folder (`@/api/courses`, `@/api/quizzes`, ...).

```
src/api/
├── core/                 HTTP plumbing shared by every area
│   ├── generated/schema.ts   types generated from openapi/openapi.json (do not edit)
│   ├── http-client.ts        openapi-fetch client: bearer token, refresh-and-retry, unwrap()
│   ├── session.ts            access token in memory, refresh cookie, single-flight refresh
│   ├── errors.ts             ApiError (with the API's error code), NetworkError
│   ├── api-context.ts        useApi(), useAuth()
│   ├── api-provider.tsx      <ApiProvider>: client + session + TanStack Query
│   ├── multipart.ts          fileUpload() / formUpload() for multipart endpoints
│   ├── request.ts            toId(), isNumericId(), notRetried, QueryParams/JsonBody/... helpers
│   └── common.dto.ts         DTOs shared by several areas (ReorderDto, PageMetaDto, ...)
├── <area>/               one folder per group of endpoints
│   ├── <area>.dto.ts         request/response DTOs of the area
│   ├── <area>.types.ts       area types derived from the DTOs (query params, enums, inputs)
│   ├── <area>.api.ts         create<Area>Api(client) + use<Area>Api(): one function per endpoint
│   ├── <area>.keys.ts        TanStack Query keys of the area
│   ├── <area>.queries.ts     query hooks and cache helpers (useXxx, useStoreXxx)
│   └── index.ts              the area's public surface
└── query-keys.ts         all areas' keys in one `queryKeys` object (for cross-area cache work)
```

## Areas

| Folder           | Endpoints                                                             |
| ---------------- | --------------------------------------------------------------------- |
| `auth`           | `/auth/*`: login, accept invite, logout, passwords, account deletion  |
| `catalog`        | `/public/*`: subjects, syllabus, published course search              |
| `courses`        | `/tutor/courses`: CRUD, duplicate, unpublish, thumbnail, preview, PDF |
| `curriculum`     | units, subunits, lesson placement and ordering                        |
| `lessons`        | lesson details, lesson video, files (attachments)                     |
| `past-papers`    | past paper questions of a lesson                                      |
| `chapters`       | chapters (timestamps) of a video                                      |
| `videos`         | resumable video uploads, processing status, playback                  |
| `quizzes`        | quizzes, questions, images, CSV import, preview                       |
| `publishing`     | readiness checklist, submissions, submit/withdraw/unpublish/republish |
| `insights`       | course and lesson statistics, hardest questions                       |
| `pricing`        | course list price, sales, price history, tutor earnings               |
| `reviews`        | course reviews and replies                                            |
| `reports`        | content reports from students                                         |
| `profile`        | own profile, photo, public preview                                    |
| `qualifications` | qualifications and their documents                                    |
| `achievements`   | achievements                                                          |
| `feedback`       | pilot feedback about the app                                          |

## Usage

```tsx
import { useCoursesApi, useStoreCourse, useTutorCourses } from '@/api/courses';

const courses = useTutorCourses(); // query hook
const coursesApi = useCoursesApi(); // calls for mutations
const storeCourse = useStoreCourse();

storeCourse(await coursesApi.update(course.id, body));
```

- IDs are passed as the strings the DTOs carry; the API functions convert them
  for the path.
- Every function resolves with the response DTO or throws `ApiError` /
  `NetworkError` (from `@/api/core`).

## Adding an endpoint

1. `pnpm api:sync && pnpm api:generate` to refresh `core/generated/schema.ts`.
2. Re-export any new DTOs from the area's `<area>.dto.ts`.
3. Add a function to `create<Area>Api` in `<area>.api.ts` (and a query hook in
   `<area>.queries.ts` if it is a read). A new area gets a new folder with the
   same files.
