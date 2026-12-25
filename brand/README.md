# Orjuwan Almotarafi · Brand library

![Profile](headers/profile.svg)

[Design guidelines](brand-guidelines.md) · [Tokens](design-tokens.json) · [Avatar](logos/oa.jpg) · [README starter](templates/project.md)

## Generate a project

From this directory with Node.js 22, npm and Chrome installed, run the following commands. The first command installs the tooling locally. Use an unused number to avoid replacing an existing export.

~~~sh
npm install --ignore-scripts
node generate.mjs 07 "Project title" "Short description"
~~~

The script uses bundled Latin fonts and the original circular mark. It exports a 1500 × 500 SVG and PNG in `headers/`, a 1280 × 640 PNG in `social-previews/` and a 1600 × 900 SVG in `demo/`. The demo SVG also serves as a wide thumbnail. The two SVG templates contain generator placeholders. View the finished exports in the output folders.

Copy the numbered SVG to the project's `docs/oa-cover.svg` and edit the starter Markdown. Social previews and the account avatar require separate GitHub settings. Committing a PNG does not activate either.

## Maintain the collection

Add the number, title and subtitle to [projects.json](projects.json) before using `node generate.mjs --all`. This rebuilds all listed headers, social cards and slides, including the profile. Copy the profile PNG to `../assets/header.png` and refresh each repository copy after changes. Workflow diagrams and technical badges are curated separately from the cover generator.

The current order is Hangman, Horse Race Simulator, Personal Portfolio, London Air Monitor, MindSync and Smart Identity. Paths in `diagrams/` follow the same numbering. Font licences are included alongside the WOFF files.

## Contribution Activity

[Refresh profile activity](https://github.com/orjwn/orjwn/actions/workflows/activity.yml) runs daily at 03:23 UTC and supports manual runs. GitHub supplies the calendar window, daily counts and intensity quartiles. The workflow uses the repository token and includes only activity GitHub makes visible to that token. No personal access token is needed.

The second card counts owned public non-fork repositories other than the profile, sums their stars and ranks languages by their share of all code bytes. The four largest shares may sum to less than 100%.

Edit the named colours or the ordered `activity.levels` references in [design-tokens.json](design-tokens.json). The [generator](activity.mjs) renders desktop and mobile SVGs with the bundled fonts. To refresh locally, run `npm ci --ignore-scripts` and `node activity.mjs` in this directory with GitHub CLI authenticated. An account token may see additional private activity. Use the workflow for the public version.
