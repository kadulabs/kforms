# Instructions for coding agents

Kadu Forms lets any unit of a university create forms without programming, share them, and manage the responses.

Read [the requirements](docs/development/requirements.md) and [the architecture](docs/development/architecture.md) before
proposing a change. The process is in [CONTRIBUTING.md](CONTRIBUTING.md), and how the work is shared with the maintainer, in
[docs/development/process.md](docs/development/process.md).

## Rules that are never broken

- **English** in the code, the documentation and GitHub. The interface is in Spanish, and its text is in message files, never
  inside the components.
- **For any university.** No reference to a specific one, nor to its people, machines or addresses. In the examples, use
  `example.org` and `192.0.2.0/24`. If the content check fails, remove the text, and do not try to guess the term.
- **No answers of people** in logs, errors, metrics or examples: they are personal data.
- **No secrets** in the repository, not even for development: they are generated, or read from an ignored `.env`.
- **Nothing is published, deleted or paid** without the maintainer. Merging is not publishing.
- **The list of libraries is closed.** Adding one is a decision, with its reason and its licence.

## How to work

- Write the failing test first, and see it fail for the right reason.
- Write for who has not read your conversation with the maintainer. The reasons, the measures and what was discarded go in the
  specification, and the issue links to it. Without a specification, the issue is understood by itself.
- One pull request for each change, with a commit for each step. What is independent goes in another one.
- Commits and pull requests without `Generated with`, `Co-Authored-By` or the address of the session: their author already says
  that it is a bot.
- While you write, run the tests of what you touch. The CI runs all of them at the end, and decides the merge.
- Use the documentation of the pinned version of each component, not memory.
- Pin versions: images by digest, GitHub Actions by commit.
- Publish ports on `127.0.0.1` in development. Docker bypasses the firewall of the machine.

## Little activity in GitHub

- Three or four pull requests a day, with the changes grouped, and one session writing in this repository.
- Do not ask in a loop if the checks have ended. If GitHub says that there is a limit, stop and tell the maintainer.

## Commands

```bash
export GH_TOKEN=$(scripts/github_app.sh token kadulabs/kforms)   # the session of the agent in GitHub, each hour
scripts/check.sh                                                 # the checks of the CI that need no code
scripts/docs.sh                                                  # the site of the documentation, while it is written
```
