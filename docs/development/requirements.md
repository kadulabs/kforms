# Requirements

The only source of what Kadu Forms has to do. The changes cite the identifiers.

This page has the requirements of the **first stage**: create a form, share it, answer it and see the responses. The next stages
will be added when their work starts. The identifiers never change and are never used again, and there are gaps between them
because the rest is not here yet.

## The journey

What has to work from the beginning to the end, and what the tests follow:

1. A technician installs Kadu Forms, with the name and the logo of the university, and chooses how people sign in.
2. Somebody signs in, creates a form, adds questions, tries it and publishes it.
3. They share its address.
4. Another person opens the address, without an account. They fill in the form page by page, look at their answers, send them,
   and see a number.
5. Who created the form receives an email, sees the responses in a table, opens one, and downloads them in a spreadsheet.

## Design a form

| Requirement | What | Priority |
|---|---|---|
| RF-DIS-01 | A visual editor with pages, blocks and questions: add, change, duplicate, move and delete. Each question looks as people will see it | Must |
| RF-DIS-02 | The draft is saved by itself, with undo and redo | Must |
| RF-DIS-03 | Start with an empty form, with a copy of another one, or with a definition from a file | Must |
| RF-DIS-06 | The whole definition of a form can be exported and imported as text, and says the same as the editor | Must |
| RF-DIS-07 | Each question has an identifier that does not change. If its name changes, everything that uses it goes on working | Must |
| RF-DIS-10 | Each form has its own address, proposed from its title. It can be changed, and cannot be repeated or reserved | Must |
| RF-DIS-11 | Data of the form: title, summary, description, who is responsible, for whom it is, and contact | Must |
| RF-DIS-24 | A check before publishing. It says what is wrong, leads to each problem, and does not let publish with errors | Must |
| RF-DIS-25 | A preview, as people will see it, on a computer and on a phone | Must |
| RF-DIS-28 | Publishing creates a version that never changes. The draft can go on changing without affecting it, or the responses | Must |

## Questions

| Requirement | What | Priority |
|---|---|---|
| RF-CAM-01 | Short and long text, number, date and email | Must |
| RF-CAM-03 | One option, seen at once or in a list; several options; and yes or no. An option can have a description, and there can be "Other" | Must |
| RF-CAM-20 | Limits of each question: if it is mandatory, its length, its minimum and its maximum, with a message of its own | Must |
| RF-CAM-21 | A help text under each question, that explains its limits before there is an error | Must |

## Answer

| Requirement | What | Priority |
|---|---|---|
| RF-CUM-02 | Answer without an account, if the form allows it: the address is enough | Must |
| RF-CUM-07 | Stop accepting responses at any moment, and accept them again | Must |
| RF-CUM-10 | Fill it in by steps, with the progress in sight, and go back without losing anything | Must |
| RF-CUM-11 | The answers are kept in the browser, to go on later | Must |
| RF-CUM-12 | Each error appears next to its question when leaving it. When going on, a summary leads to each one | Must |
| RF-CUM-16 | A last look at all the answers, and a way to change each part | Must |
| RF-CUM-17 | After sending, a number, with the date and the time of the server | Must |
| RF-CUM-18 | Sending again after a failure of the connection does not create another response | Must |
| RF-CUM-26 | Slow down automatic responses and abuse in the open forms, without asking for personal data | Must |

## See the responses

| Requirement | What | Priority |
|---|---|---|
| RF-GES-02 | A table with a row for each response | Must |
| RF-GES-03 | Search, and sort by any column | Must |
| RF-GES-08 | Download the responses as a spreadsheet, CSV or JSON | Must |
| RF-AVI-05 | Choose in each form if each response sends an email, and to whom | Must |
| RF-POR-04 | A page with the forms that a person has created or can see, to edit them, open them or see their responses | Must |

## Sign in and configure

| Requirement | What | Priority |
|---|---|---|
| RF-CUM-01 | Sign in with the account of the university | Must |
| RF-ADM-04 | Sign in with a user and a password, in place of the account of the university or besides it | Must |
| RF-ADM-05 | Choose who can create forms, with a group of the sign-in | Must |
| RF-ADM-06 | Choose who sees the responses of each form. At the beginning, who creates it | Must |
| RF-ADM-01 | The identity of the university: name, logo, colours, address, and sender of the emails | Must |
| RF-ADM-03 | Connection with the sign-in of the university and with its mail server | Must |

## In all of it

| Requirement | What | Priority |
|---|---|---|
| RNF-01 | One command installs it, and another one upgrades it without losing forms or responses | Must |
| RNF-02 | Putting it in the name of another university does not need to change the code | Must |
| RNF-03 | Everything that the browser checks is checked again by the server | Must |
| RNF-04 | The journey can be done only with the keyboard, with a screen reader, and on a phone. The aim is level AA of [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Must |
| RNF-05 | The answers of people are never in logs, metrics or errors | Must |
| RNF-06 | New types of question are added as pieces, without changing the rest | Must |
| RNF-07 | There is a trial with examples, that connects to nothing | Must |

Priorities: *must*, *should*, *could*, *not now*.
