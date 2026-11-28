# Job Coast – AI Job Matcher

A web app that compares a job offer with your professional profile, shows where
you are strong and where the gaps are, and keeps every offer in a tracker.

The project is built step by step. This page describes what exists today.

## Status

- **Done:** the web interface, its hosting on AWS, and an API that stores the
  profile and the contracts in DynamoDB.
- **Not yet:** sign-in and the AI analysis. Until sign-in exists, everyone who
  opens the app works on one shared demo account, and the analysis returns a
  fixed sample result.

## What you can do in the app

- **Contracts** – browse offers, search and filter them, preview the selected
  one and change its status.
- **Contract details** – read the full analysis, tick off preparation
  objectives, set the application date and keep notes.
- **Analyze** – paste a link or the text of an offer and walk through the
  loading, result and error screens.
- **Profile** – edit the skills, experience and minimum rate that every offer is
  compared with.

## AWS services in use

| Service | What it does here |
| --- | --- |
| Amazon S3 | Stores the built web app in a private bucket |
| Amazon CloudFront | Serves the app over HTTPS; the only reader of the bucket (Origin Access Control) |
| Amazon API Gateway | Public HTTP API with request throttling and CORS limited to the web app |
| AWS Lambda | Runs the API (a Hono app in one function) and the deployment helpers |
| Amazon DynamoDB | Stores profiles and contracts in two on-demand tables |
| AWS CloudFormation / CDK | Defines and deploys all of the above from TypeScript |

Everything is deployed to `eu-north-1` as one stack, `JobMatcherStack`. Nothing
is created by hand in the console.

## Tech stack

- **Web:** React, Vite, TypeScript, React Router, TanStack Query, Tailwind CSS,
  react-hook-form with Zod
- **API:** Hono on AWS Lambda with Zod validation. The routes produce an OpenAPI
  document (`apps/api/openapi.json`), and the web app's client types are
  generated from it
- **Infrastructure:** AWS CDK (TypeScript)
- **Monorepo:** pnpm workspaces and Turborepo

## Repository layout

```
apps/web         React web app
apps/api         HTTP API (Hono) that runs on AWS Lambda
packages/shared  Zod schemas shared by the web app and the API
packages/tokens  Design tokens (CSS variables) and the Tailwind theme
infra            AWS CDK app with the JobMatcherStack
```

## Running it locally

The repository uses pnpm only.

```sh
pnpm install
pnpm dev      # start the web app
pnpm lint
pnpm test
pnpm build    # build every package and synthesize the stack
```

The web app calls the deployed API. Copy `apps/web/.env.example` to
`apps/web/.env` and set `VITE_API_URL` to the `ApiUrl` output of the stack.

## Deploying

Run these from the repository root. Both build every package first, because
the deployment uploads the contents of `apps/web/dist`.

```sh
pnpm aws:diff      # show what would change
pnpm aws:deploy    # build and deploy
```

Other CDK commands work from the root too, for example `pnpm cdk synth`.

The address of the deployed app is printed as the `WebUrl` output.

## Planned next

1. Sign-in – Amazon Cognito
2. AI analysis – Amazon Bedrock with structured, validated responses
3. Analysis from a link
4. Chrome extension that analyzes the offer open in the browser
5. CI/CD with GitHub Actions and monitoring in CloudWatch
