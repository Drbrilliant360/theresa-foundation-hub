# Theresa Foundation Hub

## Backend (Neon Postgres)

The app stores everything in a Neon Postgres database and signs users in with
its own email/password accounts (cookie sessions kept in the `sessions` table).

1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to your Neon connection string.
2. `npm run db:migrate` creates the tables and seed content (safe to re-run).
3. `npm run dev` starts the site on http://localhost:8080.

In production, set `DATABASE_URL` as a secret on the host (Vercel, Cloudflare or Lovable).
Optionally set `SITE_URL` to the public address of the site.

- `db/migrations/` — SQL schema and seed data, applied in filename order.
- `src/server/` — server-only database connection and authentication.
- `src/lib/api/` — server functions the pages call; all access rules live here.

### Administrators

Nobody is an administrator by default. Register an account on the site, then
give it the admin role from your machine:

```sh
npm run admin:grant -- person@example.org
```

After that, administrators can grant or revoke the role for others in Admin → Users.

### Security

- Passwords are hashed (PBKDF2-SHA256) and sessions are HTTP-only cookies; only a hash of each session token is stored.
- Sign-in, sign-up and the public forms are rate limited per network address (`rate_limits` table).
- Production responses carry a content security policy and related headers (`src/start.ts`).
- Server functions only return messages written for visitors; unexpected errors are logged on the server.
- There is no password reset yet, because the site does not send email.

### Donations are requests

The site takes no payment. A visitor submits their name, email, phone and the
amount they would like to give; it is saved as a `pending` donation, shown in
the admin panel under Donations for the team to follow up. The admin marks it
`completed` once received.

The email alert to the admin is written but switched off until the foundation
has a domain verified in Resend. To turn it on, follow the steps in the comment
on `notifyAdmin()` in `src/lib/api/public.functions.ts`. `npm run email:test`
still sends a sample of the notification to `ADMIN_NOTIFY_EMAIL`.

## Original planning notes

The outline below is the early plan for the project, kept for reference. It does
not describe the current code: the real pages are in `src/routes` and the shared
components in `src/components/site`.

src/

│

├── components/

│   │

│   ├── layout/

│   │   ├── Navbar

│   │   ├── Footer

│   │   ├── MobileMenu

│   │   └── PageContainer

│   │

│   ├── home/

│   │   ├── HeroSection

│   │   ├── ImpactStats

│   │   ├── AboutPreview

│   │   ├── CampaignGrid

│   │   ├── ImpactSection

│   │   ├── TestimonialSection

│   │   ├── FAQSection

│   │   └── DonationCTA

│   │

│   ├── donation/

│   │   ├── DonationForm

│   │   ├── DonorInformation

│   │   ├── DonationAmount

│   │   ├── CampaignSelector

│   │   ├── TshirtSelector

│   │   ├── SizeSelector

│   │   ├── DonationSummary

│   │   ├── PaymentSelector

│   │   ├── PaymentStatus

│   │   └── DonationSuccess

│   │

│   ├── tshirts/

│   │   ├── TshirtGrid

│   │   ├── TshirtCard

│   │   ├── TshirtPreview

│   │   └── SizeSelector

│   │

│   ├── dashboard/

│   │   ├── Sidebar

│   │   ├── DashboardHeader

│   │   ├── StatsCards

│   │   ├── DonationTable

│   │   ├── DonationDetails

│   │   ├── Receipt

│   │   ├── TshirtOrders

│   │   └── Profile

│   │

│   └── admin/

│       ├── AdminSidebar

│       ├── AdminHeader

│       ├── DashboardOverview

│       ├── DonationManagement

│       ├── DonorManagement

│       ├── CampaignManagement

│       ├── TshirtManagement

│       ├── InventoryManagement

│       ├── PaymentManagement

│       ├── Reports

│       └── Settings

│

├── pages/

│   ├── Home

│   ├── About

│   ├── Campaigns

│   ├── CampaignDetails

│   ├── Donate

│   ├── Tshirts

│   ├── Login

│   ├── Register

│   ├── UserDashboard

│   └── AdminDashboard

│

├── services/

│   ├── authService

│   ├── donationService

│   ├── campaignService

│   ├── paymentService

