PRODUCT SPECIFICATION
Global Film Collaboration,
Revenue Share, and Discovery Platform
A premium worldwide platform for creating productions, staffing cast and crew, structuring transparent participation deals, and building lasting credits, reputation, and discovery.
Document type Foundational product and technical specification
Working scope Web-first React application with marketplace, deal room, project workspace, title pages, and community discovery
Market Worldwide across film, series, shorts, documentaries, branded video, music video, digital series, animation, and creator-led productions
Audience Founders, designers, product managers, engineering teams, investors, and legal/compliance advisors
Version v1.0
Prepared 30 March 2026

Positioning
This app is a separate global product, not an Africa-only extension of Afrantique. Its value is the combination of premium project staffing, transparent deal logic, verified credits, and IMDb/Letterboxd-style discovery layered on top of real production workflows.

Executive summary
The platform operates as a premium collaboration network for film, television, and video production. Writers, producers, showrunners, directors, and studios create projects, define the roles they need, upload decks and supporting material, and structure compensation terms. Actors, editors, cinematographers, sound teams, designers, animators, composers, and other specialists apply with reels, CVs, portfolios, and verified credits.
Unlike a generic freelancer marketplace, the platform keeps the entire production journey connected: sourcing talent, interviewing, issuing offers, managing team rosters, tracking milestones, locking credits, recording revenue, and distributing participation according to a structured waterfall. Once a project is released, it becomes part of a public discovery layer with canonical title pages, reviews, lists, ratings, and contributor filmographies.
The commercial model centers on subscription revenue, premium discovery and verification, and a platform participation fee applied to monetized projects. The product should support revenue share as a first-class deal model, while also supporting fixed-fee, deferred-fee, and hybrid structures to stay commercially flexible and legally safer across jurisdictions.



1. Product vision and strategic positioning
   1.1 Product vision
   Build the premium global platform where creative professionals form teams to make films, series, and video projects, while preserving the long-term value of those projects through credits, discovery, community, and earnings transparency.
   1.2 Core positioning
   ⦁ Premium, not mass-market: the product should feel selective, credible, and professional.
   ⦁ Worldwide, not region-limited: any genre, language, market, or production scale can participate.
   ⦁ Production-first, not jobs-board-first: the app supports real team assembly and execution.
   ⦁ Credit and reputation as durable assets: a user's history should compound over time.
   ⦁ Discovery-led differentiation: title pages, lists, reviews, ratings, journals, and filmographies make the ecosystem sticky.
   1.3 What the product is
   ⦁ A project marketplace for open production roles
   ⦁ A talent network with reels, portfolios, and verified credits
   ⦁ A deal room for fixed-fee, deferred, revenue-share, or hybrid offers
   ⦁ A production workspace for staffing, milestones, files, and role management
   ⦁ A public discovery and reputation layer for released projects
   1.4 What the product is not
   ⦁ A generic hourly freelance marketplace
   ⦁ A low-trust classifieds board
   ⦁ A streaming-only service
   ⦁ A platform that assumes every participant must work only for speculative upside
   ⦁ A platform that allows vague back-room deal tracking with no structured logic
   1.5 Product thesis
   Why this can win
   The moat is not simply access to jobs. The moat is the combination of verified identity, transparent project economics, durable credits, premium discovery, and network effects between creators, talent, and audiences.

1.6 Name direction
The final name can be chosen later. For this spec, use a neutral working label such as StudioLedger, ReelForge, or FrameCircle. The implementation should avoid hard-coding a public brand name into system architecture. 2. Business model and commercial logic
2.1 Subscription structure
Plan Primary user Billing model Core value
Talent plan Actors, editors, cinematographers, composers, designers, VFX artists, animators, crew, and specialists Monthly Profile, reel uploads, applications, saved searches, credits, and dashboard
Creator plan Writers, producers, directors, showrunners, project drivers Higher monthly Create projects, publish roles, manage applicants, offers, workspace, and deal rules
Studio plan Production companies and multi-project teams Seat-based or annual Multi-project management, team seats, branded pages, and reporting
Premium visibility add-ons Any verified participant Optional Featured placement, extra portfolio surfaces, verified badges, and spotlight modules

