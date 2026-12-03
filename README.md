# Job Coast – AI Job Matcher

A web app that compares a job offer with your professional profile, shows where
you are strong and where the gaps are, and keeps every offer in a tracker.

The project is built step by step. This page describes what exists today.

## Status

- **Done:** the web interface and its hosting on AWS, sign-in with email and
  password, an API that stores each user's profile and contracts in DynamoDB,
  and the AI analysis of an offer given as a link or as pasted text.
- **Done, being tested on live job boards:** the browser extension. Clicking
  its icon shows a card on the page, it signs in through the web app, reads the
  open page, has it analyzed and opens the result in the app.

## What you can do in the app

- **Account** – create an account, confirm the email with a code, sign in and
  reset the password. Every user sees only their own data.
- **Profile** – save the skills with their levels, the languages, the experience
  and the minimum rate that every offer is compared with. The app asks for it
  before anything else.
- **Analyze** – give a link to an offer or paste its text and get a match score,
  a recommendation, strengths, risks and things to prepare. When a site refuses
  the request or the page has no readable text, the app says so and asks for the
  pasted text. Each user has a daily limit of analyses.
- **Contracts** – browse saved offers, search and filter them, preview the
  selected one and change its status.
- **Contract details** – read the full analysis, tick off preparation
  objectives, set the application date and keep notes.

## AWS services in use

| Service | What it does here |
| --- | --- |
| Amazon S3 | Stores the built web app in a private bucket |
| Amazon CloudFront | Serves the app over HTTPS; the only reader of the bucket (Origin Access Control); adds security headers, including a Content Security Policy that lets the page load scripts only from itself and connect only to its API and to Cognito |
| Amazon Cognito | User accounts; issues the tokens the API checks |
| Amazon API Gateway | HTTP API that verifies the Cognito token on every route, with throttling and CORS limited to the web app |
| AWS Lambda | Runs the API (one Hono app in two functions: a general one and one for the analysis with longer timeout and access to the model) |
| Amazon DynamoDB | Stores profiles, contracts, analysis drafts from the extension and the daily usage counters in on-demand tables |
| Amazon Bedrock | Runs Claude Haiku 4.5, which reads the offer and returns the analysis in a fixed JSON structure |
| Amazon CloudWatch | Raises an alarm when the API answers with a server error or when one of the functions crashes or times out |
| Amazon SNS | Emails the alarms; the address is read from Systems Manager Parameter Store during deployment, so it is not in the repository |
| AWS IAM | Trusts GitHub as an identity provider (OpenID Connect), so the deployment job gets short-lived credentials and no access keys are stored anywhere |
| AWS CloudFormation / CDK | Defines and deploys all of the above from TypeScript |

Everything is deployed to `eu-north-1` from one CDK app as two stacks with the
same resources: `JobMatcherStack` (production) and `JobMatcherStack-Dev`
(development, with its own users, data and address). A third, small stack,
`JobMatcherDeployAccess`, holds the role that GitHub Actions deploys with.
Nothing is created by hand in the console.

## Tech stack

- **Web:** React, Vite, TypeScript, React Router, TanStack Query, Tailwind CSS,
  react-hook-form with Zod
- **Sign-in:** Amplify Auth with custom forms
- **AI:** Bedrock Converse API with structured output; the model's answer is
  validated with Zod and the pay comparison is computed in code, with exchange
  rates from the public NBP API
- **Reading links:** one plain request per analysis with an honest user agent,
  no browser emulation or proxies; only public addresses are fetched. The text
  comes from the page's JSON-LD `JobPosting` data or, without it, from the main
  content (cheerio)
- **API:** Hono on AWS Lambda with Zod validation. The routes produce an OpenAPI
  document (`apps/api/openapi.json`), and the web app's client types are
  generated from it
- **Infrastructure:** AWS CDK (TypeScript)
- **Tests:** Vitest with Testing Library for the web app, the API and the shared
  schemas, Jest for the CDK stacks, Playwright for the end-to-end tests
- **Monorepo:** pnpm workspaces and Turborepo

## Repository layout

```
apps/web         React web app
apps/api         HTTP API (Hono) that runs on AWS Lambda
apps/extension   Chrome extension (Manifest V3, a card shown on the page) built with WXT
packages/shared  Zod schemas shared by the web app and the API
packages/tokens  Design tokens (CSS variables), the Tailwind theme and shared class recipes
infra            AWS CDK app with the JobMatcherStack
```

## Running it locally

The repository uses pnpm only.

