import type { Airing, AnimeCard } from '@acyka/api';
import { createTestEnv, findButton } from '@yaebal/test';
import { expect, test } from 'bun:test';
import { announce, hook, look, type Tell } from '../src/aired';
import { createActs, followData } from '../src/bot';
import { openStore } from '../src/store';

const frieren = {
	id: 'VGl0bGU6NTI5OTE',
	shikimoriId: 52991,
	url: 'https://acyka.cc/title/52991',
	name: 'Frieren <3',
	originalName: 'Sousou no Frieren',
	poster: 'https://example.com/frieren.jpg',
	kind: 'TV',
	status: 'RELEASED',
	year: 2023,
	episodes: 28,
	adult: false,
	score: { value: 9.1, acyka: null, votes: 0, outside: 9.1 }
} as AnimeCard;
const today = new Date().toISOString().slice(0, 10);
const airing = (episode: number, available: boolean): Airing => ({ episode, date: today, at: null, aired: available, available, anime: frieren });

function setup(week: Airing[] = []) {
	const store = openStore(':memory:');
	const acyka = {
		week,
		schedule: async () => acyka.week,
		anime: async () => frieren as never,
		search: async ({ text }: { text: string }) => ({ text, animes: text === 'nothing' ? [] : [frieren], characters: [], people: [] })
	};
	const told: [number, number][] = [];
	const tell: Tell = async (chat, _, episode) => void told.push([chat, episode]);
	return { store, acyka, told, tell, env: createTestEnv(createActs(acyka, store)) };
}

test('a name gets a card, and a press of its button follows it', async () => {
	const { env, store } = setup();
	const fern = env.createUser({ languageCode: 'en' } as never);
	await fern.sendMessage('frieren');
	const card = env.lastApiCall('sendPhoto')?.params as any;
	expect(card.photo).toBe(frieren.poster);
	expect(card.caption).toStartWith('Frieren <3\nSousou no Frieren');
	expect(findButton(card.reply_markup, 'Tell me about episodes')?.callback_data).toBe(followData.pack({ anime: 52991, on: true }));

	await fern.click(followData.pack({ anime: 52991, on: true }));
	expect(store.followed((env.lastApiCall('editMessageReplyMarkup')!.params as any).chat_id)).toEqual([{ anime: 52991, name: 'Frieren <3' }]);
	await fern.click(followData.pack({ anime: 52991, on: false }));
	expect(store.followers(52991)).toEqual([]);
});

test('has something to say when there is nothing', async () => {
	const { env } = setup();
	const fern = env.createUser();
	const said = () => (env.lastApiCall('sendMessage')?.params as any).text;
	await fern.sendMessage('nothing');
	expect(said()).toContain('Nothing found');
	await fern.sendCommand('today');
	expect(said()).toContain('Nothing airs today');
	await fern.sendCommand('following');
	expect(said()).toContain('follows nothing yet');
});

test('what airs today, and what is out already', async () => {
	const { env } = setup([airing(12, true), { ...airing(13, false), date: '2001-01-01' }]);
	await env.createUser().sendCommand('today');
	const { text } = env.lastApiCall('sendMessage')?.params as any;
	expect(text).toContain('Frieren <3, 12 (out)');
	expect(text).not.toContain('13');
});

test('stays out of other people’s talk in a group', async () => {
	const { env } = setup();
	const group = env.createChat({ type: 'group' });
	await env.createUser().sendMessage(group, 'frieren');
	expect(env.lastApiCall('sendPhoto')).toBeUndefined();
});

test('an episode is said once, and the first start is quiet', async () => {
	const { store, acyka, told, tell } = setup([airing(11, true), airing(12, false)]);
	store.follow(7, 52991, 'Frieren');
	await look(acyka, store, tell);
	expect(told).toEqual([]);
	acyka.week = [airing(11, true), airing(12, true)];
	await look(acyka, store, tell);
	await look(acyka, store, tell);
	expect(told).toEqual([[7, 12]]);
});

test('a chat that threw the bot out is forgotten, and the others still hear', async () => {
	const { store, told, tell } = setup();
	store.follow(1, 52991, 'Frieren');
	store.follow(2, 52991, 'Frieren');
	await announce(store, async (chat, ...rest) => (chat === 1 ? Promise.reject({ code: 403 }) : tell(chat, ...rest)), 12, frieren);
	expect(told).toEqual([[2, 12]]);
	expect(store.followers(52991)).toEqual([2]);
});

test('a webhook nobody signed is refused, and a signed one is heard', async () => {
	const { store, acyka, told, tell } = setup();
	const secret = 'whsec_test';
	const hear = hook(acyka, store, tell, secret);
	store.follow(7, 52991, 'Frieren');
	const body = JSON.stringify({ id: 'evt_1', type: 'episode.aired', createdAt: new Date().toISOString(), data: { animeId: frieren.id, shikimoriId: 52991, episode: 12 } });
	const post = (signature: string) => hear(new Request('http://bot/acyka', { method: 'POST', body, headers: { 'x-acyka-signature': signature } }));
	expect((await post('t=1,v1=00')).status).toBe(400);

	const t = Math.floor(Date.now() / 1000);
	const v1 = new Bun.CryptoHasher('sha256', secret).update(`${t}.${body}`).digest('hex');
	expect((await post(`t=${t},v1=${v1}`)).status).toBe(204);
	await Bun.sleep(1);
	expect(told).toEqual([[7, 12]]);
});
