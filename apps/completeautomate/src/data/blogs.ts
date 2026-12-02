export interface IBlogEntry {
  description: string;
  href: string;
  id: string;
  publishedAt: string;
  readTime: string;
  status: 'Draft' | 'Live' | 'Planned';
  tags: string[];
  title: string;
  content: string[];
  youtubeId?: string;
  uploadDate?: string;
}

export interface IBlogCollection {
  description: string;
  entries: IBlogEntry[];
  id: string;
  title: string;
}

export const BlogCollections: IBlogCollection[] = [
  {
    description:
      'Frameworks for identifying repetitive work, scoping the right automations, and avoiding brittle systems.',
    entries: [
      {
        content: [
          'Every automation project begins not with code, but with understanding. Before you automate anything, you need a clear, honest map of how work actually flows through your team — not how you imagine it flows, not how it was documented three years ago, but how it moves right now.',
          'The most effective technique I have seen is walking the work end to end. Pick one task — say, publishing a blog post or processing a client intake — and physically follow it through every pair of hands, every tool, every approval gate. Write down who touches it, what they do, how long it waits between steps, and where information degrades or gets re-entered.',
          'Pay special attention to handoffs. Every time work moves from one person to another, context leaks. A Slack message replaces a spreadsheet row. A quick verbal instruction substitutes for a written spec. These handoffs are where errors compound and where automation often delivers the highest return — because you are eliminating not a keystroke but a chain of misinterpretation.',
          'Once you have the map, look for the three signals of a good automation candidate: repetition (the same inputs produce the same outputs), volume (it happens more than once a day), and stability (the steps have not changed in the last quarter). If a process scores high on all three, it is ready. If it changes every week, automated or not, your bottleneck is not speed — it is clarity.',
          'Finally, prioritize by pain, not by ease. The task that frustrates your team the most is almost always the best place to start. That frustration is a signal that the workflow is misaligned with how people actually think and work. Fix that alignment first, wrap automation around it second, and you will have a system that people trust rather than tolerate.',
        ],
        description:
          'Learn how to audit a manual workflow before automating it. A practical guide for small business owners on mapping bottlenecks, finding high-friction tasks, and choosing the right processes for AI workflow automation.',
        href: '/blogs/workflow-audit',
        id: 'workflow-audit',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['workflow audit', 'process mapping', 'small business'],
        title: 'How to Audit a Manual Workflow Before Automating It',
      },
      {
        content: [
          'One of the most common mistakes I see in small teams is automating a process that should never have been automated. The process itself is broken — inconsistent inputs, unclear ownership, frequent exceptions — and automation simply makes the chaos faster. The result is a system that breaks more often and is harder to fix than the manual version.',
          'To avoid this, use a simple readiness filter before you write a single line of integration code. Ask three questions about the process you want to automate.',
          "First: Is the process documented? If nobody has written down the steps, the process exists only in someone's head. That means it changes every time that person handles it. Document the steps first. If you cannot write them down, you cannot automate them.",
          'Second: Are the inputs predictable? Automation thrives on consistent, structured inputs. If every request arrives in a different format — sometimes email, sometimes a Slack message, sometimes a verbal ask — you need a standardization layer first, not an automation layer. Create a template, a form, or a intake channel before you build the pipeline.',
          'Third: What is the exception rate? If more than ten percent of cases require human judgment or a different path, your automation will spend most of its life in an error handler. The right move is not to build a smarter error handler — it is to stabilize the process so the exceptions become truly exceptional.',
          'Processes that pass all three filters are ready for automation. Processes that fail one or two need cleanup before code touches them. And processes that fail all three? Those are opportunities not for automation but for redesign. Fix the process, then automate it.',
        ],
        description:
          'An automation readiness checklist for small teams. Use this decision framework to spot which business processes are stable enough for AI automation and which still need cleanup first.',
        href: '/blogs/automation-readiness',
        id: 'automation-readiness',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['automation readiness', 'process design', 'decision framework'],
        title: 'Automation Readiness Checklist for Small Teams',
      },
      {
        content: [
          'When a client asks what an AI automation will cost to run, they usually mean the subscription. The honest answer takes a spreadsheet, and the line that surprises people is never the model. Take the invoice triage system modelled further down this page: model calls come to under two dollars a month and human review comes to over four hundred. Budget from the API bill alone and you will be wrong by two orders of magnitude, and you will find out the month someone asks why the person who used to process invoices still does.',
          'The per-run model cost is arithmetic, not estimation. Count the input tokens: system prompt, any retrieved context, and the document or message itself. Multiply by your input rate per million and divide by a million. Do the same for output tokens at the output rate, then add the two. That is one clean run. Rates change, so I keep them as named variables, RATE_IN and RATE_OUT, at the top of the sheet rather than typing numbers into formulas. For this piece I use RATE_IN at $0.30 per million tokens and RATE_OUT at $1.20 per million as placeholders. Look up the current figures on your provider pricing page.',
          'Do not guess token counts. Run one real job, log the usage object the provider returns, and read the numbers off that. In the invoice example the system prompt was 700 tokens, the retrieved vendor history 2,500, and the extracted document text 1,000, so input landed at 4,200. Output, meaning the structured fields plus a drafted reply, was 600. At the placeholder rates that is 4,200 times 0.30 divided by a million, plus 600 times 1.20 divided by a million, so $0.00126 plus $0.00072. Just under two-tenths of a cent per run.',
          'Multiply by volume and add retries. The invoice automation ran 600 times a month, so 600 times $0.00198 is $1.19. Then retries: timeouts and rate limits happen at any volume, and a retry is a full second call that gets billed. I budget a retry rate rather than assuming zero. This one settled at 8 percent after the first month, which is 600 times 1.08, so 648 billed runs. Some retries skip retrieval and cost less, some do not, so I price every retry as a full run and accept a small overestimate.',
          'Then re-runs after a bad answer, which is the multiplier nobody budgets. A quality gate is whatever check decides an output is good enough to leave the system: a schema validation, a field that must match the purchase order, a confidence threshold. Whatever fraction fails gets run again with more context or a stronger model, and that second call is the cost. Here 12 percent failed, so 648 times 1.12 is 726 billed runs, about $1.44 a month. Still nothing. At this scale the model is not the cost, and optimizing it further is a hobby, not a business decision.',
          'Human review is where the money goes. Every run needs a person to look at something. Time it, and time the real thing, not the ideal: open the record, read the output, check the two fields that matter, approve or fix. That was 2.5 minutes on this system. Convert it with a loaded hourly rate: salary times about 1.3 for payroll taxes, benefits, and software, divided by paid hours, roughly 1,960 in a full-time year. A $65,000 salary loads to $84,500, which is $43.11 an hour, or $0.72 a minute. Two and a half minutes is $1.80 per run.',
          'At 600 runs that is 25 hours of review at $43.11 an hour, or $1,078 a month, against $1.44 in model calls. Review is close to 99 percent of the variable cost, and a cost model that skips it is not a cost model, it is a brochure. Put the manual number beside it. The same task by hand took 9 minutes per invoice at the same loaded rate, which is $6.47, or $3,880 a month. Now you have the only comparison that matters: $1,078 to check the automation against $3,880 to do the work without it.',
          'That gap is why review design decides whether the automation is worth keeping. Reviewing every run lands at $1,078 plus model cost, only marginally cheaper than doing the work by hand once the lines below are added. Drop to exception-only review, where a person sees the 25 percent of runs the gate flags and ignores the rest, and review falls to 150 runs at 4 minutes each, because flagged cases take longer, so $431 a month. Exception-only is a trade: you spend review minutes to buy down error rate, and you need to know how much error the process can absorb.',
          'Maintenance is the line budgeted at zero that always shows up. Prompt drift is the slow creep where inputs change shape, a vendor switches invoice layout, a field moves, and the prompt that worked in month one quietly starts failing in month four. Integration drift is the same at the API layer: a schema changes, an auth flow tightens, a webhook fires twice. Neither is dramatic and neither fixes itself. I budget 4 hours a month at an $85 blended rate, so $340, for a system of this size. With no named owner for those 4 hours, the drift accumulates until a customer notices it for you.',
          "Model deprecation sits on top and arrives on someone else's schedule. Providers retire versions, change defaults, and repoint model names at different weights. When that happens you re-run your evaluation set, adjust prompts if behavior shifted, and redeploy. Call it a day or two of work, once or twice a year. I amortize 16 hours at $85, about $113 a month. Putting it in the monthly column keeps the run rate honest instead of showing only the good months. The same applies to any dependency you do not control: a platform API, an OCR service, a scraper that breaks when the page is redesigned.",
          'Fixed costs are the smallest and the first to be forgotten. Hosting for the worker or serverless function, a small database, a vector store if you do retrieval at all, and log storage. At this volume I would budget about $25 for compute, $20 for the vector store once you leave a free tier, and $15 for logs at 30 day retention, so $60 a month. These do not scale with volume until they do, and the step changes are sudden: log volume crosses a plan boundary, throughput moves you off a free tier, retention gets extended for a compliance reason.',
          'Total the columns for the invoice system with exception-only review: $1.44 model, $431 review, $340 maintenance, $113 deprecation, $60 fixed. About $945 a month against $3,880 of loaded labor, which is 24 percent. Leave out maintenance and deprecation, as most spreadsheets do, and the model reads $492, or 13 percent. The difference gets paid in month five when the first invoice layout changes and nobody has budgeted the hour to fix the prompt. The missing lines do not vanish, they move to whoever has the least slack to absorb them.',
          'So the rule I use: keep the automation if the modeled monthly run cost is under 25 percent of the loaded labor cost of the task it replaces. Not under 100 percent, which is the threshold people use when they compare a subscription price to a salary and feel clever. At 25 percent you keep three quarters of the labor value, and that margin has to absorb the things your model got wrong. A retry rate that doubles, review that needs 4 minutes instead of 2.5, a price increase, a new exception type. At 60 percent, one of those erases the gain.',
          'When an automation models above 25 percent, the fix is almost never a cheaper model. Swapping models moves the smallest line in the spreadsheet and usually pushes the failure rate up, which moves the largest line, review, in the wrong direction. The changes that work are narrower: reduce scope so the quality gate passes more often, remove review from the case types that never fail, trim retrieved context that is not earning its place, and cache the calls that repeat identically. Do those first, re-model, then discuss model choice with numbers in front of you instead of a rate card.',
          'Re-run the model every quarter with actual data. Log tokens per run, retry counts, rejection rates, and review minutes, because all four drift and two of them drift upward. An automation is not a purchase with a price, it is a small ongoing commitment with a run rate, and the run rate is knowable in advance if you are willing to write down your assumptions and check them later. The two dollar model bill is the part everyone quotes. The other nine hundred is what you spend, every month, for as long as you want the thing to keep working.',
        ],
        description:
          'A worked monthly cost model for an AI automation: token arithmetic, retries, human review time, maintenance drift, and the ratio that says keep it or kill it',
        href: '/blogs/automation-cost-model',
        id: 'automation-cost-model',
        publishedAt: '2026-12-02',
        readTime: '7 min read',
        status: 'Live',
        tags: ['ai automation cost', 'token pricing', 'human in the loop', 'cost modeling'],
        title: 'What an AI Automation Actually Costs to Run Each Month',
      },
    ],
    id: 'strategy',
    title: 'Strategy',
  },
  {
    description:
      'Playbooks for using AI to tighten operations, speed up content workflows, and remove repetitive decisions.',
    entries: [
      {
        content: [
          'AI content pipelines can transform how small teams produce and manage content, but only if the quality controls are baked in from the start. Without intentional design, AI-generated content quickly becomes generic, inconsistent, or worse — factually wrong.',
          'The key is building a pipeline with clear stages: brief creation, AI drafting, human review, and final polish. Each stage has a specific purpose and a specific gate. The brief defines tone, audience, structure, and key messages. The AI draft follows the brief closely — use a lower temperature setting (0.3–0.5) for consistency. The human review catches brand voice drift, factual errors, and structural issues. The final polish handles formatting, links, and publication.',
          'Where most pipelines fail is the review stage. If reviewers are asked to edit raw AI output without a structured checklist, quality degrades quickly. Create a review rubric: check accuracy, brand voice, structure, call-to-action alignment, and readability score. Limit the review pass to these items and nothing else. If you try to review everything, you will review nothing well.',
          'For operations teams, the real win is not speed — it is consistency. A well-designed AI content pipeline ensures every piece of content meets the same quality bar, every time. That is the difference between AI that produces volume and AI that produces value.',
          'Start small. Pick one content type — blog posts, social updates, or email newsletters. Build the brief, draft, review, and polish pipeline for that type first. Prove the quality, then expand to other formats.',
        ],
        description:
          'How to design an AI content pipeline without losing quality. A practical guide for operations teams on AI-powered content workflows with structured human review and quality control.',
        href: '/blogs/content-pipeline',
        id: 'content-pipeline',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['content automation', 'review pipeline', 'publishing'],
        title: 'Designing an AI Content Pipeline Without Losing Quality',
      },
      {
        content: [
          'AI copilots promise to save time, but the reality depends entirely on where you deploy them. Put a copilot on the wrong task and you create more work — reviewing, correcting, and redoing output that would have been faster to do yourself.',
          'The best places for AI copilots in operations teams are tasks that are high-volume, low-variance, and have clear success criteria. Think: drafting standard responses, summarizing meeting notes, extracting data from documents, generating status reports, and triaging incoming requests.',
          'The worst places are tasks that require deep context, subjective judgment, or creative direction. AI copilots cannot read between the lines of a client email, understand office politics, or make a strategic call about which project to prioritize. When teams force copilots into these roles, they introduce hidden rework — the AI produces something, a human has to redo it, and the net time saved is negative.',
          'The winning pattern is simple: use copilots for the first 80% of structured, repetitive work. Keep humans for the last 20% — the judgment, the context, and the decisions. When done right, the copilot becomes a force multiplier that handles the grunt work so your team can focus on the work that actually needs human attention.',
        ],
        description:
          'Where AI copilots actually save time for operations teams. Learn which tasks benefit from AI assistance and where to keep human judgment for maximum productivity.',
        href: '/blogs/team-copilots',
        id: 'team-copilots',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['internal tools', 'team copilots', 'knowledge access'],
        title: 'Where AI Copilots Actually Save Time for Operations Teams',
      },
    ],
    id: 'ai-systems',
    title: 'AI Systems',
  },
  {
    description:
      'Deeper implementation notes covering orchestration, approval layers, observability, and sustainable system design.',
    entries: [
      {
        content: [
          'The question is never "should we automate this?" but rather "where does human judgment add value that a machine cannot replicate?" The most successful automated systems I have seen are not fully autonomous — they are hybrid systems that route work between humans and machines based on what each does best.',
          'Human review should stay in three places. First, at any decision point that affects trust with a customer or partner. If an automated action sends an email to a client, changes a price, or modifies a contract, a human should see it before it goes out. The cost of one bad automated message to a customer far exceeds the labor savings of removing that review step.',
          'Second, human review belongs at the boundary between systems. When data moves from one platform to another — especially if the schemas are different or the mapping requires interpretation — a human checkpoint catches the edge cases that integration tests never seem to cover. The most expensive bugs in automation happen not inside a system but at its edges.',
          'Third, keep humans in the loop when the output changes a process itself. Automations that modify workflows — re-routing tasks, reassigning ownership, changing SLAs — should be reviewed because they alter the operating model. An automation that optimizes itself is powerful. An automation that optimizes itself into a corner is a fire drill waiting to happen.',
          'The pattern that works: let automation handle the volume and the repetition, let humans handle the variance and the judgment. Build checkpoints that are fast to review (one click to approve, a text box to override) so they do not become bottlenecks themselves. When done well, the human review layer becomes not a drag on speed but a quality amplifier that makes your automation trustworthy.',
        ],
        description:
          'Where human review should stay in automated systems. Patterns for combining AI automation with human checkpoints to maintain trust, quality, and accountability in business workflows.',
        href: '/blogs/human-review',
        id: 'human-review',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['human in the loop', 'review gates', 'quality control'],
        title: 'Where Human Review Should Stay in an Automated System',
      },
      {
        content: [
          "Observability is what separates a calm automated system from one that burns your team's time in fire drills. Without good observability, every failure is a mystery — you find out about it from a customer complaint, then spend hours tracing through logs to understand what broke.",
          'Start with three layers of observability. First, job-level monitoring: every automated task should report whether it succeeded, failed, or timed out, along with a reason. Second, business-level alerts: not every failure matters equally. A failed invoice sync is urgent. A failed analytics report can wait. Route alerts based on business impact, not technical error codes. Third, audit trails: every action an automation takes should leave a traceable record — who triggered it, what data it used, what decision it made, and what the outcome was.',
          'Retries need a sane policy. Automations should retry transient failures (network timeouts, rate limits) up to three times with exponential backoff. But non-transient failures (bad data, missing permissions) should never retry — they should surface for human review immediately.',
          'The simplest observability setup that works: a dashboard showing the last 24 hours of automation runs, a log aggregator searchable by job ID, and a notification channel (email or Slack) for business-level failures. Start with that and add detail as the system grows.',
        ],
        description:
          'A monitoring baseline for AI-driven workflows — learn how to set up job monitoring, retry policies, business-level alerts, and audit logs so your automated workflows stay calm under load.',
        href: '/blogs/observability',
        id: 'observability',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['observability', 'logging', 'failure detection'],
        title: 'Operational Observability for AI-Driven Workflows',
      },
      {
        content: [
          'The first time an agent writes into a system of record instead of a scratch file, the question stops being whether the workflow works and becomes what it does when it is wrong. I build the guardrails before I build the happy path now, because the happy path takes an afternoon and the failure modes decide whether the automation survives a month in production. Everything below is a mechanism I have had to add, usually after the thing it prevents already happened once. None of it is exotic. All of it is cheap before launch and expensive to retrofit while a client watches a double-sent invoice.',
          'Start with credentials. Each automation gets its own credential per system it touches, scoped to the specific operations it performs. An invoice reader gets a read token on the invoices table, not an account-wide admin key. An agent that posts status updates gets write access to one channel, not the workspace. This is boring work, and it is the highest-value hour in the build. A shared key makes every automation one bug away from touching everything that key can reach, and you learn how much it could reach only after it does.',
          'The blast radius of a shared key is the part people underestimate. If five workflows use the same token, a prompt injection in the least important one inherits the permissions of the most important one. A copy-paste error in a staging script points at live billing and nothing stops it, because the credential was never the boundary. Scoped credentials also make the audit readable: when a record appears that nobody expected, the credential that wrote it names the workflow and its owner. With one shared key you get a log line and an afternoon of guessing.',
          'Put a spend cap on every workflow, measured two ways: per run and per day. Both are enforced in the code path that issues the model call, not in a dashboard someone might glance at. When a run crosses its cap of, say, forty cents, it stops and marks itself failed with a specific reason. When the workflow crosses its daily ceiling, it stops accepting work until a human resets it. I set the per-run cap at roughly ten times the observed median run cost and the daily cap at three to five times a normal day, so caps never fire on legitimate traffic and always fire on a runaway loop.',
          'To see why the cap must be a hard stop rather than an alert, do the arithmetic. A drafting step that reads four thousand tokens and writes eight hundred, on a model priced at three dollars per million input and fifteen per million output, costs about two and a half cents per call. That is nothing. Now drop a deduplication key and let a bug re-draft each of five hundred items forty times: twenty thousand calls, about four hundred eighty dollars, all inside an hour. An alert tells you at nine in the morning. A cap tells the loop at the eightieth dollar.',
          'Gate anything irreversible. The definition I use: if I cannot undo it with a second API call, it goes behind a human gate. Sending an email, charging a card, deleting a record, publishing a post, changing a price, moving money. Deleting a draft is reversible, deleting a customer is not. Writing this list down before launch is most of the design work, because it forces the question of which steps the agent is allowed to finish alone. The list is usually shorter than teams fear.',
          'The gate has to sit before the action and show the payload rather than a summary of it. A reviewer approving a toast that reads six invoices ready to send is not approving anything. Show the recipient, the amount, the exact body, and the diff against what a human sent last time. Give approve, reject, and edit, and have the edit re-enter the workflow at the same step with the corrected value, so the record shows a human changed it. Gates that are slow to review become rubber stamps within two weeks.',
          'An approval that fires after the action is a notification. I have seen this pattern more than once: the workflow sends, then posts to Slack asking for confirmation. By the time anyone reads it, the customer has the email. If the send cannot be held, the design is wrong, not the timing. Move the gate upstream to the point where the payload is complete but nothing external has happened yet, even if that means splitting one call into a prepare step and an execute step. Two steps and a stored payload is a small price for a real checkpoint.',
          'Every write carries an idempotency key derived from the intent, not from the clock. The key hashes the workflow id, the entity id, the action, and a digest of the payload. A retry rebuilds the same key, and the receiving system either returns the original result or rejects the duplicate. Without this, the retry policy from your monitoring layer quietly doubles charges: a payment call that times out at the network layer may well have succeeded on the other side. The client sees a timeout, retries, and the customer pays twice, with two clean log entries.',
          'The same discipline applies to email and to writes into internal tools, where it is easier to skip because nothing charges your card. A second copy of an onboarding email looks like carelessness, and it happened because the first attempt returned a 500 after the message was already queued. Keep the key next to the stored payload so a person can see that attempt two was the duplicate, not a separate intent. A deliberate re-send uses a new key, and that difference is what makes it visible.',
          "Build dry-run mode into every write-capable step and leave it in the code. Dry run assembles the full payload, runs validation, writes the log entry, and calls nothing. The first week of any workflow that touches money or customer communication runs in dry run while a person does the real work by hand, and I diff the agent's intended payload against what the human actually did. Most disagreements are formatting. The few that are not are the reason the week exists, and they are the ones that would have reached a client.",
          'Log every step with its inputs, not just its outcome. For each step I store the input payload, the output, the model and prompt version, the credential identity, the cost, the decision taken, and any guardrail that inspected it. The bar is that I can pull one run id and replay it in a sandbox against frozen inputs and land on the same branch. Without that, every incident is archaeology, and the investigation costs more than the guardrail would have.',
          'Put a timeout on every step and a step ceiling on every run. A step that has not returned in sixty seconds is a failure, not a wait. A run that exceeds forty steps stops and reports, because the design assumed twelve. Any retry-until-valid pattern gets an iteration cap of three, and the third failure is terminal. The failure this prevents looks like nothing: a validator rejects a date format, the agent reformats and retries, the validator rejects again, and two hundred calls later the run is still going and still confident.',
          'Treat a timeout differently from a failure. A step that timed out may have caused a side effect on the other side, so the recovery is not to re-run the workflow from the top. It is to check the target system for the effect using the idempotency key, then decide. Batch recovery is where a small incident becomes a large one, because re-running forty steps to fix step nineteen re-executes the seventeen writes that already worked. The step ceiling is also a design signal: a workflow that needs forty steps is two workflows.',
          'When a guardrail fires, the item goes to a queue for a person. It does not get dropped, and it does not get quietly retried elsewhere. The queue entry carries the payload, the name of the guardrail that fired, the step it fired at, a link to the replay log, and the run id. A human can approve, correct, or reject, and the workflow resumes from the stored payload rather than starting over. Silent drops are the worst outcome available, because the process reports success while the work never happened.',
          'Finally, the kill switch. Each workflow has one flag, checked at the top of every step, that stops all further calls and drains in-flight work into the queue. If I cannot stop an automation in under a minute without redeploying anything, it is not in production, whatever the dashboard claims. That is the rule I hold to: the guardrail set is designed before the happy path, and an automation with no kill switch is a script that happens to be running.',
        ],
        description:
          'Scoped credentials, hard spend caps, pre-action approval gates, idempotency keys, dry runs, and step ceilings: the guardrails an AI agent needs in production.',
        href: '/blogs/agent-guardrails',
        id: 'agent-guardrails',
        publishedAt: '2026-12-02',
        readTime: '7 min read',
        status: 'Live',
        tags: ['agentic workflows', 'least privilege', 'approval gates', 'spend caps'],
        title: 'Guardrails Every Agentic Workflow Needs Before It Touches Real Systems',
      },
      {
        content: [
          'I have taken over workflows where the instructions that drive the whole system lived in a text box inside a vendor dashboard. Someone opened that box three months ago, changed one sentence, and clicked save. There is no diff, no author, no timestamp beyond a vague last edited label, and no record of what the text said before. Every request since then has used the new version. If output quality dropped somewhere in that window, nobody can prove whether the edit caused it. That is not a configuration change in any meaningful sense. It is an untested production change with no audit trail, and it is the most common source of quiet regressions I run into.',
          "The fix starts with where the prompt lives. A prompt that shapes business output belongs in the same repository as the workflow that calls it, in a file with real version history, not in a form field on someone else's server. When the workflow file and the prompt file sit next to each other, a reviewer sees them together in one diff. You can check out an old commit and know exactly what instructions ran against what code. Vendor dashboards can keep holding model access and credentials. They should not hold the thing that decides how your system behaves, because that is the part you need to be able to read, compare, and undo.",
          'Keeping prompts in version control also changes the shape of the work. An edit becomes a branch, a diff, and a pull request instead of a live keystroke. That single structural change removes the worst failure mode I know: the untracked mid-day edit made to fix one bad output, which then breaks four other cases nobody re-checked. Commits carry the reasoning as well. A commit message that reads "narrow the classification instruction to vendor invoices only: three tickets were mislabeled as expense reports" gives the next person reading that file context a dashboard never stores anywhere.',
          'Names and structure matter as much as location. I keep prompts as named template files with an explicit version identifier, something like classify-ticket-v4.txt, and the workflow imports the version it expects. Bare strings pasted inline into nodes are the hardest thing to track, because they fragment across a codebase and change without showing up in a diff of any file a reviewer actually opens. One prompt, one file, one name. If two workflow steps need slightly different instructions, they get two files. Sharing a single prompt between steps that need different behavior is how you end up with instructions that satisfy neither.',
          'Before any prompt change ships, I run it against a fixed set of real input cases. Twenty to forty cases pulled from actual traffic, not invented examples: the messy email with three requests inside it, the invoice in a different currency, the support ticket that is really a refund request. Each case carries expected properties rather than an exact expected string, because a good prompt legitimately varies its wording. Properties look like this: the output names the correct category, it does not invent an order number, it returns valid JSON with the required keys, it declines when the input is out of scope. Properties survive rewording, which exact-match comparisons do not.',
          'The set stays small on purpose. A hundred cases sounds rigorous, but in practice nobody runs it, or people run it and skim, and the suite rots as the business changes and the inputs go stale. Twenty to forty cases that a person can read in ten minutes will actually get read. I add a case every time a real failure reaches production, and I retire cases that no longer represent traffic. Over a year the set becomes a record of every mistake the system has made on real inputs, which is worth more than any synthetic benchmark.',
          'Running the set is mechanical. A script sends each case through the current prompt and model, records the output text, and checks each expected property. The result is pass or fail per case plus the raw output so I can read anything that moved. The whole run takes about as long as making coffee. Before a prompt change ships, the old version and the new version both run. If the new one fails a case the old one passed, that is a regression and it blocks the merge, no matter how much better the new prompt looks on the specific case I was trying to repair.',
          'It looked fine in the dashboard is not evidence, and I have watched it fail the same way more than once. A person pastes in a new instruction, tests two or three inputs they happen to have in mind, sees reasonable output, and saves. Those two or three inputs are exactly the cases the prompt was written for. The failures live in the cases nobody thought to try, and the dashboard gives you no way to try them again systematically the next time. A manual spot check proves the change works on the inputs you already understand, and says nothing about the rest.',
          'Model identifiers get pinned to an exact version string, never a floating alias. Provider aliases that point at whatever is latest are convenient, and they are how a silent behavior change reaches production on a Tuesday when you changed nothing at all. When the alias shifts to a newer model, your prompts still run, they still return text, and the outputs differ in ways nobody announces: a different refusal threshold, less tolerance for malformed input, a renamed JSON key. Nothing in your code changed, so nothing in your process flags it. Pinning makes the model moving forward an event you scheduled rather than one that happened to you.',
          "Treating an upgrade as a migration means it gets a branch, a full run of the evaluation set on the new model, and a comparison against the old model's results on the same cases. Some failures are expected and harmless, some are new. My rule is that any case the old model passed and the new one fails gets read individually before I decide anything. Usually the fix is a prompt adjustment that holds behavior steady, sometimes it is a case that was testing something that no longer matters, and occasionally it is a real capability regression, in which case the upgrade waits. The decision gets written into the commit, not into someone's memory.",
          'Every output the system produces records which prompt version and which model version generated it. That is a small block of metadata written alongside the result: a prompt identifier, the model string, a timestamp, and a hash of the rendered prompt after the variables were substituted. The value shows up months later when someone points at one bad output and asks what happened. Without the record, the investigation is guesswork over logs that usually do not contain the text that was actually sent. With it, I pull the exact instructions and the exact model that produced that output and reproduce it. Reproducing the failure is most of fixing it.',
          'The prompt change and the workflow change get reviewed separately, even when they ship together. They fail differently and they need different scrutiny. A workflow change is a code review: does this handle the empty case, is the retry bounded, does the loop terminate. A prompt change is an evidence review: which cases did you add, what did the evaluation run show, what exactly changed in the instructions and why. Combining them produces one diff with a prose blob on top and logic underneath, and reviewers skim the prose. Two pull requests, or two clearly labeled sections, keep both changes honest and both reviewers awake.',
          "Rollback has to be one step, and it has to be tested before you need it. If the previous prompt version lives in the same repository, rollback is a revert plus a redeploy. I verify that path while everything is working, because discovering during an incident that the pipeline cannot build last month's prompt is a miserable Friday evening. Prompts stay backward compatible with the workflow that calls them for at least one release, so reverting a prompt does not force reverting the code. If a rollback requires three coordinated changes across two systems, you do not have a rollback, you have a plan and a hope.",
          "None of this needs special tooling. A repository, a script that runs twenty cases, a pinned version string, and a metadata field on every output. The infrastructure is small and the discipline is the entire cost. The rule I hold teams to is short: if you cannot name the prompt version and the model that produced yesterday's output, you cannot debug it. You can only guess, rewrite the instructions, and wait to see if the problem comes back. Naming the versions is what turns a mystifying system into one you can actually reason about, argue with, and improve.",
        ],
        description:
          'Version-control prompts, pin exact model versions, and re-run a fixed evaluation set before every change so a silent regression stays traceable to its cause.',
        href: '/blogs/prompt-versioning',
        id: 'prompt-versioning',
        publishedAt: '2026-12-02',
        readTime: '7 min read',
        status: 'Live',
        tags: ['prompt versioning', 'ai workflows', 'model evaluation', 'change management'],
        title: 'Prompt Versioning and Evaluation: Running AI Configuration Like Code',
      },
    ],
    id: 'implementation',
    title: 'Implementation',
  },
  {
    description:
      'Clear, practical breakdowns of essential AI concepts — from tokens and temperature to agentic AI and multimodal models. Each post is paired with a video explanation.',
    entries: [
      {
        content: [
          'When you interact with an AI chatbot, you are talking to a system trained on historical data — everything it knows was learned from a fixed dataset up to a certain cutoff date. That is what makes it an AI: it can reason, generate text, and answer questions, but it cannot act on live information unless given the tools to do so.',
          'An AI agent, by contrast, has access to tools. A tool might be a web search function, an API call to your email, or a connection to a spreadsheet application. When you ask an agent "what is the current time in Hong Kong?" it recognises that it needs real-time data, calls a search tool, retrieves the answer, and returns it to you. The same AI without tools would simply tell you it cannot access live information.',
          'A workflow is a sequence of connected steps — some involving AI agents, some using plain integrations. For example, a YouTube content workflow might check for new uploads daily, send the video to an AI agent that analyses its content, generate metadata and tags, and then update the video description automatically. Workflows like these combine AI with traditional process automation (tools like n8n or Langflow) to complete multi-step tasks without manual intervention.',
          'Tokens are how AI models count and charge for text. A token is roughly a word or sub-word. When you send a prompt, the model converts it into tokens, processes them, and generates a response — also measured in tokens. Pricing is typically per million tokens. DeepSeek, for instance, charges $0.26 per million input tokens and $0.38 per million output tokens. Understanding tokens helps you estimate costs and optimise your prompts.',
        ],
        description:
          'AI vs agents vs workflows explained simply. Understand the difference between AI, AI agents with tool calling, and automated workflows. Plus tokens explained and how AI pricing works.',
        href: '/blogs/ai-vs-agents-vs-workflows-tokens',
        id: 'ai-vs-agents-vs-workflows-tokens',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['ai agents', 'workflow design', 'llm costs'],
        title: 'AI vs. Agents vs. Workflows | Tokens & Automation Explained',
        uploadDate: '2026-03-25T00:00:00+08:00',
        youtubeId: 'Vw_ilJWdzK8',
      },
      {
        content: [
          "Temperature is a setting that controls how creative an AI model's responses are. It ranges from 0 to 1 (and sometimes beyond). A low temperature (near 0) produces predictable, conservative answers — the model picks the most likely word every time. A high temperature (near 1) introduces variation, making the output more creative and less repetitive. If you want factual, consistent results, keep temperature low. If you want varied, imaginative responses, turn it up.",
          'Context refers to the additional information you feed an AI model so it can generate a relevant response. Models have a fixed context window — the maximum amount of text they can process at once. DeepSeek has roughly 164,000 tokens of context. Grok has around 2 million. Staying within this limit is crucial; exceeding it often leads to hallucinations where the model fabricates information with unwarranted confidence.',
          'Hallucination happens when an AI produces an answer that sounds correct but is completely wrong. This occurs most often when the context window is exceeded, the question is poorly framed, or the model lacks the data to answer accurately. The danger is that the response looks convincing — making it easy for users to trust incorrect information.',
          'Tool calling (or function calling) is what transforms a basic AI into an agent. When a user asks a question that requires live data — "what time is it in Hong Kong?" — the AI checks whether it has tools available. If it has a search tool, it calls it, retrieves the data, and returns the answer. If no tools are available, the AI relies solely on its training data, which is often outdated. Tool calling is the mechanism that lets AI perform actions, query APIs, and interact with external systems.',
        ],
        description:
          'AI terms explained simply — what temperature does, why context windows matter, how hallucination happens, and how tool calling creates AI agents. Perfect for beginners learning AI concepts.',
        href: '/blogs/ai-terms-temperature-context-tool-calling',
        id: 'ai-terms-temperature-context-tool-calling',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['llm parameters', 'temperature', 'context window', 'tool calling'],
        title: 'AI Terms Explained | Temperature, Context & Tool Calling',
        uploadDate: '2026-04-01T00:00:00+08:00',
        youtubeId: 'd4j2OTJdO94',
      },
      {
        content: [
          'AI, in its simplest form, works on historical data. It is trained on a fixed dataset and cannot access real-time information or perform actions on its own. When you ask a plain AI "what time is it in Hong Kong?" it will either guess based on old data or admit it does not know. This limitation is by design — AI models are stateless learners, not executors.',
          'AI agents are AI models equipped with tools. These tools give them the ability to search the internet, call APIs, access databases, or interact with applications. When an agent receives a query that requires live information, it decides which tool to use, executes the call, and returns the result. The key distinction is action: AI understands, agents act.',
          'Agentic AI goes one step further. It is an autonomous system that can break down a complex task into smaller sub-tasks, spawn sub-agents to complete each piece, review the results, iterate, and deliver a final output with minimal human intervention. Tools like Manus AI exemplify this — they can analyse a website, generate logo concepts, justify design choices, and present multiple options without being walked through each step.',
          'The spectrum is clear: AI answers questions, agents perform actions using tools, and agentic AI orchestrates entire workflows autonomously. Most modern AI tools are moving toward the agentic end of this spectrum — reducing the need for human hand-holding and letting the system plan, execute, and refine its own work.',
        ],
        description:
          'AI vs AI agents vs agentic AI explained. Understand the three tiers: plain AI (knowledge without action), AI agents with tools, and autonomous agentic AI that orchestrates entire workflows.',
        href: '/blogs/ai-agents-vs-agentic-ai',
        id: 'ai-agents-vs-agentic-ai',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['ai agents', 'agentic ai', 'automation types'],
        title: 'AI vs. AI Agents vs. Agentic AI: Understanding the Differences',
        uploadDate: '2026-04-21T00:00:00+08:00',
        youtubeId: '_HY4496idyk',
      },
      {
        content: [
          "A model's parameter count — measured in billions (B) — determines its capacity. A 27B parameter model can store more knowledge and handle more complex tasks than a 7B model, but it also requires significantly more memory and processing power. Models with higher parameters generally perform better on benchmarks, but they are impractical to run on consumer hardware. For local use, models in the 7B to 24B range are viable; anything beyond requires a server-grade GPU with substantial VRAM.",
          'Multimodal models can process more than just text. Some accept images as input (for analysis, captioning, or reasoning), while others can work with audio, video, or even generate images. When choosing a model, check what input types it supports — if your application needs to analyse screenshots or process audio files, a text-only model like DeepSeek will not work. Qwen, for example, supports both text and image input.',
          'Context size refers to the maximum amount of text a model can process in a single session. DeepSeek offers around 1 million tokens of context, while smaller models may cap at 128K or 256K. A larger context window allows you to feed in entire documents, long conversation histories, or comprehensive instructions before the model starts to lose information. Exceeding the context size often triggers hallucinations — the model starts guessing because it has forgotten the earlier parts of the input.',
          'Not all models support tool calling (or function calling). If you plan to build an AI agent that interacts with APIs, databases, or external services, make sure the model you choose explicitly supports tool calling. This is often listed alongside other model capabilities like context size and supported input types. Tool calling is what turns a static AI model into a dynamic, action-oriented agent.',
        ],
        description:
          'AI models explained: what parameters mean, how multimodal models work with images and audio, why context size matters, and how to choose the right model for your task. Beginner-friendly guide.',
        href: '/blogs/ai-models-parameters-multimodal-context',
        id: 'ai-models-parameters-multimodal-context',
        publishedAt: '2026-11-30',
        readTime: '2 min read',
        status: 'Live',
        tags: ['ai models', 'parameters', 'multimodal', 'context window'],
        title: 'AI Models Explained: Parameters, Multimodal & Context Size',
        uploadDate: '2026-04-28T00:00:00+08:00',
        youtubeId: 'zEBPv_KT6js',
      },
      {
        content: [
          'The fundamental problem in AI has always been the gap between human meaning and machine numbers. When I say the word "dog," you immediately understand what a dog is — you know a puppy is a baby dog, a cat is a related animal, and a television has nothing to do with any of it. A computer, on the other hand, sees every word as a random label. Just ones and zeros. No understanding. No relationships. This is where vector embeddings come in.',
          'A vector embedding is simply a list of numbers — a long row of coordinates that represents something. A word, a sentence, an image, any piece of data. The embedding for "dog" might look something like [0.12, -0.84, 0.53, 0.97, -0.31, ...] — sometimes hundreds of numbers long. You can think of these numbers as coordinates on a map, just like latitude and longitude. And the beautiful part is: similar things end up close together. If you plot the embeddings of words, you will see "dog," "puppy," and "hound" all clustered in one region. "Cat" is nearby because they are both animals. But "TV" and "phone"? Those are way over on the other side of the map — the electronics neighbourhood. Similar things have similar coordinates.',
          'This is where embeddings get truly remarkable. Because they are just numbers, you can do math with meaning. There is a famous example: take the vector for "King," subtract the vector for "Man," add the vector for "Woman." What do you get? The vector for "Queen." The computer never learned a dictionary. Nobody told it that a king is the male ruler of a kingdom and a queen is the female ruler. It figured out that relationship purely by reading patterns in text. King minus Man plus Woman equals Queen. This works for all kinds of relationships: Paris minus France plus Italy equals Rome. Running minus run plus swim equals swimming. The model learned these patterns from billions of sentences without anyone writing a single rule.',
          'How are these embeddings actually created? It is surprisingly simple. You take a massive amount of text — billions of sentences — and train a model with a single rule: words that appear in similar contexts should have similar embeddings. Imagine a window sliding across a sentence: "The cat sat on the mat." The model looks at pairs of words that appear near each other — "the" and "cat," "cat" and "sat," "sat" and "on" — and it slowly learns that "cat" and "mat" share a context. Do this ten billion times across every type of text you can find — books, articles, the entire internet — and the model builds a map of meaning. No dictionary. No grammar rules. Just patterns from data.',
          'So why should you actually care about vector embeddings? Because they are running behind the scenes in almost every AI tool you use today. First, semantic search: when you type "cheap hotels near the beach" and the search engine finds results that match what you meant, not just the exact keywords you typed — that is embeddings. Second, RAG (Retrieval-Augmented Generation): when you ask ChatGPT a question, it converts your query to an embedding, looks up relevant facts by meaning, and then generates an answer based on what it found. Third, recommendations: Netflix, Amazon, Spotify, YouTube — every recommendation engine uses embeddings to find things that are similar to what you already like. Search, AI assistants, recommendations — embeddings are the invisible engine behind all of them.',
          'Embeddings are the bridge between human meaning and machine numbers. Simple numbers. Simple idea. And it powers everything. If you want to understand why modern AI actually understands intent rather than just matching keywords, embeddings are the answer.',
        ],
        description:
          'Vector embeddings explained simply — what they are, how they turn words into coordinates on a map, the mind-blowing "King − Man + Woman = Queen" analogy, how they are created, and why they power semantic search, ChatGPT\'s memory, and Netflix recommendations.',
        href: '/blogs/vector-embeddings-explained',
        id: 'vector-embeddings-explained',
        publishedAt: '2026-11-30',
        readTime: '3 min read',
        status: 'Live',
        tags: ['vector embeddings', 'semantic search', 'retrieval'],
        title: 'Vector Embeddings Explained Simply | AI Terms #5',
        uploadDate: '2026-06-04T00:00:00+08:00',
        youtubeId: 'zZwhT8GYj28',
      },
    ],
    id: 'ai-terms',
    title: 'AI Terms',
  },
];
