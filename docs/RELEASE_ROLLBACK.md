# Release and rollback

For each authorized Vercel release, record the project and scope, deployment URL and identifier, Git SHA, UTC release timestamp, environment scope and immediately prior verified production deployment. Keep guest-only configuration aligned across preview and production.

## Restore a prior verified deployment

1. Verify the intended Vercel scope and project, the affected domain, and the previous verified deployment. Record the incident and current target.
2. Obtain approval for the rollback. Use the Vercel dashboard's rollback action for that deployment, or `vercel rollback <verified-deployment-url> --scope <approved-scope>` from the linked project directory. Verify the current CLI help and plan restrictions before applying the change. [Vercel rollback](https://vercel.com/docs/cli/rollback)
3. From a signed-out browser, confirm that the public domain points to the restored release. Repeat a basic environmental smoke, the sample demo and the local Assistant. Check headers and logs without collecting personal request data.
4. Record the restored deployment, UTC time and verification. Prepare a fix on a new revision and repeat preview validation before promotion.

A first release has no prior Vercel deployment. If that release fails, keep it out of the submission, identify where it is exposed, and obtain approval for any change to the production target or protection. Guest browser data is independent of the hosting alias and can remain on the same origin across releases.
