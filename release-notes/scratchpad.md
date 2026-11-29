Unreleased change entries. abcreleasenotes moves them into release notes and removes them.

## API mailer uses Nodemailer 10

- Surfaces: api
- Change: `apps/api` `nodemailer` moved from `^9.0.1` to `^10.6.1`. The 9.x line is inside the address-parser and SMTP-client advisories npm audit reports, and 10.6.1 is the fixed release. `createTransport` and `sendMail` call sites are unchanged. The Node 20 floor is already met by this repo's Node 24 engines range.
- Who notices: the API process that sends verification, password-reset, and email-change mail
- Operator steps: none
