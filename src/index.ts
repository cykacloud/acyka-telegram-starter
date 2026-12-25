import { Acyka } from '@acyka/api';
import { createBot } from 'yaebal';
import { hook, look, type Tell } from './aired';
import { airedMessage, createActs } from './bot';
import { openStore } from './store';

const { BOT_TOKEN, ACYKA_ID, ACYKA_SECRET, ACYKA_WEBHOOK_SECRET, DATABASE = 'bot.sqlite', PORT = '3000' } = process.env;
if (!BOT_TOKEN) {
	console.error('Put the token @BotFather gave you in .env, as BOT_TOKEN. See .env.example.');
	process.exit(1);
}

const acyka = new Acyka(ACYKA_ID && ACYKA_SECRET ? { clientId: ACYKA_ID, clientSecret: ACYKA_SECRET } : {});
const store = openStore(DATABASE);
const bot = createBot(BOT_TOKEN).extend(createActs(acyka, store));
bot.onError((error) => console.error(error));

const tell: Tell = async (chat, anime, episode) => {
	const { caption, reply_markup } = airedMessage(anime, episode, 'RU');
	if (anime.poster) await bot.api.sendPhoto({ chat_id: chat, photo: anime.poster, caption: caption.text, caption_entities: caption.entities, reply_markup });
	else await bot.api.sendMessage({ chat_id: chat, text: caption.text, entities: caption.entities, reply_markup });
};

if (ACYKA_WEBHOOK_SECRET) {
	const hear = hook(acyka, store, tell, ACYKA_WEBHOOK_SECRET);
	Bun.serve({ port: Number(PORT), routes: { '/acyka': { POST: hear } }, fetch: () => new Response(null, { status: 404 }) });
	console.log(`waiting for episodes on :${PORT}/acyka`);
} else {
	const again = () => look(acyka, store, tell).catch((error) => console.error('could not look at the schedule', error));
	await again();
	setInterval(again, 5 * 60_000);
	console.log('asking about episodes every five minutes');
}

await bot.api.call('setMyCommands', {
	commands: [
		{ command: 'today', description: 'What airs today' },
		{ command: 'following', description: 'What this chat follows' }
	]
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => bot.stop());
await bot.start();
process.exit(0);
