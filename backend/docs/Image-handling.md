# Image Handling (ImageKit)

LocalDevs uses **[ImageKit](https://imagekit.io)** to store, optimize and serve images such as user profile photos.
We use the official Node.js SDK: [`@imagekit/nodejs`](https://github.com/imagekit-developer/imagekit-nodejs).

## Why ImageKit

- **Storage + CDN in one place.** Upload once and serve from a global CDN. No separate S3 bucket or CloudFront setup.
- **Transformations through the URL.** Resize, crop, change quality or format (e.g. WebP) by building a URL. We don't need image processing (like `sharp`) on our server.
- **Simple SDK.** Upload, URL building and auth helpers are in one package, with TypeScript types.
- **Free tier.** Enough for a small project like this one.

## What the SDK offers

| Feature | How |
| --- | --- |
| Upload files | `client.files.upload({ file, fileName })`: accepts a read stream, `File`, `Response` or `toFile(...)` |
| URL transformations | `client.helper.buildSrc({ urlEndpoint, src, transformation: [...] })`: width, height, crop, quality, format |
| Overlays | Image or text overlays (watermarks, labels) inside `transformation` |
| Signed URLs | `signed: true, expiresIn: 3600` for private or expiring links |
| Client-side uploads | `client.helper.getAuthenticationParameters()` returns `{ token, expire, signature }` so the frontend can upload directly |
| Webhooks | Helpers to verify webhook signatures |
| Reliability | 2 retries by default with backoff, and a 60s timeout. Both can be changed with `maxRetries` and `timeout`. |
| Errors | Typed errors such as `ImageKit.APIError`, `AuthenticationError`, `RateLimitError` and `NotFoundError` |
| File management | Delete, list, tags, folders and metadata. See the SDK's [api.md](https://github.com/imagekit-developer/imagekit-nodejs/blob/main/api.md). |

Requires **Node.js 20+**.

## Compared with other providers

| | ImageKit | Cloudinary | AWS S3 + CloudFront | Firebase Storage |
| --- | --- | --- | --- | --- |
| Storage + CDN | Built in | Built in | Two services to set up | Built in (Google CDN) |
| URL-based transforms | Yes | Yes (most features) | No (needs Lambda or `sharp`) | No (needs an extension or function) |
| Auto WebP/AVIF | Yes | Yes | Manual | Manual |
| Setup effort | Low | Low | High | Medium |
| Free tier | Generous for small apps | Credit-based, can run out sooner | Pay per use | Limited |
| Can use existing storage (S3 etc.) | Yes | Limited | n/a | No |
| Best for | Simple image delivery and optimization | Heavy media and video workflows | Full control, AWS-native apps | Apps already on Firebase |

### Free tier comparison

| Service | Free tier | Best for | Trade-off |
| --- | --- | --- | --- |
| **ImageKit** | 3 GB storage + 20 GB/month bandwidth | On-the-fly resizing, WebP/AVIF, URL transforms | Hard stop on bandwidth/features once monthly limits are exceeded |
| Cloudflare R2 | 10 GB storage, zero egress fees (1M writes, 10M reads/month) | High-traffic apps, raw file storage | Credit card required; no image resizing on storage alone |
| Cloudinary | 25 credits/month (shared: 1 credit = 1 GB storage, 1 GB bandwidth or 1,000 transforms) | Rich media pipelines (face crop, overlays) | Credits burn fast when generating multiple sizes |
| UploadThing | 2 GB storage, unlimited uploads/downloads | Quick setup in React / Next.js | Smaller storage, few image transforms |

> Free-tier numbers change often. Check each provider's pricing page before relying on them.

## Limits

**Free plan (ImageKit)**
- 3 GB storage and 20 GB bandwidth per month.
- When a monthly limit is hit, delivery or features stop until the next cycle (or an upgrade). There is no automatic pay-as-you-go overflow.
- Keep images small: resize/compress before upload and serve transformed sizes (e.g. 200×200 avatars) instead of originals, so bandwidth lasts longer.

**SDK (`@imagekit/nodejs`)**
- Needs **Node.js 20+** (also runs on Deno, Bun, Cloudflare Workers and Vercel Edge). **React Native is not supported.**
- Uses the **private key**, so it must only run on the backend. The frontend should upload with auth params from `getAuthenticationParameters()`.
- Default request **timeout is 60s** with **2 retries**. Large uploads on slow networks may need a higher `timeout`.
- Version 7 differs from the older `imagekit` package (different package name and methods), so older tutorials and code samples won't work as-is.
- May include small breaking changes (types or internals) even in minor releases, so pin the version in `package.json`.

**Decision:** ImageKit gives us upload, CDN and transformations with the least setup. Cloudinary is the closest alternative but has more than we need. S3 would mean building the image pipeline ourselves.

## Setup

```bash
npm install @imagekit/nodejs
```

`.env`:

```env
IMAGEKIT_PRIVATE_KEY=your_private_key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_imagekit_id
```

> Keep the private key on the backend only. Never send it to the frontend.

## SDK usage (reference)

```js
const ImageKit = require("@imagekit/nodejs");

// Reads IMAGEKIT_PRIVATE_KEY from env by default
const imagekit = new ImageKit();

// Upload (e.g. a profile photo)
const result = await imagekit.files.upload({
  file: fs.createReadStream(filePath),
  fileName: `user-${userId}.jpg`,
});
// Save result.url and result.fileId on the user document

// Build an optimized URL
const avatarUrl = imagekit.helper.buildSrc({
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
  src: "/user-123.jpg",
  transformation: [{ width: 200, height: 200, crop: "maintain_ratio", quality: 80, format: "webp" }],
});
```

## Upload approaches: Option A vs Option B

There are two common ways to get a photo from the user's computer into ImageKit. **LocalDevs currently uses Option A.**

### Option A: upload through our backend (current)

The browser sends the file to our server, and our server sends it on to ImageKit.

```mermaid
sequenceDiagram
    participant B as Browser (React)
    participant S as Our backend (Express)
    participant IK as ImageKit
    participant DB as MongoDB

    B->>S: PATCH /api/updateuser (FormData: photo file)
    S->>S: multer → req.file.buffer (checks: image, ≤ 5 MB)
    S->>IK: files.upload(toFile(buffer))
    IK-->>S: { url, fileId }
    S->>DB: save photoUrl + photoFileId
    S->>IK: delete old photo
    S-->>B: updated user
```

### Option B: upload directly from the browser to ImageKit

Our backend only gives the browser a short-lived signature. The browser uploads straight to ImageKit, then sends the result to our backend.

```mermaid
sequenceDiagram
    participant B as Browser (React)
    participant S as Our backend (Express)
    participant IK as ImageKit
    participant DB as MongoDB

    B->>S: GET /api/imagekit-auth (with JWT)
    S-->>B: getAuthenticationParameters() → { token, expire, signature }
    B->>IK: upload file directly (ImageKit frontend SDK + signature)
    IK-->>B: { url, fileId }
    B->>S: PATCH /api/updateuser { photoUrl, photoFileId }
    S->>S: verify the url belongs to our ImageKit endpoint
    S->>DB: save photoUrl + photoFileId
    S-->>B: updated user
```

### Comparison

| | Option A: through backend | Option B: direct from browser |
| --- | --- | --- |
| Image bytes pass through our server | Yes | No |
| Backend packages | `multer` + `@imagekit/nodejs` (`toFile`, `files.upload`) | `@imagekit/nodejs` (`getAuthenticationParameters` only) |
| Frontend complexity | Low: plain `FormData` + `fetch` | Higher: ImageKit frontend SDK + extra auth request |
| Validation (type, size) | On our server, fully under our control | Mostly on the frontend and in ImageKit upload settings |
| Trust | Server knows the photo is real, because it uploaded it | Server must check the `url`/`fileId` the browser sends back |
| Server load and bandwidth | Every upload uses our server's memory and bandwidth | Almost none |
| Large files and upload progress bars | Harder (memory, timeouts) | Easy, built into the frontend SDK |
| URL uploads (`photoUrl`) | Supported | Still needs a backend path, as in Option A |
| Good for | Learning, small apps, full control | Production, many or large uploads |

### When to switch to Option B

Option A is the right choice for LocalDevs right now: it's simple, it's validated on the server, and it's easy to follow.

Consider switching when one of these happens:
- Users upload large files (more than ~5–10 MB) or many files at once.
- Uploads start using noticeable server memory or bandwidth.
- The UI needs upload progress bars.

Before switching, check the current frontend SDK and its guide on [imagekit.io/docs](https://imagekit.io/docs). The backend side only needs `imagekit.helper.getAuthenticationParameters()` (see [What the SDK offers](#what-the-sdk-offers)).

## How LocalDevs uses it

Code:
- [src/config/imagekit.js](../src/config/imagekit.js): `uploadUserPhoto(file, photoUrl)`, `uploadImageFromFile`, `uploadImageFromUrl` and `deleteImage(fileId)`
- [src/middlewares/upload_middleware.js](../src/middlewares/upload_middleware.js): `uploadPhoto`, which uses multer to read an optional file field named `photo`

### How the functions in `imagekit.js` call each other

```mermaid
flowchart TD
    A["Controllers<br/>signup / updateUser"] -->|"req.file, photoUrl"| B["uploadUserPhoto(file, photoUrl)<br/>picks the source + validates the URL"]
    A -->|"old / unused fileId"| G["deleteImage(fileId)"]

    B -->|"file was sent"| C["uploadImageFromFile(file, fileName)<br/>Buffer → File with toFile()"]
    B -->|"only photoUrl was sent"| D["uploadImageFromUrl(imageUrl, fileName)<br/>passes the URL as-is"]
    B -->|"nothing sent"| N["returns null<br/>(default photo is kept)"]

    C --> E["uploadToImageKit(file, fileName)<br/>imagekit.files.upload(...)"]
    D --> E

    E -->|"{ url, fileId }"| F["Saved on the user in MongoDB<br/>photoUrl + photoFileId"]
    G --> H["imagekit.files.delete(fileId)"]
```

A photo can come from either source:

1. **A file from the user's computer**: send `multipart/form-data` with a `photo` field. Multer keeps the file in memory (it's never written to disk) and the server sends it to ImageKit. Only images up to **5 MB** are accepted. Anything else gets a `400`.
2. **A public image URL**: send `photoUrl`. ImageKit's servers download it.

If both are sent, the file wins.

| Route | File from computer (`multipart/form-data`) | URL (JSON) |
| --- | --- | --- |
| `POST /signup` | `photo` = file, other fields as normal form fields | `{ ..., "photoUrl": "https://..." }` |
| `PATCH /api/updateuser` | `photo` = file, plus optional `data` = JSON **string** of other fields, e.g. `'{"about":"hi"}'` | `{ "data": { "photoUrl": "https://..." } }` |

### React example: update the profile photo (file or URL)

A basic form where the user either picks a file from their computer or pastes an image URL, sees a preview, and saves it.

```jsx
import { useState } from "react";

const API_URL = "http://localhost:8000";

export default function UpdatePhotoForm({ token }) {
  const [mode, setMode] = useState("file"); // "file" | "url"
  const [file, setFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [about, setAbout] = useState("");
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const picked = e.target.files[0];
    if (!picked) return;

    // same checks as the backend, so the user gets feedback before uploading
    if (!picked.type.startsWith("image/")) return setMessage("Please pick an image file");
    if (picked.size > 5 * 1024 * 1024) return setMessage("Image must be 5 MB or less");

    setFile(picked);
    setPreview(URL.createObjectURL(picked)); // local preview, nothing uploaded yet
    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      let res;
      const data = about ? { about } : {}; // other optional fields to update

      if (mode === "file") {
        if (!file) throw new Error("Please choose a photo");

        // 1) File from the computer -> multipart/form-data
        const form = new FormData();
        form.append("photo", file); // field name must be "photo"
        form.append("data", JSON.stringify(data)); // other fields go as a JSON string

        res = await fetch(`${API_URL}/api/updateuser`, {
          method: "PATCH",
          // don't set Content-Type here, the browser adds it with the boundary
          headers: { Authorization: `Bearer ${token}` },
          body: form,
        });
      } else {
        if (!photoUrl) throw new Error("Please paste an image URL");

        // 2) Image URL -> normal JSON
        res = await fetch(`${API_URL}/api/updateuser`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ data: { ...data, photoUrl } }),
        });
      }

      const result = await res.json();
      if (!res.ok) throw new Error(result.message);

      // the backend returns the user with the new ImageKit url
      setPreview(result.data.photoUrl);
      setMessage("Profile updated!");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label>
          <input type="radio" checked={mode === "file"} onChange={() => setMode("file")} />
          Upload from computer
        </label>
        <label>
          <input type="radio" checked={mode === "url"} onChange={() => setMode("url")} />
          Use image URL
        </label>
      </div>

      {mode === "file" ? (
        <input type="file" accept="image/*" onChange={handleFileChange} />
      ) : (
        <input
          type="url"
          placeholder="https://example.com/me.jpg"
          value={photoUrl}
          onChange={(e) => {
            setPhotoUrl(e.target.value);
            setPreview(e.target.value);
          }}
        />
      )}

      {preview && <img src={preview} alt="Preview" width={120} height={120} />}

      <textarea placeholder="About (optional)" value={about} onChange={(e) => setAbout(e.target.value)} />

      <button type="submit" disabled={loading}>
        {loading ? "Uploading..." : "Save"}
      </button>

      {message && <p>{message}</p>}
    </form>
  );
}
```

**Signup works the same way**, with two differences:
- `POST ${API_URL}/signup` with no token.
- With a file, append every field directly to the form instead of a `data` string:

```js
const form = new FormData();
form.append("firstName", firstName);
form.append("lastName", lastName);
form.append("email", email);
form.append("password", password);
form.append("gender", gender);
if (file) form.append("photo", file); // or send JSON with photoUrl instead

await fetch(`${API_URL}/signup`, { method: "POST", body: form });
```

> If the React app runs on a different port (e.g. Vite on `5173`), the backend needs CORS enabled (`npm i cors` and `app.use(cors({ origin: "http://localhost:5173" }))`). It isn't set up yet.

- **Signup**: the photo is optional. If one is sent, it's uploaded to ImageKit (folder `/localdevs/users`) and the ImageKit `url` + `fileId` are saved as `photoUrl` + `photoFileId`. If not, the schema's default photo is used.
- **Update**: the new photo is uploaded, the user is updated, and then the **old photo is deleted** from ImageKit.
- If the upload fails (bad URL, file isn't an image or is too big, or the URL's server is slower than 8s), the API returns `400` and nothing is saved.
- If saving to MongoDB fails after the upload, the just-uploaded photo is deleted, so no orphan files are left.
- `photoFileId` is set only by the server. Clients can't send it in updates.
- File names are generic (`user-photo_<random>`) because the name is part of the public URL.

**Note:** Store both `url` and `fileId` in MongoDB. You need the `fileId` to delete or replace the image later.
