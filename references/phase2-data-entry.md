# Phase 2 data entry — the walk

## Who enters the tree (person rule, owner 2026-12-29)

**Every person who is not purely supernatural — God, angels — enters the tree at their
first appearance in the text, named or not.** "I don't care if a name is listed. Every
single time a person is listed that isn't supernatural like God or angels and stuff then
it should be listed despite possibly not having a name."

- A person the text has not named yet enters with an **empty name** (displayed as
  "Nameless") at the verse they first appear; `firstMention` = that first-appearance
  verse. (Notes carry necessary information only — the lack of information is not
  information, so no "the text never names them" notes; see README Note rules.)
- When a later chapter states their name, the **same record** takes the name and
  `firstMention` moves to the naming verse (e.g. the Genesis 2 woman is `eve`, nameless
  at Genesis 2:22; she becomes "Eve" at Genesis 3:20 when that chapter is walked).
- Purely supernatural beings (God, angels) never enter. **Jesus counts as a person** —
  100% human, not purely supernatural — so he is listed when the walk reaches him.

## Reference curation (per chapter)

When the walk enters a chapter, curate `data/references.json` spans for every
documented person's **non-name** references in that chapter. Names highlight
automatically; you add the pronouns, epithets and speech.

- Shape: `{ "<Book C:V>": [ { "text": "<exact span>", "nth": <1-based, optional>, "person": "<person id>" } ] }`.
- Spans match the tidied verse text (`Family.tidyVerse`), case-insensitive, whole-word;
  `nth` picks the occurrence of that exact text within the verse.
- Curate: pronouns (he, him, his, she, her), epithets ("the man", "his wife"),
  first-person speech (I, me, my) and second-person address (thou, thee, thy) when they
  refer to a documented person.
- Leave plain: God, undocumented people, and generic-mankind uses ("man" meaning humanity).
- Also plain: **joint references** spanning two documented people ("they were both",
  "the man and his wife" as a unit) — a span navigates to ONE person, so linking a
  two-person reference to one of them misleads; curate the individual halves instead
  ("the man" -> Adam, "wife" -> the woman). A **forward reference** to an entered
  person who is not yet on the scene IS curated (Genesis 2:18's "help meet" -> the
  woman: promised at 2:18, made at 2:22).
- Same strict no-guess discipline: if the referent is not certain, do not add the span.
  The runtime never resolves pronouns itself; wrong-person navigation is worse than none.
- `node tests/data.test.js` checks every span exists in the real verse text.
