# Bingo card maker

A small, dependency-free bingo card builder. Choose any positive square grid size and add exactly one prompt per square. The card updates as you type; drag squares to rearrange them.

## Run locally

Open `index.html` in a browser, or serve this folder with any static file server.

## Deploy to GitHub Pages

1. Create a GitHub repository for this project.
2. In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**.
3. Add the repository as a remote, commit the project, and push it. The included workflow deploys on pushes to `main` or `master`:

   ```powershell
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git add index.html app.js styles.css README.md bingo.svg .github/workflows/pages.yml
   git commit -m "Add bingo card app"
   git push -u origin master
   ```

   If your branch is named `main`, use `main` instead of `master`.
4. Check the **Actions** tab for the deployment. The published address appears in the workflow run and in **Settings → Pages**.

## Save and share a card

The dimensions, prompts, and marked squares are encoded in the page URL. The prompt count turns red until every square has exactly one prompt. Use **Shuffle** to mix the prompts, **Clear empty lines** to compact the prompt list, **Copy link** to share the card, and the theme toggle to switch between grayscale light and dark modes. Bookmark the address to return to the same card later. No account or backend is needed.

## Favicon

The simple bingo-card favicon is from [Icon Pantry](https://iconpantry.com/icons/bingo-card), which lists it as free for personal and commercial use with no attribution required.
