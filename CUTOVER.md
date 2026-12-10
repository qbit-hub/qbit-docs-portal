# Pages cutover

The first portal deployment uses the default GitHub project URL. The workflow derives its site origin and base path from **Settings → Pages**, with **GitHub Actions** as the publishing source. The build verifies the appropriate asset, link, and canonical URLs. The workflow uses one Pages artifact for each publication.

| Existing site | Last successful standalone source commit before handoff | Workflow run |
|---|---|---|
| Console | `37beb22bcbb1233193a35359758f6caecb33ca05` | [36771850684](https://github.com/qbit-hub/qbit-console-user-docs/actions/runs/36771850684) |
| CLI | `27db5d37ce4d472920b9d83c90fe3e523dea5692` | [33528238667](https://github.com/qbit-hub/qbit-cli/actions/runs/33528238667) |
| AI Toolkit | `8a3dbdfa83ad3a3f52e492cb251c1d503fd7bf73` | [40526568394](https://github.com/qbit-hub/qbit-ai-toolkit/actions/runs/40526568394) |

## Domain owner handoff

1. Record the successful portal workflow run and commit and export the existing domain, DNS, and redirect settings. Keep the three current deployments available through the handoff.
2. Move the `docs.qbit.click` custom domain from Console's Pages settings to the portal's Pages settings. Verify the DNS target with your provider, wait for the Pages domain and HTTPS checks, and enable HTTPS. The portal root is `/` when Pages reports the custom domain. Dispatch **Publish developer docs** on `main` to create the root build after Pages reports the domain.
3. Configure the CLI and Toolkit domain redirects using [redirect-map.csv](redirect-map.csv). Match the original host and individual path, accept both slash forms where applicable, preserve the query string, and leave the destination fragment unset so the browser carries the original fragment. Console's existing page paths and anchors stay on `docs.qbit.click`. Toolkit's old English root moves under `/en/ai-toolkit/` and old Persian `/fa/` moves under `/ai-toolkit/`.
4. Confirm the domain and redirects are ready for verification. Check the portal browser suite against the custom-domain root and verify representative old URLs including [English CLI configuration](https://cli.qbit.click/en/guide/configuration), [Persian CLI](https://cli.qbit.click/guide/download-install), [English Toolkit MCP](https://ai-toolkit.qbit.click/mcp/security), and [Persian Toolkit](https://ai-toolkit.qbit.click/fa/ai-tools/codex-chatgpt-web). Check Console deep links in both languages and legacy asset URLs from the map.
5. After live verification, review and publish the three source cleanup branches on the approved branches. Keep any hosting configuration or workflow serving redirects. Update the portal manifest to the resulting reachable full SHAs and select the cleaned Console and CLI `landing.json` paths. Run all checks against the exact pins and verify the resulting Pages deployment at the custom domain.

The old GitHub project URLs under `qbit-hub.github.io/qbit-console-user-docs/`, `qbit-hub.github.io/qbit-cli/`, and `qbit-hub.github.io/qbit-ai-toolkit/` currently forward to their corresponding custom domains. For those aliases, use the same path entries in the CSV after removing the repository-name prefix. Verify where the aliases resolve after the domain move before changing their Pages settings or retiring hosting.

## Rollback

1. Record the last successful portal workflow URL and its exact `headSha` before assigning the custom domain. That portal commit and its [sources.json](sources.json) form the rollback pair. The initial pins are also recorded in the table above.
2. For a portal or source regression after handoff, revert the affected changes on portal `main` so it uses the last known-good source pins and compatible path entries. Run the same Pages workflow and browser verification. Use ordinary revert commits.
3. For a domain or redirect regression, the domain owner restores the recorded redirect, DNS, and Pages custom-domain settings. Re-enable the documented standalone workflows through reviewed commits if those publishers have already been retired. Restore or rebuild the last successful standalone revisions above, and verify the original deep links before announcing recovery.
