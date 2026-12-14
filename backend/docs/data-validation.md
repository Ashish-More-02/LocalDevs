# Data Validation in LocalDevs

## The key idea

**MongoDB is schema-less.** By default it stores *any* document you send it: wrong
types, missing fields, extra fields, all accepted.

Rules like `required`, `minlength` and `enum` in `src/models/users.js` are checked by
**Mongoose, inside our Node app**, before data is sent to MongoDB. MongoDB knows
nothing about them.

So if something writes to the database **without going through Mongoose**, none of
those rules apply. Examples:

- Editing data by hand in MongoDB Compass, mongosh or the Atlas UI
- Another app or script connecting to the same database
- Mongoose update calls without `{ runValidators: true }`
- Raw driver calls such as `User.collection.insertOne(...)`

The one rule MongoDB already enforces for us is `unique: true` on `email`. That's
not really a validator: it creates a **unique index**, and MongoDB itself rejects
duplicates.

---

## The validation layers

Data entered by a user normally passes through several checks before it is saved:

```
 User types data
       │
       ▼
┌──────────────────────┐  Layer 1: Frontend (React form checks, HTML `required`, etc.)
│  Frontend validation │  Purpose: fast feedback and good UX.
└──────────────────────┘  ⚠ NOT security: anyone can skip it with Postman/curl.
       │  HTTP request
       ▼
┌──────────────────────┐  Layer 2: Backend controllers / validation middleware
│  Controller checks   │  Purpose: business rules and request shape
└──────────────────────┘  (e.g. "only these fields can be updated", password strength,
       │                   validator.js email check, "can't edit someone else's profile").
       ▼
┌──────────────────────┐  Layer 3: Mongoose schema (src/models/*.js)
│  Mongoose validation │  Purpose: types, required, min/max, enum, defaults.
└──────────────────────┘  Runs on save()/create(); on updates ONLY with runValidators: true.
       │
       ▼
┌──────────────────────┐  Layer 4 (optional): MongoDB server-side $jsonSchema validator
│  MongoDB validation  │  Purpose: last safety net that protects the DB from ANY writer.
└──────────────────────┘  NOT set up in this project (see below).
       │
       ▼
   💾 Stored
```

### What LocalDevs uses today

| Layer | Status |
|---|---|
| 1. Frontend | Coming when the frontend is built |
| 2. Controllers | ✅ Basic checks: required signup fields, existing email, empty update body (`src/controllers/`) |
| 3. Mongoose schema | ✅ `src/models/users.js`, with `runValidators: true` on updates |
| 4. MongoDB `$jsonSchema` | ❌ Not used (not needed yet) |

**Rule of thumb:** never trust Layer 1 alone. The backend (Layers 2 + 3) must always
validate, because requests can come from anywhere.

---

## Do we need Layer 4 (MongoDB validation)?

**Not right now.** Layers 2 + 3 are enough while:

- this backend is the **only** thing writing to the database, and
- every write goes through Mongoose with validators on.

**Consider adding it when:**

- a second service, script or language writes to the same database
- people edit production data by hand
- bad data would be very costly (payments, audit logs, …)
- the app goes to production and you want an extra safety net

**Trade-offs:** rules then live in two places, and you need the `dbAdmin` role on
Atlas to run `collMod`. The database can also reject writes that Mongoose allowed
if the two layers get out of sync.

---

## How to add Layer 4 later (scalable, all models at once)

Mongoose 8.11+ can turn a schema into MongoDB's `$jsonSchema` format with
`schema.toJSONSchema()`, so you don't have to write the rules twice.

> Note: the generated schema includes **types, required fields and enums**. It does
> **not** include `minlength`/`maxlength`/`min`/`max`/custom validators; those
> stay checked by Mongoose only. That's fine: Layer 4 is a structural safety net.

### 1. Helper: syncs every registered model

```js
// src/config/syncValidators.js
const mongoose = require("mongoose");

async function syncValidators({ level = "moderate", action = "error" } = {}) {
  const db = mongoose.connection.db;

  for (const model of Object.values(mongoose.models)) {
    const name = model.collection.collectionName;
    const $jsonSchema = {
      bsonType: "object",
      ...model.schema.toJSONSchema({ useBsonType: true }),
    };

    await model.createCollection(); // does nothing if it already exists
    await db.command({               // always apply/refresh the rules
      collMod: name,
      validator: { $jsonSchema },
      validationLevel: level,        // "moderate" = don't block old invalid docs
      validationAction: action,      // "warn" = only log violations (good to start)
    });
    console.log(`✔ validator synced: ${name}`);
  }
}

module.exports = { syncValidators };
```

### 2. Run it as a script (recommended)

```js
// scripts/syncValidators.js
require("dotenv").config();
require("../src/models/users");   // require EVERY model file here
const mongoose = require("mongoose");
const { connectDB } = require("../src/config/db");
const { syncValidators } = require("../src/config/syncValidators");

connectDB().then(() => syncValidators()).finally(() => mongoose.disconnect());
```

```json
// package.json
"scripts": { "db:sync": "node scripts/syncValidators.js" }
```

Run `npm run db:sync` after changing a schema or when deploying. New models are picked
up automatically once their file is required.

**Reusing it in another project:** copy `syncValidators.js` over, require all model
files, connect, and call `syncValidators()`. Nothing in it is specific to LocalDevs.

### 3. Check it worked

- MongoDB Compass → collection → **Validation** tab
- or in mongosh: `db.getCollectionInfos({ name: "users" })`

---

## Gotchas to remember

- **Mongoose update validation is off by default.** Always pass
  `{ runValidators: true }` to `findByIdAndUpdate` / `updateOne` / `updateMany`.
- **`autoCreate: false` alone isn't enough** to create a collection with a validator.
  Building the `unique` index on `email` creates the collection anyway. That's why the
  helper always runs `collMod` afterwards.
- **`additionalProperties: false`** in `$jsonSchema` would also have to allow `_id`,
  `__v`, `createdAt` and `updatedAt`. Otherwise MongoDB rejects Mongoose's own writes.
- **Error code `121`** (`MongoServerError: Document failed validation`) means MongoDB's
  validator rejected the write, not Mongoose.
- **`validationLevel: "strict"`** on an existing collection blocks updates to old
  documents that don't match the rules. Prefer `"moderate"` for existing data.

## References

- MongoDB schema validation: https://www.mongodb.com/docs/manual/core/schema-validation/
- Mongoose validation: https://mongoosejs.com/docs/validation.html