```sh
pnpm install
pnpm dev              # start the web app
pnpm dev:extension    # start a browser with the extension loaded
pnpm lint
pnpm test
pnpm build    # build every package and synthesize the stack
pnpm test:e2e # build, then run the end-to-end tests in a real browser
```

The end-to-end tests need a browser once:
`pnpm --filter @jm/web exec playwright install --only-shell chromium`. They
open the built web app in Chromium (Playwright) and click through signing in,
the profile requirement, the contract list and an analysis. The API and Cognito
are replaced with canned answers, so the tests need no AWS account. Every page
is served with the Content Security Policy taken from the synthesized stack,
and a test fails when the browser reports a violation of it.

The local web app calls a deployed API and user pool. Copy
`apps/web/.env.example` to `apps/web/.env` and fill it in from the outputs of
the development stack: `ApiUrl`, `UserPoolId` and `UserPoolClientId`. Only that
stack accepts requests from `localhost`.

The deployed web app does not use `.env`. Each stack writes a `config.json`
next to the app with its own addresses, and the app reads it on start, so one
build works in both environments.

## Continuous integration and deployment

Every push to `master` and every pull request runs
[`.github/workflows/ci.yml`](.github/workflows/ci.yml) on GitHub Actions: it
installs the dependencies from the lockfile, builds every package, checks that
the generated API description and types are committed, lints and runs the unit
tests and the end-to-end tests. That job needs no access to AWS.

A push to `master` that passes those checks is then deployed: first to
development and, when that succeeds, to production. The two deployment jobs
run in the GitHub environments `dev` and `prod`, so production can wait for an
approval (a required reviewer on the `prod` environment).

The jobs sign in to AWS without stored keys. GitHub issues each job a signed
token that names the repository and the environment, and AWS exchanges it for
credentials that last an hour. The role accepts only tokens from the `dev` and
`prod` environments of this repository, and the only thing it may do is assume
the roles that CDK deploys with. Pull requests never get it.

## Trying the extension

```sh
pnpm --filter @jm/extension build
```

Open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and
pick `apps/extension/.output/chrome-mv3`. Open any website and click the
extension icon: a card appears in the bottom right corner, and a second click
hides it. `pnpm dev:extension` starts a browser with the extension loaded and
reloads it on every change.

Copy `apps/extension/.env.example` to `apps/extension/.env` and set
`WXT_APP_URL` to the address of the web app the extension belongs to and
`WXT_API_URL` to the address of its API. The extension accepts a session only
from that web app, and its manifest asks for access to that one API address,
which is what lets it call the API from any page.

Signing in: the card's "Sign in" button opens the web app in a small window.
The app hands the extension a short-lived access token (never the refresh
token) and the window closes. When the token expires, the card asks to sign in
again and the same window reconnects it without typing anything, as long as
the web app is still signed in.

Analyzing: the extension has no standing access to websites. It reads a page
only after you click its icon on that page, and sends the page's text only
after you click "Analyze". It looks for the offer's structured data
(`JobPosting`) and the main content of the page, the same way the API does for
a link. The card never shows the result: the API stores the analysis as a
draft for 14 days, and the card's button opens that draft in the app, where
you can save it as a contract. Opening the card on the same address again
shows that the page was already analyzed and links to the draft or to the
saved contract. On job boards that switch offers without reloading the page,
an open card checks the new address by itself a moment after it changes.

## Deploying

Run these from the repository root. Both build every package first, because
the deployment uploads the contents of `apps/web/dist`.

```sh
pnpm aws:diff:dev      # show what would change in development
pnpm aws:deploy:dev    # build and deploy development
pnpm aws:diff:prod     # show what would change in production
pnpm aws:deploy:prod   # build and deploy production
```

Before the first deployment, save the address that should receive the alarms.
Both stacks read it, and SNS sends a confirmation link to it:

```sh
aws ssm put-parameter --name /job-matcher/alarm-email --type String --value you@example.com
```

Deployment from GitHub Actions needs one more thing set up once: deploy the
access stack and save its `DeployRoleArn` output as the repository secret
`AWS_DEPLOY_ROLE_ARN`. The repository that is allowed to deploy is named in
[`infra/config.ts`](infra/config.ts); `gh api repos/OWNER/NAME` shows its two
ids (`id` and `owner.id`).

```sh
pnpm cdk deploy JobMatcherDeployAccess
```

Try a change in development first. Deleting the development stack
(`pnpm cdk destroy JobMatcherStack-Dev`) removes its data and users too; the
production tables and user pool are kept even if their stack is deleted.

Other CDK commands work from the root too, for example `pnpm cdk synth`.

The address of the deployed app is printed as the `WebUrl` output.

## Planned next

1. An architecture diagram and a production build of the extension
