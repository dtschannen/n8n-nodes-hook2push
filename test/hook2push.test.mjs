// Runs the request and response functions of the built node. No request is sent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import nodeModule from '../dist/nodes/Hook2push/Hook2push.node.js';

const node = new nodeModule.Hook2push();
const { routing } = node.description.properties.find((p) => p.name === 'operation').options[0];
const [preSend] = routing.send.preSend;
const [postReceive] = routing.output.postReceive;
const { endpointFormat } = node.methods.credentialTest;

const TOKEN = '0123456789abcdef0123456789abcdef';
const URL = `https://hook2push.com/h/${TOKEN}`;
const context = (secretEndpoint) => ({
	getCredentials: async () => ({ secretEndpoint }),
	getNode: () => ({ name: 'hook2push', type: 'hook2push', typeVersion: 1, parameters: {} }),
	getItemIndex: () => 1,
});
const receive = (statusCode, body, headers = {}) =>
	postReceive.call(context(URL), [{ json: body }], { statusCode, body, headers });

test('sends to the path of the endpoint, also with spaces around the URL', async () => {
	const options = await preSend.call(context(` ${URL}\n`), {
		method: 'POST',
		body: { title: 'Hi' },
	});
	assert.deepEqual(options, { method: 'POST', body: { title: 'Hi' }, url: `/h/${TOKEN}` });
});

test('refuses every other URL and does not repeat it', async () => {
	for (const url of [
		undefined,
		'',
		TOKEN,
		`http://hook2push.com/h/${TOKEN}`,
		`https://hook2push.com.example.com/h/${TOKEN}`,
		`https://example.com/?https://hook2push.com/h/${TOKEN}`,
		`${URL}?title=x`,
		'https://hook2push.com/h/',
	]) {
		await assert.rejects(preSend.call(context(url), {}), (error) => {
			assert.equal(error.name, 'NodeOperationError');
			assert.ok(!`${error.message}${error.description}`.includes(TOKEN));
			return true;
		});
	}
});

test('explains accepted, held and muted', async () => {
	for (const [status, text] of [
		['accepted', /on its way/],
		['held', /monthly limit/],
		['muted', /muted/],
	]) {
		const [item] = await receive(200, { id: 'evt', status });
		assert.equal(item.json.id, 'evt');
		assert.equal(item.json.status, status);
		assert.match(item.json.message, text);
	}
});

test('turns every refusal into an error a person can act on', async () => {
	for (const [status, headers, text] of [
		[401, {}, /'Secret' field/],
		[404, {}, /'Endpoint URL' field/],
		[413, {}, /'Details' field/],
		[429, { 'retry-after': '42' }, /in 42 seconds.*Batching/],
		[503, { 'retry-after': '5' }, /in 5 seconds.*Retry On Fail/],
		[500, {}, /hello@hook2push\.com/],
	]) {
		await assert.rejects(
			receive(status, { error: 'x', message: 'server text' }, headers),
			(error) => {
				assert.equal(error.name, 'NodeApiError');
				assert.equal(error.httpCode, String(status));
				assert.equal(error.context.itemIndex, 1);
				assert.match(error.description, text);
				assert.ok(!JSON.stringify(error).includes(TOKEN));
				return true;
			},
		);
	}
});

test('the credential test checks the format without a request', async () => {
	const check = async (data) => (await endpointFormat.call({}, { data })).status;
	assert.equal(await check({ secretEndpoint: URL }), 'OK');
	assert.equal(await check({ secretEndpoint: URL, secret: 'whsec_x' }), 'OK');
	assert.equal(await check({ secretEndpoint: URL, secret: 'x' }), 'Error');
	assert.equal(await check({ secretEndpoint: 'https://example.com' }), 'Error');
});