2.2 Platform participation fee
The founder requirement is that the platform owner receives 1% of every monetized project. In implementation, this must be structured precisely. The system cannot store this as vague free text; it must define whether the fee is based on gross receipts, adjusted gross, or distributable pool after approved deductions and recoupment.
2.3 Additional revenue levers
⦁ Verification fees for professionals, companies, and projects
⦁ Featured project and talent placement
⦁ Deal room and contract management add-ons
⦁ Escrow and payout service fees where supported
⦁ Enterprise / studio annual plans
⦁ Advanced analytics and reporting tiers
2.4 Guiding commercial principles
⦁ Do not rely exclusively on rev-share economics for platform revenue.
⦁ Protect trust by making all fee logic explicit before contributors accept an offer.
⦁ Treat visibility products as premium editorial surfaces, not spammy ads.
⦁ Price creator and studio plans above talent plans because they unlock project creation and pipeline management. 3. Legal, compliance, and compensation framing
3.1 Core principle
The platform should support profit participation and revenue share, but it should not hard-code a single universal rule that everybody works unpaid until monetization arrives. Different jurisdictions handle worker classification, minimum compensation, performer protections, contracting, and tax obligations differently.
3.2 Compensation modes to support
⦁ Fixed fee
⦁ Hourly or day rate
⦁ Deferred fee
⦁ Revenue share
⦁ Net profit participation
⦁ Hybrid deal combining fixed fee and upside
3.3 Required legal product controls
⦁ Structured deal terms rather than free-form promises
⦁ Jurisdiction field and governing-law metadata at project level
⦁ Participant acceptance logs and timestamped offer snapshots
⦁ Definitions for revenue, deductions, recoupment, and payout timing
⦁ Dispute workflow for credits, money, and contribution scope
⦁ Clear disclaimers that platform tooling does not replace legal advice
Implementation note
The platform should expose rev-share as a premium and aspirational upside model, not market itself as unpaid labor. Trust, transparency, and enforceable structure are essential to attract serious professionals.

4. User roles and role taxonomy
   4.1 Core account types
   Guest Browse public projects, title pages, talent profiles, reviews, and lists
   Talent Build profile, upload reel/CV, apply to roles, manage offers, track credits and earnings
   Creator Create projects, define roles, manage applicants, issue offers, and run workspaces
   Studio Operate multiple productions with teams, branded presence, approvals, and reporting
   Moderator Review flagged content, abuse reports, impersonation claims, and disputes
   Admin Manage platform settings, verification, curation, finance rules, and audit workflows

4.2 Role taxonomy library
Ship with a structured role library so projects can define staffing needs consistently, analytics remain usable, and search quality stays high.
Development Writer, Screenwriter, Story Editor, Script Consultant, Researcher, Showrunner
Production leadership Producer, Executive Producer, Co-Producer, Line Producer, Production Manager, UPM
Direction Director, 1st AD, 2nd AD, Script Supervisor
Camera Director of Photography, Camera Operator, 1st AC, 2nd AC, DIT, Drone Operator, Stills Photographer
Lighting and grip Gaffer, Best Boy Electric, Key Grip, Grip, Best Boy Grip
Sound Production Sound Mixer, Boom Operator, Sound Designer, ADR Supervisor, Foley Artist, Re-recording Mixer, Composer
Art department Production Designer, Art Director, Set Designer, Set Decorator, Prop Master
Wardrobe and styling Costume Designer, Wardrobe Supervisor, Makeup Artist, Hair Stylist, SFX Makeup Artist
Cast and performance Lead Actor, Supporting Actor, Background Actor, Voice Actor, Presenter, Dancer, Stunt Performer, Stunt Coordinator
Post production Editor, Assistant Editor, Colorist, Online Editor, VFX Supervisor, VFX Artist, Motion Graphics Artist, Animator, Subtitle Editor
Marketing and release Poster Designer, Trailer Editor, Unit Publicist, Social Producer, Festival Strategist, Distribution Coordinator

