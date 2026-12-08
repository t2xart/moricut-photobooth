# Security Policy

## Reporting a Vulnerability

If you discover a security issue in MoriCut, please **do not** open a public GitHub issue.
Instead, report it privately through [GitHub Security Advisories](https://github.com/t2xart/moricut-photobooth/security/advisories/new) with reproduction steps and impact details.

## Security Architecture Highlights

- **Local-First Media Processing**: Live webcam feeds, WebGL2 shaders, Floyd-Steinberg dithering, MediaPipe segmentation, and local MP3/LRC decoding execute client-side inside the browser.
- **Upload Validation**: Shared dual-city frames submitted to `/api/sessions` and `/api/sessions/:code/complete` are validated via Zod schemas and raw magic-byte inspection (`WebP`, `PNG`, `JPEG`, max `2 MB` per frame).
- **Capability Tokens & TTL**: Shared sessions use 128-bit NanoID capability tokens (`^[A-Za-z0-9_-]{8,32}$`) and expire automatically after 72 hours.
- **Path & Request Hardening**: Disk frame paths pass `resolveSafeInside()` traversal checks, HTTP headers are hardened via `helmet` and `Permissions-Policy`, and write endpoints apply `express-rate-limit`.
