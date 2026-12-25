import { verify, type Acyka, type AnimeCard } from '@acyka/api';
import type { Store } from './store';

export type Tell = (chat: number, anime: AnimeCard, episode: number) => Promise<void>;

/** Tells everybody who follows an anime about an episode, once. */
export async function announce(store: Store, tell: Tell, episode: number, anime: AnimeCard) {
	if (!store.first(anime.shikimoriId, episode)) return;
	for (const chat of store.followers(anime.shikimoriId)) {
		await tell(chat, anime, episode).catch((error) => {
			// 403: the bot was blocked, or thrown out of the group
			if (error?.code === 403 || error?.error_code === 403) store.forget(chat);
			else console.error('could not tell', chat, error);
		});
	}
}

/** The way that needs nothing: look at the week's schedule and see what has come out since. */
export async function look(acyka: Pick<Acyka, 'schedule'>, store: Store, tell: Tell) {
	// on the very first start everything is news, and nobody wants a week of it at once
	const quietly = store.fresh;
	for (const { anime, episode, available } of await acyka.schedule({ lang: 'RU' })) {
		if (!anime || !available) continue;
		if (quietly) store.first(anime.shikimoriId, episode);
		else await announce(store, tell, episode, anime);
	}
}

/** The way that needs a public address: Acyka tells the bot itself, the moment an episode is there. */
export function hook(acyka: Pick<Acyka, 'anime'>, store: Store, tell: Tell, secret: string) {
	return async (request: Request): Promise<Response> => {
		const told = await verify({ body: await request.text(), signature: request.headers.get('x-acyka-signature'), secret }).catch(() => null);
		if (!told) return new Response(null, { status: 400 });
		if (told.type === 'episode.aired') {
			const { shikimoriId, episode } = told.data;
			const anime = await acyka.anime({ shikimoriId, lang: 'RU' });
			// answer now and write to people after: Acyka waits a few seconds, and then sends it again
			void announce(store, tell, episode, anime);
		}
		return new Response(null, { status: 204 });
	};
}
