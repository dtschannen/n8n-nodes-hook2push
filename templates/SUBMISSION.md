# Submitting the templates

The rules on this page were read in December 2026. Check the links before you submit, because they change often.

## n8n

You need a [creator account](https://creators.n8n.io/register). You do not need a published node, because the four
workflows use the HTTP Request node.

Rules: [create templates](https://docs.n8n.io/contribute/create-templates),
[submission guidelines](https://docs.n8n.io/contribute/create-templates/submission-guidelines),
[sticky notes](https://docs.n8n.io/contribute/create-templates/sticky-note-guidelines).

- A new creator can submit **one template at a time** and waits for the approval before the next one. After three
  approvals you can submit up to four at once.
- The portal **writes the title and the description itself** from the workflow. The texts below are for checking the
  result, and for the case that a field can be edited.
- n8n accepts work made with the help of AI if the person who submits it has reviewed and tested it. Import the file
  into your own n8n, follow the yellow note and look at the push on your phone before you submit.
- Templates with community nodes are allowed, also with unverified ones. They then need the package name, the tested
  version, a link to the installation and an image of the workflow, and unverified nodes run only on self-hosted n8n.
  The HTTP Request node avoids all of this and works on n8n Cloud.

Steps: sign in at [creators.n8n.io](https://creators.n8n.io/login), submit the JSON file, check the generated title and
description, and wait for the email.

Submit in this order. Our searches of the library found no template with a daily report of failed executions, but several
for single errors and for Stripe.

### 1. `daily-n8n-summary-to-iphone-push.json`

**Title:** Send a daily iPhone push with a summary of failed n8n executions with hook2push

**Description:** Every morning this workflow asks your n8n instance for the failed executions of the last 24 hours,
counts them by workflow and sends one push notification to your iPhone, iPad or Mac. You also get the push when nothing
failed, so a morning without a push tells you that n8n itself did not run.

### 2. `stripe-payment-to-iphone-push.json`

**Title:** Send an iPhone push for each Stripe payment with hook2push

**Description:** When a payment succeeds in Stripe, this workflow sends the amount, the currency and the description to
your iPhone, iPad or Mac. Tapping the notification opens the payment in Stripe. Events that Stripe delivers twice and
payments below your minimum amount are dropped, and test payments get their own tag.

### 3. `workflow-error-to-iphone-push.json`

**Title:** Send an iPhone push when an n8n workflow fails with hook2push

**Description:** Use this as the error workflow of your other workflows. When one of them fails, you get a push
notification with the workflow, the node and the error message, and tapping it opens the failed execution. You get at
most one push per workflow in each window of 15 minutes, so a workflow that fails every minute does not flood your phone.

### 4. `form-lead-to-iphone-push.json`

**Title:** Send an iPhone push for each new lead from an n8n form with hook2push

**Description:** This workflow hosts a contact form and sends each new lead to your iPhone, iPad or Mac. Leads with a
company email address get a different tag than private ones, so you can switch the push off for one of the two groups. A
form that is submitted twice with the same text sends one push.

## Make

**Who may submit:** anyone with a Make account, on every plan. A published Make app is not needed.
Rules: [create and manage scenario templates](https://help.make.com/create-and-manage-scenario-templates).

**Build it** under **Templates > + New template**. Example: Stripe payment to push.

1. Trigger: **Stripe > Watch Events**, or the trigger of any other app.
2. Action: **[HTTP](https://apps.make.com/http) > Make a request** with these fields:

   | Field | Value |
   | ----- | ----- |
   | URL | `https://hook2push.com/h/YOUR_TOKEN` |
   | Method | POST |
   | Authentication type | API key, for a secured endpoint. [Keychain](https://apps.make.com/api-key-authentication-type): key `Bearer whsec_...`, placed in the header, parameter name `Authorization` |
   | Body content type | application/json |
   | Body input method | Data structure with the text fields `title`, `body`, `url`, `tag` and `details` |
   | Parse response | Yes |

   Map `title` to the amount and the currency, `body` to the description or the customer, and `url` to the page to open.
   Use the data structure and not a JSON string, because a quotation mark in a mapped value breaks a JSON string.
3. For the URL and the title, check **Use in Wizard** and write a help text such as "The URL of your endpoint from
   app.hook2push.com". Check **Use as a default value** only for the placeholder. Never save a real URL or secret in the
   template, because everyone who uses it can see the values.
4. Under **Set up a template** (gear icon), add a template description of up to 1,500 characters and a scenario
   description of up to 240 characters. Save.

**Share it:** publish the template, which gives you a public link. For the public library, choose **Request approval**.
A Make administrator reviews it. Make does not publish the criteria. To change an approved template, unpublish it, edit
it and submit it again.

**Text:** "Send a push to your iPhone for each Stripe payment. When a payment succeeds, Make sends the amount and the
description to hook2push, which shows them as a notification on your iPhone, iPad and Mac. You need the hook2push app and
the URL of an endpoint."

## Zapier

**Who may submit:** any Zapier user can create public Zap templates, but only with apps that are in beta or public in
the Zapier directory. Steps with **Webhooks by Zapier** are
[not allowed](https://docs.zapier.com/integrations/publish/zap-templates) in them. hook2push has no Zapier app, so
**there can be no hook2push template in the public gallery** until one is published.

**What works today:** a [guided template](https://help.zapier.com/hc/en-us/articles/44821633139085) that you share as a
link, for example on hook2push.com. It is not listed or searchable at Zapier, and visitors must be signed in to Zapier to
see it. The older shared Zap templates can no longer be created and
[end on 5 January 2027](https://help.zapier.com/hc/en-us/articles/8496292155405).

1. Create a Zap with the trigger **Stripe > New Payment**, or any other trigger.
2. Add the action **[Webhooks by Zapier](https://help.zapier.com/hc/en-us/articles/8496326446989) > POST**. It needs a
   Zapier plan from Professional upwards, for you and for everyone who uses the template.

   | Field | Value |
   | ----- | ----- |
   | URL | `https://hook2push.com/h/YOUR_TOKEN` |
   | Payload Type | json |
   | Data | `title`: amount and currency, `body`: description, `url`: page to open, `tag`: `payments` |
   | Headers | `Authorization`: `Bearer whsec_...`, for a secured endpoint |

3. Open the arrow next to the name of the Zap and choose **Create a Template**. Set the fields URL, Data and Headers to
   editable. Remove your own URL and secret first.
4. Add a title (75 characters), a description (140) and an overview (5,000). Choose **Publish template** and set the
   access to anyone with the link.

**Title:** Send an iPhone push for each Stripe payment

**Description:** Get a notification on your iPhone, iPad and Mac with the amount and the description of each new Stripe
payment.

## Not tested

The four n8n files were imported and run in n8n 2.50.19 and 3.7.5. The Make and Zapier steps come from the documentation
of both services and were not built in an account.
