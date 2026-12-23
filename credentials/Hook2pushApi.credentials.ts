import type { IAuthenticateGeneric, Icon, ICredentialType, INodeProperties } from 'n8n-workflow';

export class Hook2pushApi implements ICredentialType {
	name = 'hook2pushApi';

	displayName = 'Hook2push Endpoint API';

	icon: Icon = {
		light: 'file:../nodes/Hook2push/hook2push.svg',
		dark: 'file:../nodes/Hook2push/hook2push.svg',
	};

	documentationUrl = 'https://github.com/dtschannen/n8n-nodes-hook2push#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'Endpoint URL',
			name: 'secretEndpoint',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'https://hook2push.com/h/...',
			description:
				'The private URL of your endpoint. Copy it from the hook2push app or from app.hook2push.com. Anyone who has it can send you notifications.',
		},
		{
			displayName: 'Secret',
			name: 'secret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			placeholder: 'whsec_...',
			description:
				'Only for an endpoint that is switched to Secured. Leave it empty for an open endpoint.',
		},
		{
			displayName:
				'The connection test checks only the format of these values, because every request to an endpoint would send you a notification. Run the node once to check the endpoint itself.',
			name: 'testNotice',
			type: 'notice',
			default: '',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization:
					'={{ $credentials.secret ? "Bearer " + $credentials.secret.trim() : undefined }}',
			},
		},
	};
}
