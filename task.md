# Fuel Prices Ingestion & Normalized Pricing API

## Overview

You'll build a small backend service that ingests U.S. fuel-price data from an S3 bucket, stores it in PostgreSQL, and exposes an HTTP API that returns **normalized average fuel prices** over time, grouped into the time buckets a front-end requests.

Before getting into the details, there are **two ways you can take this task** — read the section below and pick the one that suits you. The ground rules (stack, tools, expected effort) follow it.

---

## Choosing how you take the task

You can complete this exercise in one of two formats. Either way the call is **80 minutes** — you don't need to tell us your choice in advance. **Both are weighed equally — pick whichever lets you do your best thinking. What we evaluate is how you reason through the problem during our conversation, not which path you chose to get there.**

### Option A — Live walkthrough

Spend about **20 minutes** before the call reading the task and thinking about how you'd approach it from a clean repository. Then, on the call, you'll share your screen and spend roughly **40 minutes actually starting the implementation live** — from a clean repository, using whatever AI tools you normally reach for, and without reusing code prepared beforehand — talking us through your thinking as you go. We'll spend the rest of the time discussing how it went.

You're **not expected to finish.** We're looking to see how you make a clean start and how you structure and reason in real time — enough to give us confidence that with a little more time you'd take it all the way to a working solution.

*Good fit if you:* prefer minimal prep work, think out loud comfortably, and would rather show your real working process than a polished result. *The trade-off:* you'll be improvising and demonstrating live, which not everyone finds natural.

### Option B — Build it ahead

Complete the task in your own time and environment, share the repository with us in advance, and we'll review the working solution together on the call and discuss your decisions.

Here there **is** an expectation that the solution runs as described.

*Good fit if you:* prefer to work at your own pace, in your own setup, with time to polish — and would rather not present live. *The trade-off:* it will likely take more of your time as homework.

### Either way

The deciding factor for us is the conversation — how you explain your trade-offs and demonstrate ownership of the work. Just pick the format you'll be most comfortable in.

---

## Ground rules

**Expected effort:** A complete, working solution (Option B) is roughly a **2–3 hour build**. If you choose the live walkthrough (Option A), you don't need to invest that time up front — about 20 minutes reading the task and thinking through your approach is enough to prepare.

Don't over-engineer it — but treat it as code you'd be comfortable putting into production and defending in review. Where you deliberately cut a corner, leave a short note about what you'd do with more time.

**Stack:** Your choice — **Node.js (TypeScript) or .NET (C#)**. Pick the one and write idiomatic code for it.

**Tools:** Use whatever you like, including AI assistants. The only requirement is that you understand and can justify every decision in the code.

---

## Access — the data

The dataset is a collection of `.csv` files stored in an Amazon S3 bucket. The bucket is **private**, so you'll authenticate using the AWS credentials in the attached `key.csv` file (Access Key ID + Secret Access Key).

- **Bucket:** `aaa-demo-task`
- **Region:** `us-east-1`
- Credentials are **read-only**. List the bucket, then download the CSV files. Use any tools or libraries you prefer.

Each file corresponds to a single **date** and contains fuel-price readings for many U.S. metro areas — one row per metro, with the prices for each grade in its own column. The schema is consistent across every file — see the attached sample `.csv` file for the exact shape.

---

## What to build

### 1. Ingestion

Download the files from S3 and import them into PostgreSQL. The idea is to import these CSV files daily at specified intervals, or on demand. An on-demand run should be triggerable by a non-developer colleague who is comfortable with tools but doesn't write any code.

### 2. Database

Design the schema. We're interested in how you model the data and what you index, given the dimensions present in the source files and the queries the API needs to serve. Include migrations.

### 3. API — normalized prices over time

Expose an HTTP API that a front-end (building front-end app is out of scope) can call to fetch average prices over a requested period, split into a series of **consecutive time buckets**.

The use case: the front-end renders a **bar chart** of prices over time — one bar per bucket — for a given **state** or for the **whole-country** average. (The front-end team hasn't decided whether they'll also let users drill down to individual metros)

The core idea: the front-end describes a set of buckets, and for each bucket the API returns a single representative average price per requested fuel grade. The bucket boundaries won't necessarily line up with the dates you have readings for, so **it's up to you to decide how to derive a fair, representative average price for an arbitrary window from the data points you have.** Document the approach you chose and why.

#### Bucket request formats — must support

The API must let the front-end describe its buckets in at least these ways:

1. **Weekly buckets** — e.g. *"10 consecutive weekly buckets, weeks starting Sunday."*
2. **Monthly buckets** — e.g. *"18 consecutive monthly buckets, each starting on the 15th."*
3. **Explicit range** — a single window from one datetime to another.

It must also let the caller pick the fuel grade(s) and the geographic scopes (metro / state / national — see below). The endpoint shape, parameter names and response format are yours to design.

#### Other formats (your call — nice-to-have, not required)

Beyond the three required formats, there may be other bucketing schemes worth supporting. If you think any would be valuable, feel free to design for them.

#### Spatial aggregation — state and national

The raw readings are per **metro**. The API must return at least the **state** and **national (USA)** averages, selected via the `scope` filter.

Combine this spatial averaging with the per-period normalization however you find cleanest.

---

## Deliverables & how we run it

We must be able to reproduce your project from scratch on our own machines. Please include:

- A **`README.md`** with clear instructions.
- A way to scaffold and run the service together with PostgreSQL (Docker is acceptable).
- **API documentation** for the front-end team.
- A short section listing the main tools, libraries, and frameworks you used — S3 access, the database layer and migrations, the HTTP layer, and so on.

When finished, push the project to **GitHub or GitLab** and share the repository with `lukaskl` (same username on both).

### Bonus — the other stack

Our backend runs on both .NET and Node.js today, and we'd like to move more .NET functionality over to Node.js — which is why both stacks are mentioned above.

For bonus points, extend the tools list above with a mapping onto the **opposite** stack to the one you chose: which tools you'd swap in for the ones you used, and **why** you'd reach for each. We're interested in the reasoning and the trade-offs.

---

## Scope & non-goals

- **Out of scope:** the front-end app, the admin app, CI, authentication/authorization, and deployment to a cloud environment.
- You don't need to handle every conceivable edge case, but we do expect the core functionality to be solid and well-reasoned.

---

## What we'll look at

We're less interested in feature count than in *how* you approach the problem:

- How you scaffold and structure the project.
- How you model and query the data.
- How you reason about and justify your design choices.
- Reproducibility: does it run for us the way your README says it will?
- How you used AI tools — and whether you understood and took ownership of what they produced.

