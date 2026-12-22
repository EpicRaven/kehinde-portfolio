# Assets & content notes

`content.json` (same folder) is the single source of truth that the frontend renders from.
All paths below are resolved relative to the **site root** (where `index.html` lives), not relative to this file.

## Hero / avatar image
- Use the screenshot supplied by the user: `uploads/mxyjxasq-SmartSelect_20260820_074628_Gallery.jpg`
  (544×546 portrait-style photo from the Android gallery). The resume PDF has **no embedded profile photo**,
  so this screenshot is the profile image.
- Copied to `assets/avatar.jpg` and referenced as `hero.avatar = "assets/avatar.jpg"`.
- Suggested usage: circular avatar in the hero, plus favicon/small circular crop elsewhere.

## Social / brand icons
- Rendered by the frontend (e.g. Simple Icons / Font Awesome SVGs). No image files needed here.
- Link labels in `links[]` are the keys to match icons: GitHub, Kaggle, Dev.to, X (Twitter), Instagram, YouTube, Email, Phone.

## Project repo links (best-effort)
- `kenv` → `github.com/EpicRaven/kenv` (confirmed in README).
- `TunaFold Pro` → `github.com/EpicRaven/tunafold-pro` (confirmed in README).
- `dappy` → `github.com/EpicRaven/dappy` (inferred; verify).
- Other projects fall back to the GitHub profile `github.com/EpicRaven` until real repo URLs are known.

## Notes
- Resume source: `uploads/mxyjxapg-Kehinde_Ogunrotimi_Resume-1.pdf` (single page, extracted via pypdf).
- README source: `uploads/mxyjxatr-README.md`.
- Phone `+234 806 889 3162` and location are from the resume; social handles are from the README.
