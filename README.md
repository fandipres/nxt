# Nxt.

This repo contains the source code for the web pages of Nxt., a classroom gamification app for university students: fair random name picking, team battles, quizzes, participation points, and leaderboards. The interface is in Indonesian.

## Contents

| Part | Contents |
|---|---|
| `index.html`, `nxt.js`, `nxt.css` | Student page, plus the script and styles shared with the lecturer pages |
| `prediksi.js`, `bagikan.js` | Grade calculator and shareable achievement card |
| `dosen/` | Lecturer pages: the classroom view for the projector, and class management |
| `font/` | Barlow and Barlow Condensed, under the SIL Open Font License |
| `sitemap.xml`, `robots.txt`, `CNAME` | SEO and custom domain |

## Tech Stack

This is a plain static site (HTML, CSS, and JavaScript with no build step). It talks to a Google Apps Script backend with Google Sheets as the database. The backend is kept in a private repository, and no student data is stored here.

## Links

* **Website:** [nxt.fandipres.my.id](https://nxt.fandipres.my.id)
* **Repository:** [github.com/fandipres/nxt](https://github.com/fandipres/nxt)

Part of [Presly Studio](https://www.fandipres.my.id).
