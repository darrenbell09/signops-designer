# Reference UI inventory

This note records a public-source study of the current hosted email-signature admin console that SignOps is matching at the information-architecture and flow level. Sources are official product pages, help-center articles, and public release notes dated through December 2026. No screenshots from that product are stored in this repository. The inventory uses generic names only.

The goal is a legal match of structure, flows, feature set, interaction quality, and polish. Visual design, copy, icons, illustrations, templates, and code in this repository are original.

## Sources used

- Help center: signatures list, designer, elements, create/import/export, folders, rules tabs, tester, disclaimers, campaigns, meeting branding, brand kits, home, navigation.
- Public product release notes for 2026, including the redesigned template selector and designer save/close behavior.
- One owner-supplied screenshot of the current signatures list, used only as a layout check. It is not committed.

## Console information architecture

Left navigation on the current console:

| Destination | Role |
|---|---|
| Home | Dashboard with setup shortcuts, what's new, roles, signatures, help |
| Signatures | Primary list of signature cards, folders, search, security, reorder |
| Campaigns | Time-boxed banner appended after a signature |
| Disclaimers | Plain-text notice appended after signature and campaigns |
| Signatures Tester | Simulation of which signatures apply for a sender and recipient |
| Analytics | Usage reporting (marked as a paid add-on in the current UI) |
| Meeting Branding | Video-call nametags and backgrounds from brand kit assets |

Header tools include help, settings (brand kits, integrations, mail flow, diagnostics), and the signed-in account.

## Home

The home dashboard is a shortcut board, not an operations health view. Cards cover directory/HR connect, an introduction, release notes, user roles, subscriptions, signatures, a features overview, and help.

## Signatures list

The list is the daily working surface.

- Tabs: **All Signatures**, **Security**, **Re-order**.
- Helper text states that signatures are evaluated in list order.
- Header actions: **Create Signature**, **Import Signature**, **Create Folder**.
- Search finds signatures and folders.
- Each signature is a card with:
  - Thumbnail. Selecting it opens a larger preview with actions.
  - **Senders**: everyone, named people, groups, or exclusions.
  - **Configuration**: server-side and/or client-side, platform (Microsoft 365 or Google), always-active or a date range, recipient scope (any, internal, external), advanced rules when present.
  - Overflow menu: move, export, duplicate, delete.
  - **Edit Design** and **Manage Rules**.
- Folders appear in the same list. Open a folder to work inside it. Folder rules run before signature rules.
- Unsaved list changes show a save/cancel banner.
- Caps documented publicly: 100 objects on the root list, 100 signatures per folder.

### Create flow

1. Create Signature opens a chooser.
2. Options: start from a template, start blank, or convert an uploaded image (AI feature, off until an admin enables it).
3. Template selector shows branded previews using the active brand kit.
4. Hover actions: **Edit** opens the designer; **Select** saves the template and jumps to rules.
5. The signature name is editable in the designer header.

### Import / export

Import accepts the product's own signature package format only. HTML import is not supported. Export downloads one package per signature.

## Designer

The designer is a four-region editor. Public docs dated May 2026 still describe this layout. August 2026 notes add unsaved-change warnings, reordered tools, and a one-click brand kit switcher.

| Region | Behavior |
|---|---|
| Header | Editable name, brand kit dropdown, undo, redo, save, close |
| Toolbox | Grouped elements. Drag onto the canvas. Common tools listed first after the 2026 reorder |
| Canvas | Table/section layout. Colored borders mark element, group, and table. Drop targeting opens space. Drag to the grey area outside the grid to remove |
| Preview | Live render. Search a directory user to fill fields. Pane can collapse and resize |
| Properties | Font, links, spacing, borders, backgrounds, delete. Varies by element |

Public toolbox groups and elements:

- Text and fields: text, address fields, personal fields, contact fields, all fields
- Images and icons: image/logo, banner, user photo, rotating banner, icons
- Social: social strip, social icon
- Social feeds: network feeds
- Legal: disclaimer, registered office
- Tables
- Calendars / booking buttons
- QR codes (higher plan)
- Feedback (legacy subscriptions)

Field groups support up to 10 fields, optional labels, separators, and table / multi-line / single-line layout. Empty user photos collapse.

The designer does not expose HTML. Headline content above the message body is a higher-plan feature.

Brand kit assets used in the designer: two fonts with fallbacks, two colors, logo, icon, banner, meeting background, disclaimer text. Changing a kit updates signatures that reference it.

## Rules (Manage)

Manage Rules opens a tabbed screen. Changes across tabs save together.

| Tab | Purpose |
|---|---|
| Overview | Preview, configuration summary, edit design, extra actions |
| Senders | All senders, or users, domains, groups, attributes (logical OR) |
| Exceptions | Exclude senders from an otherwise matching signature |
| Recipients | All, internal only, or external only, plus include/exclude lists |
| Date/Time | Always active, or a start/end window. Recurring schedules on the highest plan |
| Advanced Rules | Server-side subject/body triggers, plus stacking |
| Enable | Master toggle plus separate client-side and server-side switches |

