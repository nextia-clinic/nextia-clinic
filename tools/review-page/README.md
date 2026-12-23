# Review page

Turns a Markdown document into a phone-friendly review page. Every list item and
every paragraph becomes one requirement card with an **Approve** button and a
comment box. Answers are kept in the published artifact's own database, so
everyone who opens the page sees the same answers, and Claude can read them back.

## Build

```sh
node tools/review-page/build.mjs docs/plan.md --title "Clinic Plan Review"
# -> tools/review-page/dist/plan.html
```

Requirement ids are `<section-slug>-<n>`, for example `the-business-rules-3`.
They depend on the order of items, so rebuilding after editing the document can
shift ids. Publish a new artifact for each new round of review.

## Publish (Claude's Artifact tool)

Publish `dist/<doc>.html` with these capabilities:

```json
{
  "db": { "rules": [
    { "path": "answers",         "read": "view", "write": "owner" },
    { "path": "answers/{self}",  "read": "view", "write": "interact" }
  ] },
  "user": { "scopes": ["profile"] }
}
```

Everyone who can open the page reads all answers. Each person writes only their
own document; the owner can tidy anyone's. To answer, a partner needs
**Contributor** access or higher in the share menu. Viewers and Commenters can
read but not answer.

## Stored data

One document per reviewer at `answers/<viewer id>`:

```json
{
  "name": "name the reviewer typed",
  "source": "docs/plan.md",
  "updatedAt": "ISO time",
  "items": {
    "the-business-rules-3": {
      "approved": true,
      "comment": "text",
      "text": "requirement text as reviewed",
      "section": "The business rules",
      "at": "ISO time"
    }
  }
}
```

The name is what the reviewer typed into "Your name" (prefilled from their
claude.ai profile, editable). Read everything back with `ArtifactData` `list`
on the `answers` collection.

The page source holds only the document's text, never reviewer data.
