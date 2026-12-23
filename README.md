# n8n-nodes-hook2push

This is an n8n community node for [hook2push](https://hook2push.com). It sends a native push notification to your
iPhone, iPad and Mac from any workflow. An Apple Watch shows it as well when it mirrors your iPhone.

[Installation](#installation) · [Credentials](#credentials) · [Operation](#operation) · [Results](#results) ·
[AI agents](#use-it-with-an-ai-agent) · [Example workflows](#example-workflows) · [Compatibility](#compatibility)

<img src="https://raw.githubusercontent.com/dtschannen/n8n-nodes-hook2push/main/docs/node-panel.png" width="420" alt="The hook2push node in n8n with the fields Credential, Operation, Title, Body, Link and Tag">

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation-and-management/) for
community nodes and enter `n8n-nodes-hook2push` as the package name.

You also need the [hook2push app](https://apps.apple.com/app/id6839265008) on the device that receives the
notifications. The Free plan has 2 endpoints and delivers 100 pushes a month. hook2push works on Apple devices only.

## Credentials

1. Create an endpoint in the app or at [app.hook2push.com](https://app.hook2push.com).
2. In n8n, create a **Hook2push Endpoint API** credential.
3. Paste the URL of the endpoint into **Endpoint URL**. It starts with `https://hook2push.com/h/`. n8n treats it like a
   password, because anyone who has the URL of an open endpoint can send you notifications.
4. If you switched the endpoint to Secured, paste its secret into **Secret**. It starts with `whsec_`.

The connection test of the credential checks only the format of the two values. hook2push has no request that checks an
endpoint without sending a notification, so n8n does not contact it. Run the node once to check the endpoint itself.

Create one credential per endpoint. Each endpoint appears on your devices as its own sender with its own name and icon.

## Operation

**Send Notification** sends one notification for each input item.

| Field | Required | Meaning |
| ----- | -------- | ------- |
| Title | yes | First line, up to 120 characters |
| Body | yes | The message, up to 1,000 characters |
| Details | no | Long text that opens in the app, up to 20,000 characters |
| Link | no | An `https://` link that opens when you tap the notification |
| Tag | no | A label such as `orders`. Everyone who receives the endpoint can switch the pushes of a tag off |
| Time Sensitive | no | Comes through while a Focus such as Do Not Disturb is on |

## Results

The node returns the `id` and the `status` of the notification, and a `message` that explains the status:

| Status | Meaning |
| ------ | ------- |
| `accepted` | The notification is on its way |
| `held` | Stored in the inbox without a push, because the monthly limit of the plan is used up |
| `muted` | Stored in the inbox without a push, because the endpoint or the tag is muted |

When hook2push refuses a request, the node stops with an error that says what to do. The error never contains the URL
or the secret.

| Status code | Cause |
| ----------- | ----- |
| 401 | The endpoint is secured, and the secret is missing or wrong |
| 404 | The endpoint was deleted, paused or given a new URL |
| 413 | The notification is larger than 64 KB |
| 429 | The endpoint received more than 60 requests in a minute |
| 503 | hook2push is not available at the moment |

These options are in the **Settings** tab of the node:

- **On Error > Continue** keeps the workflow running when a push fails.
- **Retry On Fail** repeats a request that failed.
- **Request Options > Batching** sends many items slowly enough for the limit of 60 requests in a minute.

## Use it with an AI agent

Connect the node to the **Tool** input of an AI Agent node, and let the model fill in Title and Body. The agent can then
tell you that a task is done or that it needs a decision.

## Example workflows

The folder [templates](https://github.com/dtschannen/n8n-nodes-hook2push/tree/main/templates) has four workflows that
you can import. They use the HTTP Request node, so they also run without this package.

- [Push for each Stripe payment](https://github.com/dtschannen/n8n-nodes-hook2push/blob/main/templates/stripe-payment-to-iphone-push.json)
- [Push when a workflow fails](https://github.com/dtschannen/n8n-nodes-hook2push/blob/main/templates/workflow-error-to-iphone-push.json)
- [Push for each new lead from a form](https://github.com/dtschannen/n8n-nodes-hook2push/blob/main/templates/form-lead-to-iphone-push.json)
- [Daily summary of failed executions](https://github.com/dtschannen/n8n-nodes-hook2push/blob/main/templates/daily-n8n-summary-to-iphone-push.json)

## Compatibility

Tested with n8n 2.50.19 and 3.7.5 (self-hosted, December 2026).

## Resources

- [hook2push documentation](https://hook2push.com/docs)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/community-nodes/)
- Contact: hello@hook2push.com

## License

[MIT](LICENSE)
