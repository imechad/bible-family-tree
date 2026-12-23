# Phase 2 data entry — the walk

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
- Same strict no-guess discipline: if the referent is not certain, do not add the span.
  The runtime never resolves pronouns itself; wrong-person navigation is worse than none.
- `node tests/data.test.js` checks every span exists in the real verse text.