│   ├── tshirtService

│   └── notificationService

│

├── hooks/

│   ├── useAuth

│   ├── useDonations

│   ├── useCampaigns

│   └── useTshirts

│

├── types/

│   ├── user.ts

│   ├── donation.ts

│   ├── campaign.ts

│   ├── tshirt.ts

│   └── payment.ts

│

└── utils/

    ├── validation

    ├── currency

    └── formatting Google Stitch Prompt – Theresa Foundation Donation Platform (Complete UI Design)

Design a modern, premium, trustworthy, and highly professional donation platform called Theresa Foundation.

The platform should look comparable to world-class nonprofit and fundraising platforms such as Charity: Water, UNICEF, Red Cross, GoFundMe, GlobalGiving, and Save The Children.

The visual style should communicate:

Trust

Transparency

Hope

Community Impact

Professionalism

Modern Technology

Donor Confidence

Use a clean, modern UI with:

Soft rounded corners (12–16px)

Premium card layouts

Clean typography

Responsive mobile-first design

Accessible contrast ratios

Elegant animations

Large donation call-to-action buttons

Impact-focused storytelling sections

Modern dashboard analytics

Professional nonprofit branding

Color Palette:

Primary:

Deep Blue (#1E3A8A)

Secondary:

Emerald Green (#10B981)

Accent:

Gold (#F59E0B)

Background:

White (#FFFFFF)

Light Gray (#F8FAFC)

Text:

Dark Slate (#0F172A)

Typography:

Inter

Poppins

Modern Sans Serif

Create BOTH:

Public Donation Website

Donor Dashboard

Admin Dashboard

The design must include realistic UI components, cards, charts, forms, tables, modals, notifications, and analytics.

PUBLIC WEBSITE

Create a stunning landing page for Theresa Foundation.

NAVIGATION BAR

Logo:
Theresa Foundation

Menu:

Home

About

Campaigns

Impact

T-Shirts

Contact

Right Side:

Login

Register

Donate Now Button

Sticky navigation on scroll.

HERO SECTION

Large full-width hero section.

Headline:

"Together We Can Change Lives"

Subheadline:

"Your donation helps provide education, healthcare, community support, and opportunities for those who need it most."

Buttons:

Donate Now

Learn More

Include:

Happy beneficiaries

Charity imagery

Donation progress widget

Floating impact statistics

Modern nonprofit illustrations

Show live statistics:

Total Raised

Total Donors

Active Campaigns

Lives Impacted

IMPACT SECTION

Beautiful statistics cards.

Display:

TZS Raised

Donors

Volunteers

Campaigns

Beneficiaries

Use animated counters.

ABOUT SECTION

Two-column layout.

Left:

Foundation image

Right:

Mission

Vision

Values

Cards:

Transparency

Accountability

Community

Empowerment

FEATURED CAMPAIGNS

Grid of campaign cards.

Each card contains:

Campaign image

Title

Short description

Progress bar

Amount raised

Goal amount

Donor count

Days remaining

Donate button

Example campaigns:

Education Support

Women Empowerment

Child Welfare

Healthcare Access

Emergency Relief

Community Development

HOW DONATIONS HELP

Interactive infographic showing:

Education 40%
Healthcare 25%
Community Support 20%
Administration 15%

Use beautiful charts and icons.

DONATION PROCESS

Professional multi-step donation experience.

Step 1:
Donor Information

Fields:

Full Name

Email Address

Phone Number

Country

Step 2:
Donation Amount

Preset cards:

TZS 10,000

TZS 25,000

TZS 50,000

TZS 100,000

Custom Amount

Options:

One-Time Donation

Monthly Donation

Step 3:
Choose Campaign

Campaign selector cards.

Step 4:
Choose T-Shirt

Display available Theresa Foundation T-shirt templates.

Each template card contains:

Front image

Back image

Description

Available badge

Step 5:
Choose Size

Options:

XS

S

M

L

XL

XXL

Display inventory availability.

Step 6:
Review Donation

Donation summary card.

Display:

Donor details

Donation amount

Campaign selected

T-shirt selected

Size selected

Step 7:
Payment

Payment methods:

M-Pesa

Airtel Money

Tigo Pesa

Visa

Mastercard

Modern checkout interface.

Step 8:
Success Screen

Show:

Success icon

Donation ID

Receipt button

Track Donation button

Return Home button

T-SHIRT CATALOG PAGE

Create merchandise showcase.

Grid cards showing:

T-shirt image

Name

Description

Eligible donation amount

Available sizes

Include hover effects.

TESTIMONIAL SECTION

Donor testimonials.

Card design with:

Photo

Name

Donation amount

Story

Carousel layout.

FAQ SECTION

Modern accordion UI.

Questions:

How do I donate?

Can I donate anonymously?

How do I receive my T-shirt?

How are donations used?

Can I track my donation?

CONTACT SECTION

Professional contact form.

Fields:

Name

Email

Message

Include:

Address

Phone

Email

Social links

FOOTER

Large modern footer.

Sections:

About

Campaigns

Donate

Contact

Privacy Policy

Terms

Newsletter subscription.

DONOR DASHBOARD

Create a modern donor portal.

Sidebar Navigation:

Dashboard

My Donations

My Campaigns

My T-Shirts

Receipts

Notifications

Profile

Settings

Dashboard Cards:

Total Donated

Campaigns Supported

T-Shirts Earned

Donation History

Donation Analytics Chart:

Monthly Donations

Donation Trends

Recent Donations Table:

Columns:

Donation ID

Campaign

Amount

Date

Status

MY T-SHIRTS PAGE

Show all donor T-shirt orders.

Display:

Template

Size

Quantity

Status

Status Timeline:

Donation Confirmed
→ Reserved
→ Processing
→ Ready
→ Shipped
→ Delivered

NOTIFICATIONS PAGE

Modern notification center.

Examples:

Donation successful

Payment confirmed

T-shirt ready

Campaign update

PROFILE PAGE

Profile management.

Fields:

Name

Email

Phone

Address

Password Update

ADMIN DASHBOARD

Create a professional enterprise-grade admin panel.

Sidebar:

Dashboard

Donations

All Donations

Pending

Completed

Failed

Refunds

Donors

Campaigns

Create Campaign

Manage Campaigns

T-Shirts

Templates

Inventory

Orders

Payments

Reports

Users

Settings

ADMIN OVERVIEW

Large analytics dashboard.

Cards:

Total Donations

Total Revenue

Total Donors

Active Campaigns

Pending Orders

Successful Payments

Charts:

Monthly Donation Trends

Campaign Performance

Donor Growth

Revenue Breakdown

DONATION MANAGEMENT

Professional data table.

Filters:

Date

Campaign

Status

Payment Method

Columns:

Donation ID

Donor

Campaign

Amount

Payment Method

Status

Actions

Actions:

View

Edit

Refund

Export

DONOR MANAGEMENT

Donor CRM interface.

Display:

Profile

Donation History

Total Contributions

Campaign Participation

CAMPAIGN MANAGEMENT

Campaign Builder.

Fields:

Campaign Name

Description

Goal Amount

Start Date

End Date

Category

Campaign Image

Status:

Draft

Active

Paused

Completed

T-SHIRT MANAGEMENT

Template Management.

Features:

Upload Design

Edit Design

Activate

Archive

Inventory Management.

Track:

XS

S

M

L

XL

XXL

Display inventory cards and stock alerts.

T-SHIRT ORDER MANAGEMENT

Table:

Order ID

Donor

Template

Size

Quantity

Status

Workflow:

Reserved
→ Processing
→ Ready
→ Shipped
→ Delivered

REPORTS PAGE

Advanced analytics.

Reports:

Donations

Campaigns

Donors

Payments

T-Shirts

Export:

PDF

Excel

CSV

SETTINGS PAGE

Foundation Settings

Logo Upload

Organization Details

Donation Minimums

T-Shirt Eligibility Rules

Payment Methods

Email Templates

SMS Templates

Security Settings

RESPONSIVE REQUIREMENTS

Generate complete responsive designs for:

Desktop

Tablet

Mobile

Include:

Mobile navigation

Responsive tables

Responsive forms

Mobile dashboard cards

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/576a16bb-dbf9-4f92-94a2-06015f53e0d4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
