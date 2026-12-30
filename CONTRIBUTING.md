# Contributing

Thank you for looking at Kadu Forms. An issue that says what is missing, or what is wrong, is already a contribution.

## Set up

For the documentation and the checks you need Git, Docker, Node.js and [uv](https://docs.astral.sh/uv/):

```bash
uvx pre-commit install   # the checks of each commit
scripts/check.sh         # the checks of the CI that need no code
scripts/docs.sh          # the site of the documentation, in http://127.0.0.1:8000
```

There is no code to start yet.

## The process

1. **Issue.** It is understood without any previous conversation. If there is a specification, only the reason, in two sentences,
   and a link to it: the details are in the repository, and the discussion in the issue. If not, also what is missing.
2. **Branch**, short, from `main`: `<issue>-<change>`.
3. **Specification**, if the behaviour changes, in `openspec/changes/<change>/`: why, with facts; what changes and what does not;
   what was discarded; and how to know that it is finished. A large change also has a `design.md`.
4. **Test first.** See it fail, and then write the code and the documentation. If there are several steps, one commit for each,
   that passes the tests of what it touches. All of them go in the same pull request, and what is independent, in another one.
5. **Pull request.** Its title follows [Conventional Commits](https://www.conventionalcommits.org), because it is the message of
   the commit and the line of the notes. Its description has `Closes #N`. If people have to do something to upgrade, it ends
   with `BREAKING CHANGE: what changes and what to do`.
6. **Merge.** By itself, when the checks pass.

| Type | Use it for |
|---|---|
| `feat` | New behaviour |
| `fix` | Correcting behaviour |
| `perf`, `refactor` | Same behaviour, better code |
| `docs`, `test`, `ci`, `build`, `chore`, `revert` | The rest |

`chore`, `ci`, `docs`, `revert` and `test` do not need a specification.

### An example

```bash
gh issue create --title "feat: close a form" \
  --body "Who creates a form cannot stop the responses when the places are full."   # issue 42
git switch --create 42-close-a-form
npx @fission-ai/openspec@2.4.2 new change close-a-form   # then write the proposal, the scenarios and the tasks
npx @fission-ai/openspec@2.4.2 validate --all --strict
# the test that fails, the code, the documentation
npx @fission-ai/openspec@2.4.2 archive close-a-form --yes   # then write the Purpose of a new capability
npx @fission-ai/openspec@2.4.2 validate --all --strict
git add --all && git commit --message "feat: close a form"
git push --set-upstream origin HEAD
gh pr create --title "feat: close a form" \
  --body "Who creates a form can stop accepting responses at any moment, and accept them again. Closes #42"
gh pr merge --auto --squash
```

## The licence of what you contribute

What you contribute has the licence of the project, [Apache 2.0](LICENSE), as its section 5 says. There is nothing to sign.