5. Core product pillars
   Project marketplace Curated feed of productions with open roles, budgets, timelines, compensation models, and application deadlines.
   Talent network Searchable directory of professionals with reels, CVs, portfolios, credits, skills, availability, and verification.
   Deal room Structured offers, compensation terms, waterfall rules, signatures, acceptance history, and payout statements.
   Production workspace Team roster, role assignments, milestones, file vault, interview notes, task progress, and credits lock.
   Discovery and reputation Canonical title pages, person pages, reviews, lists, ratings, journals, release notes, and contributor filmographies.
   Earnings transparency Projected payouts, realized earnings, period statements, fee deductions, and project-by-project history.

6. Core user flows
   6.1 Creator launches a project
7. Creator chooses project type and fills in title, format, stage, synopsis, language, target market, budget band, and timeline.
8. Creator uploads deck, treatment, script sample, lookbook, moodboard, or proof-of-concept assets.
9. Creator defines role openings, experience requirements, compensation logic, and application deadlines.
10. Creator publishes the project to the marketplace or shares it privately with invitees.
    6.2 Talent applies to a role
11. Talent browses or searches by role, format, genre, language, market, budget, compensation mode, and location.
12. Talent reviews the project brief and available supporting material.
13. Talent submits application with cover note, CV, showreel, portfolio links, and optionally a custom audition or sample.
14. Application enters the project pipeline for review, shortlist, rejection, or interview.
    6.3 Interview to offer flow
15. Creator or studio reviews applications in a Kanban-style pipeline.
16. Candidates are shortlisted and invited to interview.
17. The hiring team compares reels, prior credits, verification status, and references.
18. A structured role offer is issued with compensation, participation terms, and contribution scope.
    6.4 Acceptance to active production
19. Talent receives offer and sees a locked summary of terms.
20. Once accepted, the talent is added to the project roster and permissions update automatically.
21. The workspace activates milestones, communication channels, deliverables, and credit templates for the role.
    6.5 Release and long-tail discovery
22. A completed project can be marked released or in-release pipeline.
23. A canonical title page is generated from verified project metadata.
24. Credits are confirmed, person pages update, and the title enters the review, list, and discovery ecosystem.
25. Revenue statements can be imported or entered, after which the participation engine calculates payouts and dashboards update.
26. Feature specification by product surface
    7.1 Public marketplace surfaces
    ⦁ Home page with premium editorial presentation
    ⦁ Browse projects
    ⦁ Browse talent
    ⦁ Browse titles
    ⦁ Search with advanced filters
    ⦁ Public project details page
    ⦁ Public person / contributor profile
    ⦁ Canonical title page
    ⦁ Reviews, ratings, and lists
    7.2 Authenticated talent features
    ⦁ Profile builder with CV, portfolio, reel gallery, skill tags, and availability
    ⦁ Saved searches and saved projects
    ⦁ Applications dashboard
    ⦁ Interview tracker
    ⦁ Offer inbox
    ⦁ Credits timeline
    ⦁ Earnings dashboard
    ⦁ Notifications and messaging
    7.3 Creator and studio features
    ⦁ Project creation wizard
    ⦁ Role builder and template reuse
    ⦁ Applicant pipeline and shortlist tools
    ⦁ Interview scheduling and notes
    ⦁ Offer composer
    ⦁ Workspace for milestones, files, team, and approvals
    ⦁ Split editor and participation waterfall configuration
    ⦁ Reporting for project status, costs, and signed contributors
    7.4 Community and differentiation features
    ⦁ Ratings and long-form reviews for released projects
    ⦁ User lists such as genre collections, rising editors, or best indie sci-fi shorts
    ⦁ Follow system for creators and professionals
    ⦁ Project journals covering development, casting, production, and post
    ⦁ Editorial spotlights and staff picks
    ⦁ Verified credits on person pages
