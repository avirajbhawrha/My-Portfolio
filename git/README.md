# Git files

Git stores the local history in `.git/` at the portfolio root. The root `.gitignore` excludes build output, temporary databases, environment files and exported ZIPs. The root `.gitattributes` marks PDFs as binary. Leave those three entries in place.

## Review changes

Run these commands inside `aviraj-portfolio` to check the repository and review your edits.

```sh
git status --short
git diff
npm test
```

## Commit selected files

For example, after editing the homepage and its styles, stage just those files and check the staged changes.

```sh
git add -- frontend/index.html frontend/styles.css
git diff --cached --check
git diff --cached
git commit --template git/commit-template.txt
```

The optional template opens in your Git editor. Write a summary on the first line and save. A local commit does not deploy the website.
