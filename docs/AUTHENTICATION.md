# Authentication

Account mode uses Supabase email/password Auth, with registration, optional email verification, sign-in, sign-out and password recovery. Guest use needs no account or Supabase configuration.

## Local setup

1. Install Node.js 24, npm dependencies, and Supabase CLI 3.4.0. The standard local stack uses Docker or Podman. An isolated native stack is also available on supported hosts. [CLI installation](https://supabase.com/docs/guides/local-development/cli/getting-started) · [Native runtime](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes)
2. From the AirWise AI project directory, run `supabase start`. The project config enables email confirmation and supplies signup and recovery templates. The usual API and Mailpit origins are `http://127.0.0.1:54321` and `http://127.0.0.1:54324`.
3. Copy `.env.example` to `.env.local`. Fill the public URL and publishable key from the same local stack. To display only those public values, run `supabase status -o env | awk '/^(API_URL|PUBLISHABLE_KEY)=/'`. Start `npm run dev` and use the same hostname throughout the flow.
4. Open an email from local Mailpit. Confirm signup on the AirWise callback screen. For recovery, request a link from the sign-in page, confirm it and enter a new password.

For a disposable hosted test project, explicitly allow the exact application callback origin and install the repository email templates with the matching public callback. Use HTTPS outside loopback. Leave account variables unset to run guest-only mode. The application accepts `sb_publishable_…` keys, and rejects privileged or legacy JWT credentials as browser configuration.

## App Router boundary

All Auth SDK calls use a per-request `@supabase/ssr` server client in writable Route Handlers. The browser uses a same-origin fetch helper. There is no direct browser session client: HTTP-only cookies remain available to the server SDK, and session refresh writes new cookies on the same response. The nine existing App Router screens keep a static public shell and load account state after hydration. The app therefore has no Server Component session dependency requiring a separate Proxy refresh.

Protected profile operations call `getUser()` before invoking an RPC. Client-side account state controls presentation. Session changes clear the in-memory profile scope and trigger revalidation across tabs. Profile and auth API responses use `private, no-store`. Requests that mutate data require JSON and an exact origin match.

The email template places its one-time hash in a URL fragment. The callback removes the fragment from the address bar and sends the token only in a same-origin confirmation POST after the user chooses to continue. Success goes to a fixed app route. Password recovery binds a short-lived, HTTP-only marker to the verified provider session ID before accepting a password update. The app omits tokens and passwords from its logs.

The account remains available after cloud profile deletion. Complete identity deletion requires a separate recently verified, privileged server flow and is deferred. [Supabase server-side Auth](https://supabase.com/docs/guides/auth/server-side) · [Email password and recovery](https://supabase.com/docs/guides/auth/passwords)

### Native local runtime

For an isolated native instance on supported Apple silicon or Linux, the CLI also supports:

```sh
SUPABASE_EXPERIMENTAL_STACK=1 supabase stack start --runtime native
```

Keep this instance disposable. If needed, set `SUPABASE_HOME` to a separate temporary directory before starting it. To view just the public API values from the native stack’s JSON without echoing privileged credentials:

```sh
SUPABASE_EXPERIMENTAL_STACK=1 supabase stack status --env | node -e '
let body = "";
process.stdin.on("data", chunk => body += chunk);
process.stdin.on("end", () => {
  const { API_URL, PUBLISHABLE_KEY, MAILPIT_URL } = JSON.parse(body);
  console.log({ API_URL, PUBLISHABLE_KEY, MAILPIT_URL });
});'
```

If sign-up sends an email but confirmation fails, verify that Mailpit and the application use the same disposable stack, that the correct callback origin is allowlisted, and that the templates still include the token hash and action type in the URL fragment. If the application reports an invalid request origin, use exactly the hostname in the redirect allowlist and preserve the browser-facing host with your proxy.