27. Revenue share and participation engine
    8.1 Engine objectives
    The participation engine must make deal logic explicit, structured, and auditable. It is not enough to store text such as 'producer gets 30% and editor gets 10%'. The system must know what pool those percentages apply to, when they vest, and which deductions occur before distribution.
    8.2 Compensation entities
    Project compensation mode Overall project default such as fixed-fee, rev-share, hybrid, or custom mix
    Role compensation type Terms specific to a role opening or accepted offer
    Revenue sources Streaming revenue, licensing, rentals, brand work, ad revenue, distribution receipts, sponsorships
    Approved deductions Processor fees, distributor fees, approved recoupable costs, taxes where applicable
    Recoupment order The rule that determines what gets paid back before participant sharing begins
    Participant pool The amount or percentage distributed to contributors after fee and recoupment rules

8.3 Example waterfall logic

1. Gross receipts enter the project ledger.
2. External pass-through costs and approved deductions are removed according to policy.
3. Recoupable costs are repaid in the configured order.
4. The platform participation fee is applied according to the chosen basis.
5. The remaining distributable pool is allocated across contributor shares.
6. Project dashboards update projected, due, paid, and disputed amounts.
   8.4 Mandatory implementation rules
   ⦁ No free-text-only split definitions for live deals
   ⦁ Versioned snapshots of every accepted compensation arrangement
   ⦁ Support for percentage caps, vesting dates, and milestone conditions
   ⦁ Full statement history by project and participant
   ⦁ Dispute flagging and adjustment entries without deleting historic records
7.NA
9. Core components and modules
   Marketplace ProjectCard, RoleCard, TalentCard, CompensationBadge, VerificationBadge, FilterDrawer
   Talent ReelGallery, CVViewer, CreditTimeline, SkillTagList, AvailabilityPanel, TestimonialStack
   Deal room OfferComposer, SplitEditor, WaterfallBuilder, ContractSummary, StatementTable, PayoutCard
   Workspace RosterBoard, MilestoneBoard, FileVault, InterviewScheduler, CreditsEditor, ReleaseChecklist
   Discovery TitleHero, RatingWidget, ReviewComposer, ReviewCard, ListBuilder, ActivityFeed
   Admin VerificationQueue, ModerationQueue, FinanceRulesEditor, SpotlightManager, AuditPanel

10. Data model overview
    A production-grade implementation should be normalized further, but the following entities form the core of the platform model.
    User Identity, account tier, verification status, locale, and system access
    TalentProfile Skills, departments, reel links, CV, availability, and public portfolio
    Project Title, format, synopsis, stage, budget band, scope, language, market, and visibility
    ProjectRole Openings, requirements, compensation type, deadline, and role metadata
    Application Submission package, cover note, attachments, status, and interview state
    Offer Accepted role terms, compensation snapshot, and contract status
    ProjectWorkspace Milestones, file groups, roster, status, and release readiness
    RevenueWaterfall Deductions, recoupment, pools, fee basis, and payout rules
    ContributorShare User-level participation percentages or defined share units
    RevenueStatement Period receipts, deductions, recoupment, distributable pool, and payout outputs
    Credit Verified production credits and ordering
    Title Public discovery entity created from a released project
    Review / Rating / List Community and discovery layer objects

11. API surface
    13.1 API domains
    Auth Register, sign in, refresh session, password reset, social login
    Profiles Read and update user profiles, talent fields, verification state
    Projects Create, edit, publish, archive, and read projects
    Roles and applications List openings, apply, shortlist, reject, interview, and offer
    Deal room Create offers, accept terms, sign snapshots, manage waterfall definitions
    Workspace Milestones, file references, roster updates, project activity
    Finance Revenue statements, deductions, recoupment, payout calculations, exports
    Discovery Titles, reviews, ratings, lists, feeds, and follow graph
    Admin Verification, moderation, curation, configuration, and audit

