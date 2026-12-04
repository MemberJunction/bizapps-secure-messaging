---
"@mj-biz-apps/secure-messaging-entities": minor
---

Ship the DefaultInView overlays (metadata/entity-fields/.default-in-view.json) in a Metadata_Sync migration, so hosts that install or upgrade with `mj app install` / `mj app upgrade` get the grid default columns without a manual `mj sync push`.
