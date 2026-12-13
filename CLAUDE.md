# Gift & Glam Virtual Angel Tree

Read `docs/FEATURES.md` first. It is the living feature list: what is built, decided, mocked and planned,
plus working conventions. Update it in the same pull request as any feature, decision or naming change.

Key rules: never merge a PR unless the owner says "merge it"; children's data stays private (`toPublic`);
each white-label customer gets its own deployment and database; public pages read live config only (drafts are previewed, never served).

## Design lock (OptiMaxProAI rule for every app)

Approved designs are not mine to reinterpret. Whenever a screen that already exists is mocked up, changed or demoed:

1. **Mock up from the real thing.** Start from a real screenshot or the real components, images and CSS of that screen. Never redraw, approximate or substitute any part of it (trees, ornaments, logos, photos, icons, fonts, colors, layout). Only the NEW parts are drawn, and they are highlighted as new.
2. **Show proof.** Put the real page and the mockup side by side and state "unchanged except the highlighted parts" before presenting it. If any approved element cannot be reproduced exactly, say so up front instead of substituting.
3. **No visual change without approval.** Do not alter an approved look (palette, type, imagery, layout, spacing) as a side effect of a feature, a refactor or white-labeling. A design change is its own request, shown first in a mockup.
4. **Baselines.** Keep approved screenshots (desktop and phone) of the key screens in the repo and an automated screenshot test where practical. A PR that touches a page carries before and after screenshots.
5. **No stock art.** Never use clipart, emoji-as-illustration or generated stand-ins. Use the app's real photography and illustration, or ask.
6. **When unsure, ask** rather than choose a look.
