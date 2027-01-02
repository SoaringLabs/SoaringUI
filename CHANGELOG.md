# SoaringUI changes

## 1.2.0

- **Smoother feedback.** Buttons, navigation, fields, menus, lists and tables share 160 ms color transitions. Reversing a hover starts at the current color. Premultiplied alpha blending fixes the flash on the primary button.
- **Predictable input.** Pressable faces move down in 80 ms and return in 140 ms without moving the hit area. Selection indicators move independently of hover. Checked controls and selected rows still respond to the pointer. Native dragging stays immediate.
- **Lower interaction overhead.** Concurrent transitions share reusable buffers. Unchanged color channels skip drawing calls, and recycled rows clear stale highlights without repainting every idle row. The new Lua benchmark measures CPU time, temporary allocations and drawing calls in a simulated UI.
- **Upgrade from 1.1.** Keep the current component selection and rebuild the pinned runtime. Standalone scrollbars retain instant feedback unless you pass `animate=true`. Pass `colorMotion=false` to keep host-painted menu colors immediate. See the [motion reference](README.md#shared-interaction-motion) and [中文动效规范](README.zh-CN.md#统一交互动效).

## 1.1.0

- Read the private runtime's motion preference with `UI.isReducedMotion()`. Use `UI.transition` on a dedicated frame to coordinate custom geometry and opacity, reverse in flight and skip motion consistently.
- Set Drawer `distance` for a shorter slide with a fade, or zero for a fade alone. Existing drawers keep their full-width slide.
- The LootBook selection now includes OverlayStack for its slot and tier menus. RallyCall settings and LootBook rewards retain their own layouts. Rebuild and pin a 1.1 runtime before calling the new helpers.

## 1.0.0

This is the first stable Lua API for Forever 16001. Each addon still ships a private runtime. Existing 0.2 manifests can upgrade without changing their component lists.

- **Direct embedding.** `scripts/soaringui.py` creates a starter, adds controls and textures, verifies installed files and previews upgrades. It reads the existing RallyCall and LootBook lock format. The separate ZIP-only workflow in `embed.py` remains supported.
- **Layered dismissal.** Opt a window into `OverlayStack` to route Escape and outside clicks through the top layer. `Drawer` provides a reversible, clipped left or right panel. Existing menus and dialogs keep their standalone behavior unless given a stack.
- **Scrolling and reuse.** `Scrollbar` supports integer row offsets and pixel offsets. `ScrollArea` shares its draggable thumb. `RowPool` binds custom rows and invalidates outstanding presses when their record changes. ListView and Table use it internally.
- **Working examples.** `/patterns`, `/sui Layers` and `/sui Rows` share the same Lua sources. The examples use synthetic recruitment settings and loot data.
- **Verification.** The build emits a checksum file. Tests rebuild all three archives from the source ZIP and exercise isolated component selections. Optional host tests verify the exact Lua bytes packaged by both consumers.

### Upgrading from 0.2

Keep the previous host manifest and lock available for rollback. From the SoaringUI checkout run `python3 scripts/soaringui.py upgrade ../MyAddon --dry-run`. Review, apply with `--pin`, run the host suite and verify in game. Restore the previous manifest, lock, runtime and assets together to roll back. An ignored runtime can be reconstructed by running the old builder at the original revision.

The old `vendor.py` command is a read-only check for the two direct hosts. It no longer replaces legacy files. ZIP-only hosts should continue using `embed.py` and their matching library archive. Neither workflow downloads dependencies or edits another addon automatically.

The [English guide](README.md) and [中文指南](README.zh-CN.md) describe compatibility, integration paths and the client checklist.
