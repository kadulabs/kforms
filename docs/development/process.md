# How Kadu Forms is developed

A coding agent writes most of the code. A person, the maintainer, says what is needed and decides.

| | The agent | The maintainer |
|---|---|---|
| What to build | Proposes, with alternatives and measures | Decides, in groups of features |
| Code, tests and documentation | Writes them | Tries the result |
| Pull requests | Opens them, and they merge when the checks pass | Reads the ones they want |
| A version with something new | Rehearses it | Says yes |
| Accounts, credentials and rules of the repository | Says step by step what is needed | Does it |

They talk in a session of the agent. The result is always here: the issues say what is missing, the specifications why it is
so, and the pull requests what changed. A new session can go on only with that.

When the agent doubts, it takes the most reasonable decision, writes it down with its reason, and goes on. It asks before
publishing, deleting data, spending money or changing who has access.

The process follows [dev-with-agents](https://github.com/micaelgallego/dev-with-agents). The file
[`dev-with-agents.yaml`](https://github.com/kadulabs/kforms/blob/main/dev-with-agents.yaml) says which practices are used,
and which ones are not and why.

## Accepted risks

- **Nobody has to read a change before it is merged.** The checks decide. What they do not test can be wrong, so each change in
  behaviour starts with a test that fails.
- **The agent has no machine of its own yet.** Its account in GitHub can only write in the repositories where it is installed,
  and cannot change their rules or their secrets.
