---
name: security-privacy
description: Review Lukulu HQ source for secrets, authentication, authorization and safe handling of data.
---
# Security and Privacy
Use for authentication, Firebase, external integrations, user data, permissions and security reviews.
1. Never print, commit or request real secrets, API keys, session tokens or passwords.
2. Inspect client/server trust boundaries; use server-side authorization and input validation for protected actions.
3. Review Firebase rules and least-privilege access when relevant; do not assume defaults are secure.
4. Keep secrets in appropriate environment variables and maintain `.env.example` with placeholders only.
5. Avoid logging sensitive content, and handle errors without disclosing internals.
6. Document risks and verification steps without claiming a formal audit or compliance certification.