import type { Acyka, Airing, AnimeCard } from '@acyka/api';
import { callbackData, Composer, type Context, html, InlineKeyboard, join } from 'yaebal';
import type { Store } from './store';
import { langOf, wordsFor, type Lang } from './words';

export const followData = callbackData('f', { anime: Number, on: Boolean });

/** What a card says under the poster. */
function caption(anime: AnimeCard, lang: Lang) {
	const w = wordsFor(lang);
	const facts = [anime.year, w.episodes(anime.episodes), anime.score.value && `★ ${anime.score.value.toFixed(1)}`].filter(Boolean).join('  ');
	return anime.originalName ? html`<b>${anime.name}</b>\n${anime.originalName}\n\n${facts}` : html`<b>${anime.name}</b>\n\n${facts}`;
}

const buttons = (anime: AnimeCard, follows: boolean, lang: Lang) => {
	const w = wordsFor(lang);
	return new InlineKeyboard()
		.url(w.open, anime.url)
		.row()
		.text(follows ? w.unfollow : w.follow, followData.pack({ anime: anime.shikimoriId, on: !follows }))
		.build();
};

/** The words under an episode that has just come out, and the button that opens it. */
export function airedMessage(anime: AnimeCard, episode: number, lang: Lang) {
	const w = wordsFor(lang);
	return {
		caption: html`<b>${anime.name}</b>\n${w.aired(episode)}`,
		reply_markup: new InlineKeyboard().url(w.watch, `${anime.url}/watch/${episode}`).build()
	};
}

/** What airs on a day. The api counts days in UTC. */
export const airsOn = (schedule: Airing[], day: string) => schedule.filter((one) => one.date === day && one.anime);

/**
 * The whole bot without a token, so that the tests can talk to it.
 * `index.ts` gives it one and starts it.
 */
export function createActs(acyka: Pick<Acyka, 'search' | 'schedule' | 'anime'>, store: Store) {
	return new Composer<Context>()
		.derive((ctx) => {
			const lang = langOf(ctx.from?.language_code);
			return { lang, w: wordsFor(lang) };
		})
		.command('start', (ctx) => ctx.send(ctx.w.hello))
		.command('today', async (ctx) => {
			const airing = airsOn(await acyka.schedule({ lang: ctx.lang }), new Date().toISOString().slice(0, 10));
			if (!airing.length) return ctx.send(ctx.w.quiet);
			const lines = airing.slice(0, 25).map(({ anime, episode, available }) => html`<a href="${anime!.url}">${anime!.name}</a>, ${episode}${available ? ` (${ctx.w.out})` : ''}`);
			return ctx.send(html`<b>${ctx.w.today}</b>\n\n${join(lines, '\n')}`, { link_preview_options: { is_disabled: true } });
		})
		.command('following', (ctx) => {
			const followed = store.followed(ctx.chat!.id);
			if (!followed.length) return ctx.send(ctx.w.empty);
			const keyboard = new InlineKeyboard();
			for (const { anime, name } of followed.slice(0, 50)) keyboard.text(`✕ ${name}`, followData.pack({ anime, on: false })).row();
			return ctx.send(ctx.w.following, { reply_markup: keyboard.build() });
		})
		.callbackQuery(followData.pattern, async (ctx) => {
			const asked = followData.unpack(ctx.callbackQuery.data ?? '');
			const chat = ctx.callbackQuery.message?.chat.id;
			if (!asked || !chat) return ctx.answerCallbackQuery();
			const anime = await acyka.anime({ shikimoriId: asked.anime, lang: ctx.lang });
			if (asked.on) store.follow(chat, asked.anime, anime.name);
			else store.unfollow(chat, asked.anime);
			await ctx.answerCallbackQuery({ text: asked.on ? ctx.w.followed : ctx.w.unfollowed });
			// under a card the button turns over; in the list of /following the row goes away
			const message = ctx.callbackQuery.message!;
			const card = 'photo' in message && message.photo;
			const left = store.followed(chat).slice(0, 50);
			const keyboard = new InlineKeyboard();
			for (const one of left) keyboard.text(`✕ ${one.name}`, followData.pack({ anime: one.anime, on: false })).row();
			await ctx.api.call('editMessageReplyMarkup', {
				chat_id: chat,
				message_id: message.message_id,
				reply_markup: card ? buttons(anime, asked.on, ctx.lang) : keyboard.build()
			});
		})
		.on('inline_query', async (ctx) => {
			const text = ctx.update.inline_query!.query.trim();
			const found = text ? (await acyka.search({ text, lang: ctx.lang })).animes : (await acyka.schedule({ lang: ctx.lang })).flatMap((one) => (one.available && one.anime ? [one.anime] : [])).slice(0, 10);
			await ctx.api.call('answerInlineQuery', {
				inline_query_id: ctx.update.inline_query!.id,
				cache_time: 300,
				results: found.map((anime) => {
					const { text, entities } = caption(anime, ctx.lang);
					return {
						type: 'article',
						id: String(anime.shikimoriId),
						title: anime.name,
						description: [anime.year, ctx.w.episodes(anime.episodes)].filter(Boolean).join(', '),
						thumbnail_url: anime.poster ?? undefined,
						input_message_content: { message_text: text, entities },
						reply_markup: new InlineKeyboard().url(ctx.w.open, anime.url).build()
					};
				})
			});
		})
		.on('message:text', async (ctx) => {
			// in a group everybody talks to each other, and the bot only answers commands
			if (ctx.chat!.type !== 'private') return;
			const [anime] = (await acyka.search({ text: ctx.text, lang: ctx.lang })).animes;
			if (!anime) return ctx.send(ctx.w.nothing);
			const more = { caption: caption(anime, ctx.lang), reply_markup: buttons(anime, store.follows(ctx.chat!.id, anime.shikimoriId), ctx.lang) };
			return anime.poster ? ctx.sendPhoto(anime.poster, more) : ctx.send(more.caption, { reply_markup: more.reply_markup });
		});
}