13.2 Integration
⦁ File storage for decks, scripts, CVs, contracts, and showreels
⦁ Video hosting or embed strategy for reels and trailer assets
⦁ Payments and billing provider for subscriptions
⦁ Optional payouts or escrow provider for later phases
⦁ Email and notification services
⦁ Search indexing service for projects, people, and titles 14. Trust, moderation, and verification
⦁ Identity verification for professionals and project owners
⦁ Studio and company verification
⦁ Project authenticity checks for suspicious listings
⦁ Abuse, spam, impersonation, and scam reporting
⦁ Credit dispute workflow
⦁ Restricted messaging and blocking tools
⦁ Audit logs for deals, verification, and moderation actions
⦁ Fraud signals for repeat non-payment or fake-project behavior 15. MVP scope and phased rollout
15.1 MVP must include
⦁ Authentication and account tiers
⦁ Talent profiles with reels and CVs
⦁ Project creation and role posting
⦁ Application pipeline and interviews
⦁ Offer acceptance flow
⦁ Basic split and waterfall configuration
⦁ Project dashboard and workspace
⦁ Credits and title page generation
⦁ Ratings, reviews, and lists for released projects
⦁ Admin moderation and verification basics
15.2 Post-MVP priorities
⦁ Escrow and payout automation
⦁ Distributor or streaming revenue imports
⦁ Advanced reputation scoring
⦁ Studio-wide analytics and benchmarking
⦁ Mobile applications
⦁ Festival and distributor integrations
⦁ Tax documents and region-aware finance exports
15.3 Rollout phases
Phase 1 Premium marketplace, profiles, project creation, roles, and applications
Phase 2 Deal room, structured rev-share logic, contracts, and dashboards
Phase 3 Title pages, community reviews, lists, and verified credit graph
Phase 4 Revenue statements, payout workflows, and deeper finance controls
Phase 5 Ecosystem integrations, studios, festivals, distribution, and mobile expansion

16. Success metrics
    Acquisition Profile sign-ups, creator conversions, studio leads, CAC by plan
    Marketplace health Projects posted, roles filled, application-to-offer rate, offer acceptance rate
    Engagement Weekly active users, saved searches, repeat applications, workspace engagement
    Trust Verification completion, dispute rate, moderation turnaround time, scam incident rate
    Revenue MRR, creator plan conversion, add-on uptake, platform fee participation
    Discovery Reviews per released title, list creation, title-page visits, profile follows

17. Final recommendation
    This platform should be built as a premium global production operating system with two tightly connected halves.
    ⦁ Half one is Studio and Collaboration: projects, staffing, offers, workspaces, compensation, and earnings.
    ⦁ Half two is Discovery and Reputation: title pages, person pages, reviews, lists, filmographies, and cultural visibility.
    The second half is what elevates the first half above a normal marketplace. Every completed project becomes a reputation asset. Every verified contribution compounds a user's credibility. Every release strengthens the discovery graph and improves future hiring, partnership, and monetization outcomes.
    Foundational principle
    Do not design the app around vague speculative promises. Design it around premium trust, transparent deals, verified credits, and durable creative reputation.

18. Open product decisions and immediate next steps
    18.1 Decisions to lock before design and build
    ⦁ Which legal jurisdictions and contract templates will be supported in launch markets.
    ⦁ Exact definition of the platform's 1% participation basis.
    ⦁ Whether public discovery pages should include unreleased in-development projects or only released titles.
    ⦁ How verification tiers will work for talent, projects, studios, and credits.
    ⦁ What evidence is required to verify a credit or resolve a dispute.
    ⦁ Whether the first launch includes direct messaging, or keeps communication routed through project workflow tools.
    18.2 Immediate next deliverables
    UX package Wireframes for home, browse projects, talent profile, project page, role application, creator dashboard, deal room, workspace, title page, and earnings dashboard.
    Data package Normalized database schema, entity relationships, migrations, and event model for finance and credits.
    API package Endpoint contract, auth model, permissions matrix, request and response examples, and error handling.
    Commercial package Pricing model, verification strategy, payout model, escrow roadmap, and policy documents.
    Compliance package Terms, privacy, contributor agreement patterns, dispute policy, and jurisdiction notes.