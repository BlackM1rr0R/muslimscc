# TikTok app review (audit) — muslims.cc

> **STATUS 2026-12-21: REJECTED. Do not resubmit.** TikTok rejected the production app because it is only for the owner's own account.
> The rules say so: "Apps must not be for private or personal use."
> (https://developers.tiktok.com/doc/app-review-guidelines) and "API Clients must not be limited to test applications and should be
> intended for a wide audience, not limited to internal groups/private use."
> (https://developers.tiktok.com/doc/content-sharing-guidelines).
> The text below described the use truthfully and stays as a record of what was submitted. It must not be reworded to hide that the
> tool is owner-only. Videos are now posted by hand: docs/TIKTOK.md, first section.

Material for the TikTok developer portal (*Manage apps → muslims.cc → Submit for review*). Technical details: docs/TIKTOK.md.
Code: `server/tiktok.js`, `src/components/admin/TikTokManager.jsx`.

## 1. App review description (paste into the portal)

> **muslims.cc** is a free, non-commercial Islamic education website (Quran with recitation, hadith, duas, the Names of
> Allah, prayer times). Every day the site produces three short vertical videos from its own public content: a hadith,
> a dua or one of the Names of Allah, and a passage of the Quran with recitation. Each video carries its source reference.
>
> The app is used **only by the site owner**, inside the site's password-protected admin panel, to share these videos to
> **the site's own TikTok account (@muslimscc)**. It is not offered to other TikTok users and no TikTok data of other people
> is collected.
>
> Nothing is posted automatically. Each day the videos appear on an admin screen ("Today's TikTok videos"). Before
> anything is sent to TikTok the owner: sees the TikTok account (avatar and nickname from creator_info) the video will be
> posted to; watches a preview of the video; edits the title/caption (pre-filled, max 2,200 characters); chooses who can
> view the video from the privacy options returned by creator_info (no default is selected); chooses whether to allow
> Comment, Duet and Stitch (all unchecked by default, greyed out when disabled in the TikTok account settings); sets the
> commercial content disclosure (off by default, with "Your brand" / "Branded content", the TikTok labels, and the rule
> that branded content cannot be private); reads the declaration "By posting, you agree to TikTok's Music Usage
> Confirmation" (plus the Branded Content Policy when applicable) and then presses **Post**. The server re-checks the
> choices against a fresh creator_info call, posts with exactly those values, polls the publish status and shows it to
> the owner, explaining that processing can take a few minutes.
>
> Before the audit we also use the Upload (inbox/draft) flow, where the owner finishes the post inside the TikTok app.

## 2. Scopes and why we need them

| Scope | Why |
|---|---|
| `user.info.basic` | Show which TikTok account is connected (display name) in the admin panel so the owner can confirm the right account (@muslimscc) is linked. Granted with Login Kit. |
| `video.upload` | Upload (draft) mode: send the day's video to the owner's TikTok inbox so the owner edits and posts it in the TikTok app. Used before the Direct Post audit and as a fallback. |
| `video.publish` | Direct Post: `creator_info/query` to show the account nickname/avatar, the available privacy levels, interaction settings and maximum video length on the approval screen, and `video/init` + `status/fetch` to publish the video the owner approved, with the settings the owner chose, and to show the result. |

Data handling: access/refresh tokens are stored encrypted (AES-256-GCM) on our server, never logged and never sent to the
browser. No TikTok user data other than the connected account's display name is stored. The owner can disconnect at any
time (token revoked via `/v2/oauth/revoke/`).

## 3. Demo video script (screen recording, ~3–4 minutes)

Record in a desktop browser at normal speed, English UI if possible (site language switch → English; the admin panel
follows it). Do not show passwords, the client secret or api.env. Before recording: api.env has `TIKTOK_MODE=direct`
(approval is on by default) and today's videos have been generated.

1. **Website.** Open `https://muslims.cc/en` — show briefly what the site is (Quran, hadith pages).
2. **Admin login.** Sign in with the site owner account → open the admin panel → section **TikTok**. Show the status:
   mode "Direct post", account not connected (or connected).
3. **Connect.** Press **Connect TikTok** (or **Reconnect**) → the TikTok authorization page opens → sign in as @muslimscc →
   show the requested permissions (user.info.basic, video.publish / video.upload) → **Authorize** → back in the panel:
   "The TikTok account is connected".
4. **Approval screen.** Scroll to **Today's TikTok videos**. Point out: "Nothing is posted automatically".
5. **Creator info.** Show the avatar and nickname ("The video will be posted to this TikTok account"). Press **Refresh**
   to show it is fetched fresh.
6. **Preview.** Play a video in its card. Show the duration.
7. **Caption.** Edit the pre-filled caption (e.g. remove a hashtag) — show the character counter (max 2200).
8. **Privacy.** Show that "Who can view this video" is empty ("Select…") and the **Post** button is disabled. Open the
   dropdown — options come from creator_info. Choose one (before the audit: *Only me*).
9. **Interactions.** Show Comment / Duet / Stitch are unchecked by default; tick Comment. If one is disabled in the TikTok
   app settings, show that it is greyed out with "turned off in your TikTok settings".
10. **Commercial content disclosure.** Turn the switch on → Post becomes disabled and the hint "You need to indicate if your
    content promotes yourself, a third party, or both" appears. Tick **Your brand** → label "Your photo/video will be
    labeled as 'Promotional content'". With *Only me* selected show that **Branded content** is disabled ("Branded content
    visibility cannot be set to private."). Switch privacy to a public option, tick **Branded content** → label "… 'Paid
    partnership'", the "Only me" option becomes disabled, and the declaration changes to "By posting, you agree to TikTok's
    Branded Content Policy and Music Usage Confirmation". Turn the disclosure switch **off** again (our content is not
    commercial).
11. **Declaration.** Point at "By posting, you agree to TikTok's Music Usage Confirmation" above the Post button; click the
    link to show it opens TikTok's page.
12. **Post.** Press **Post** for one video. Show the message "Sent to TikTok. Processing can take a few minutes…" and the
    status changing (In progress → TikTok is processing → Published).
13. **On TikTok.** Open the TikTok app / tiktok.com profile of @muslimscc and show the new video with the chosen caption and
    privacy (before the audit it is visible as private / *Only me*).
14. (Optional) Show **Post all** — the same chosen settings applied to the remaining videos, again only after the click.

## 4. After the audit is approved — what to set

`/opt/muslimscc/api.env` (the lead writes it on the server; never in the repo or chat):

```
TIKTOK_ENABLED=1
TIKTOK_CLIENT_KEY=…
TIKTOK_CLIENT_SECRET=…
TIKTOK_MODE=direct
TIKTOK_APPROVAL=1          # default in direct mode; keep it — 0 means automatic posting, not compliant
# TIKTOK_PRIVACY / TIKTOK_ALLOW are no longer used: the owner chooses privacy and interactions on the approval screen
# optional: TIKTOK_TIMES=09:00,14:00,18:30  TIKTOK_SOURCE=url (needs the verified URL prefix https://muslims.cc/api/tiktok/media/)
```

Then recreate the api container without downtime (docs/TEAM.md: `docker compose up -d --no-deps --no-recreate --scale api=2 api`,
wait for healthy, stop + rm the old one — never a plain `docker compose up -d`).

**Reconnect for new scopes:** the stored token only has the scopes granted at connection time. After switching to
`direct` (scope `video.publish`) open admin → TikTok → **Reconnect** and approve all permissions on TikTok. If the panel
shows "A required permission was not granted", reconnect again and make sure `video.publish` is ticked.

Before the audit is approved TikTok accepts Direct Post only with *Only me* and only when the account is private
(`unaudited_client_can_only_post_to_private_accounts`); keep inbox mode for public posting until then.
