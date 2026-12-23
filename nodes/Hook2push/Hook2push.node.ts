import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type ICredentialsDecrypted,
	type ICredentialTestFunctions,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type IN8nHttpFullResponse,
	type INodeCredentialTestResult,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';

const INVALID_URL = "The 'Endpoint URL' in the credential is not a hook2push endpoint";
const INVALID_URL_HELP =
	'Copy the URL of the endpoint from the hook2push app or from app.hook2push.com. It starts with https://hook2push.com/h/.';

// 200 does not always mean that a push was sent.
const RESULTS: Record<string, string> = {
	accepted: 'The notification is on its way',
	held: 'Stored in the hook2push inbox without a push, because the monthly limit of the plan is used up',
	muted: 'Stored in the hook2push inbox without a push, because the endpoint or this tag is muted',
};

/** Returns "/h/<token>", or undefined when the value is not a hook2push endpoint URL. */
function endpointPath(url: unknown): string | undefined {
	return /^https:\/\/hook2push\.com(\/h\/[\w-]+)$/.exec(String(url ?? '').trim())?.[1];
}

async function setEndpoint(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const { secretEndpoint } = await this.getCredentials('hook2pushApi');
	const path = endpointPath(secretEndpoint);
	if (!path) {
		throw new NodeOperationError(this.getNode(), INVALID_URL, {
			description: INVALID_URL_HELP,
			itemIndex: this.getItemIndex(),
		});
	}
	return { ...requestOptions, url: path };
}

async function readResult(
	this: IExecuteSingleFunctions,
	_items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	const { statusCode, headers } = response;
	const body = response.body as JsonObject;

	if (statusCode === 200) {
		return [{ json: { ...body, message: RESULTS[String(body.status)] } }];
	}

	const wait = `Try again in ${headers['retry-after'] ?? 60} seconds`;
	const [message, description] = {
		401: [
			'The endpoint did not accept the secret',
			"This endpoint is secured. Copy its current secret, which starts with whsec_, into the 'Secret' field of the credential.",
		],
		404: [
			'No active endpoint has this URL',
			"The endpoint was deleted, paused or given a new URL. Resume it in hook2push, or copy its current URL into the 'Endpoint URL' field of the credential.",
		],
		413: ['The notification is larger than 64 KB', "Send less text in the 'Details' field."],
		429: [
			'This endpoint received more than 60 requests in a minute',
			`${wait}. To send many items, add 'Batching' under 'Request Options' in the settings of this node.`,
		],
		503: [
			'hook2push is not available at the moment',
			`${wait}, or turn on 'Retry On Fail' in the settings of this node.`,
		],
	}[statusCode] ?? [
		`hook2push answered with the unexpected status ${statusCode}`,
		'Try again later. If it stays this way, write to hello@hook2push.com.',
	];

	throw new NodeApiError(this.getNode(), body, {
		message,
		description,
		httpCode: String(statusCode),
		itemIndex: this.getItemIndex(),
	});
}

export class Hook2push implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'hook2push',
		name: 'hook2push',
		icon: { light: 'file:hook2push.svg', dark: 'file:hook2push.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["title"]}}',
		description: 'Send a push notification to your iPhone, iPad, Mac and Apple Watch',
		defaults: {
			name: 'hook2push',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'hook2pushApi', required: true, testedBy: 'endpointFormat' }],
		requestDefaults: {
			baseURL: 'https://hook2push.com',
		},
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Send Notification',
						value: 'send',
						action: 'Send notification',
						description: 'Send a push notification to the devices of the endpoint',
						routing: {
							// Error statuses are read in readResult, so that no message is built from the request.
							request: { method: 'POST', json: true, ignoreHttpStatusErrors: true },
							send: { preSend: [setEndpoint] },
							output: { postReceive: [readResult] },
						},
					},
				],
				default: 'send',
			},
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'e.g. New order',
				description: 'First line of the notification, up to 120 characters',
				routing: { send: { type: 'body', property: 'title' } },
			},
			{
				displayName: 'Body',
				name: 'body',
				type: 'string',
				typeOptions: { rows: 3 },
				required: true,
				default: '',
				placeholder: 'e.g. Order 1042 over 49.00 was paid',
				description: 'The message, up to 1,000 characters',
				routing: { send: { type: 'body', property: 'body' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				options: [
					{
						displayName: 'Details',
						name: 'details',
						type: 'string',
						typeOptions: { rows: 5 },
						default: '',
						description:
							'Long text that opens in the hook2push app when the notification is tapped, up to 20,000 characters. Line breaks are kept.',
						routing: { send: { type: 'body', property: 'details' } },
					},
					{
						displayName: 'Link',
						name: 'link',
						type: 'string',
						default: '',
						placeholder: 'e.g. https://example.com/orders/1042',
						description:
							'Opens when the notification is tapped. It has to start with https://, other links are ignored.',
						routing: { send: { type: 'body', property: 'url' } },
					},
					{
						displayName: 'Tag',
						name: 'tag',
						type: 'string',
						default: '',
						placeholder: 'e.g. orders',
						description:
							'Label for this kind of notification, up to 40 characters. Everyone who receives the endpoint can switch the pushes of a tag off.',
						routing: { send: { type: 'body', property: 'tag' } },
					},
					{
						displayName: 'Time Sensitive',
						name: 'timeSensitive',
						type: 'boolean',
						default: false,
						description:
							'Whether the notification comes through while a Focus such as Do Not Disturb or Sleep is on. Use it only for events that cannot wait.',
						routing: { send: { type: 'body', property: 'time_sensitive' } },
					},
				],
			},
		],
	};

	methods = {
		credentialTest: {
			// Checks the format only: every request that reaches an endpoint either sends a push or counts as rejected.
			async endpointFormat(
				this: ICredentialTestFunctions,
				{ data }: ICredentialsDecrypted,
			): Promise<INodeCredentialTestResult> {
				if (!endpointPath(data?.secretEndpoint)) {
					return { status: 'Error', message: `${INVALID_URL}. ${INVALID_URL_HELP}` };
				}
				if (data?.secret && !String(data.secret).startsWith('whsec_')) {
					return { status: 'Error', message: "The 'Secret' has to start with whsec_" };
				}
				return { status: 'OK', message: 'The format is valid. No notification was sent.' };
			},
		},
	};
}