Card configuration mirrors these rules: enabled vs not applied, deployment channel, always active vs date range, recipient scope.

## Disclaimers

Separate from the in-signature legal block. A disclaimer is plain text (up to 5000 characters), applied after the signature and any campaign, with its own enable flag, senders, recipients, and schedule. Status values: live, disabled, scheduled, completed.

## Campaigns

A linked banner image appended after the signature for a date range. Not tied to one signature template. Public notes say client-side Gmail cannot carry campaigns.

## Signatures Tester

A simulation. It does not send mail and does not preview dark mode.

- Server-side tester: one sender, one recipient, optional subject and body.
- Client-side tester: Microsoft 365 only; up to 10 recipients; shows available signatures including defaults.
- Results list each signature, campaign, and disclaimer with pass/fail per rule and a details breakdown.
- Evaluation order: deployment type, recipient type, senders, recipient include/exclude, date/time, then server-side body rules.

## Meeting branding, analytics, brand kits

Meeting branding builds video themes from brand kit icon and background assets. Analytics is a separate reporting destination. Brand kits live under settings and feed both signatures and meeting themes.

## Interaction quality to match

- Card list with thumbnail, targeting, and configuration visible without opening the signature.
- Two primary card actions: edit the design, manage the rules.
- Designer: drag from a toolbox, live preview as a real user, properties for the selection, undo/redo, explicit save.
- Tester that explains why a signature did or did not apply.
- Unsaved-change banners on list and designer.

## Gap list versus SignOps today

SignOps at `6984580` is a working IT console. It does not yet follow this information architecture.

| Area | Reference console | SignOps today | Prototype in this repo |
|---|---|---|---|
| Navigation | Left rail: Home, Signatures, Campaigns, Disclaimers, Tester, Analytics, Meeting Branding | Nine wrapping top tabs plus a separate directory page | Left rail with the reference destinations, SignOps labels and branding |
| Home | Shortcut dashboard | Lands on Organization brand kit | Home with coverage, channel status, and shortcuts |
| Signatures list | Cards with thumbnail, senders, configuration, Edit Design, Manage Rules | Template form plus assignment rules on another tab | Card list, search, tabs, folders, create/import/folder actions |
| Designer | Drag-and-drop toolbox, live user preview, properties, undo/redo | Visual designer exists, click-to-add, no undo, limited preview modes | Own editor: drag-and-drop, tokens, brand kit, undo/redo, history, client simulations |
| Templates | Branded template selector, blank start, image convert | Seven starters inside the current builder | Original starter gallery. Image-to-template convert is out of scope |
| Rules | Per-signature senders, exceptions, recipients, schedule, advanced, enable | Group/OU assignment rules and internal/external add-in rules | Manage Rules screen with the same tab jobs, demo data only |
| Disclaimers | Standalone plain-text notices | Versioned legal notice on its own tab | Disclaimers list and editor |
| Campaigns | Scheduled banners | Not present | List and create flow with demo banners |
| Tester | Server-side and client-side simulation with rule details | Preview and export for one user | Tester that evaluates demo rules and shows the breakdown |
| Analytics | Reporting destination | Audit log only | Placeholder reporting screen |
| Meeting branding | Video themes | Not present | Placeholder themes screen |
| Brand kits | Settings destination, two fonts/colors, logo/banner/disclaimer | Org brand kit plus multi-brand kits | Brand kit switcher in the designer; settings stub |
| Delivery | Client-side and server-side for Microsoft 365 and Google | Outlook add-in, Gmail push, server-side legal notice | Shown on cards as configuration, not wired to a tenant |
| HTML | Designer hides HTML | Classic, visual, and raw HTML modes | Designer stays visual. Rendered HTML is available from the library API |

### What the prototype matches now

- Left-rail destinations and signatures-list card anatomy.
- Create from an original template gallery, edit design, manage rules.
- Designer regions: toolbox, canvas, properties, live preview, undo/redo, save.
- Directory field tokens, brand kit colors and fonts, reply versus new-message layouts.
- Client preview switcher labelled as simulation, including dark mode.
- Deliverability warnings, including dark logo on a transparent background.
- Disclaimers, tester, and rules flows with fake data.

### What still does not match

- Live tenant data, real send, and real client-side or server-side deployment.
- Import/export of a binary signature package.
- AI image-to-template conversion.
- Social feeds, QR codes, booking buttons, rotating banners, headline content.
- Recurring advanced date rules and full advanced content triggers.
- Folder-level security ACLs and editor-role scoping.
- Analytics charts and meeting-branding apply/install flows.
- Pixel-level parity with the reference chrome. The prototype uses SignOps Graphite and Deep Teal, IBM Plex, and squared controls on purpose.
