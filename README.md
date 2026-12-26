# Jordan Sadie Harrell: a living wiki

A public, personal Wikipedia of the books, films, music, images, and ideas that formed me, and of my own work. Every page links to other pages, so a visitor can wander by meaning instead of by date.

- **Live site:** https://jordansadieharrell.vercel.app (later: jordansadieharrell.com)
- **This repository:** where every note, picture, and PDF on the site lives

## Where everything is

| What | Where |
| --- | --- |
| The live website | Vercel. It rebuilds by itself whenever this repository changes. |
| The source of truth | This GitHub repository, branch `v4`. |
| All notes, pictures, PDFs | The `content` folder in this repository. |
| The look and behaviour of the site | The `quartz` folder plus `quartz.config.ts` and `quartz.layout.ts`. Notes never need to touch these. |
| A working copy on the Mac | `~/Projects/jordansadieharrell`. Open its `content` folder in Obsidian to write. |

Private notes stay in the private Obsidian vault, which is not connected to this repository. This repository is public, so only put here what the world may read.

## What goes in which folder

Everything below is inside `content`.

| Folder | What belongs there | Where it shows on the site |
| --- | --- | --- |
| `Library (Research Inspiration)/Literature` | One note per book | Library, Books |
| `Library (Research Inspiration)/Articles & Studies` | One note per essay, article, or study by someone else | Library, Essays |
| `Library (Research Inspiration)/Film` | One note per film | Library, Film |
| `Library (Research Inspiration)/Music` | One note per album, song, or score | Library, Music |
| `Library (Research Inspiration)/People` | One note per person | Linked from everywhere |
| `Dictionary` | One note per term or concept | Dictionary |
| `Writing` | My own finished essays (add `protected: true`) | Writing, and Library, Essays |
| `Frameworks` | My own frameworks and diagrams | Theories |
| `98_Public_Assets` | Pictures, covers, posters, scans, PDFs | Used by the notes; loose pictures show in Art |
| `templates` | Blank starting notes for each kind of page | Never published |

## How to add something

1. Copy the matching note from `content/templates` (Book, Essay, Film, Music, Term, Person, Art).
2. Name the file what the page should be called, for example `Blue Velvet.md`, and save it in the folder from the table above.
3. Fill in the lines at the top. They become the box on the right of the page (director, author, year, and so on).
4. Write. Put double square brackets around anything that deserves its own page: `[[Panopticon]]`, `[[David Lynch]]`.
5. Put the cover, poster, or PDF in `98_Public_Assets` and name it on the `cover:` or `pdf:` line.

That is all. The site does the rest on its own:

- A link to a page that does not exist yet turns **red** and gets a placeholder page, so no link is ever a dead end. Write the note later and the link turns blue.
- Every page lists **what links here** at the bottom.
- Every new page appears as a dot on the **mind map** home page, joined to everything it links to.
- Tags become **Categories** at the foot of the page.
- Headings become the numbered **Contents** box.

## Adding from any device

**From any browser, phone included (no software):**

1. Open this repository on github.com and sign in.
2. Go into `content`, then the folder you want.
3. Choose **Add file**, then **Upload files**, and drag the files in (or **Create new file** to type a note).
4. Choose **Commit changes**. The live site updates about a minute later.

**From a computer with Obsidian:** clone this repository once with GitHub Desktop, open its `content` folder as a vault in Obsidian, write, then in GitHub Desktop choose Commit and Push.

**From Perplexity on the Mac:** drag notes, pictures, or PDFs into the conversation and say where they belong. They are filed into `content`, linked, and published.

## Rules of the house

- No em dashes or en dashes in site copy. The build rewrites any that slip through.
- PDFs of other people's work: only open access or public domain files, or link to a legal copy instead. Files over 100 MB cannot be stored here.
- My own essays carry `protected: true`, which shows the reading notice and turns off downloading and copying.

## For the builder

Built with [Quartz 4](https://quartz.jzhao.xyz/). To preview on a computer:

```
npm ci
node scripts/seed-stubs.mjs && npx quartz build --serve
```

Vercel runs the same build on every push. Pushes to `v4` publish to the live site; pull requests get their own preview link.
